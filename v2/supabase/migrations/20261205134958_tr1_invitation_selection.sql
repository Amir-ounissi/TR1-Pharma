-- Carry a submitted public selection to a specific private invitation.
alter table public.public_catalogue_leads add column selection_items jsonb not null default '[]'::jsonb
  check (jsonb_typeof(selection_items)='array' and jsonb_array_length(selection_items)<=100);
alter table public.pharmacy_catalogue_links add column selection_lead_id uuid
  references public.public_catalogue_leads(id) on delete set null;
create index pharmacy_catalogue_links_selection_lead_idx on public.pharmacy_catalogue_links(selection_lead_id)
  where selection_lead_id is not null;

create function private.check_catalogue_selection_binding() returns trigger
language plpgsql set search_path to '' as $$
begin
  if new.selection_lead_id is not null and not exists (
    select 1 from public.public_catalogue_leads l
    join public.pharmacies ph on ph.id=new.pharmacy_id
    where l.id=new.selection_lead_id and lower(btrim(l.email))=new.invite_email
      and jsonb_array_length(l.selection_items)>0
      and (l.matched_pharmacy_id=ph.id or
        (l.matched_pharmacy_id is null and lower(btrim(l.pharmacy_name))=lower(btrim(ph.name))
         and lower(btrim(l.city))=lower(btrim(ph.city))))
  ) then raise exception 'Cette sélection ne correspond pas à cette invitation'; end if;
  return new;
end $$;
revoke execute on function private.check_catalogue_selection_binding() from public, anon, authenticated;
create trigger check_catalogue_selection_binding before insert or update of selection_lead_id, pharmacy_id, invite_email
on public.pharmacy_catalogue_links for each row execute function private.check_catalogue_selection_binding();

create function private.submit_public_brand_selection(
  p_brand_slugs text[], p_pharmacy_name text, p_contact_name text, p_email text,
  p_city text, p_note text, p_honeypot text, p_share_code text, p_selection jsonb
) returns uuid language plpgsql security definer set search_path to '' as $$
declare lead uuid; filtered jsonb;
begin
  if p_selection is null or jsonb_typeof(p_selection)<>'array'
    or octet_length(p_selection::text)>16000 then raise exception 'Sélection invalide'; end if;
  if jsonb_array_length(p_selection) not between 1 and 100 or exists (
      select 1 from jsonb_array_elements(p_selection) item
      where jsonb_typeof(item)<>'object'
         or coalesce(item->>'product_id','') !~ '^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$'
         or coalesce(jsonb_typeof(item->'quantity'),'') <> 'number'
         or coalesce(item->>'quantity','') !~ '^[1-9][0-9]{0,3}$'
    ) then raise exception 'Sélection invalide'; end if;
  if exists (select 1 from jsonb_array_elements(p_selection) item where (item->>'quantity')::int>5000)
     or (select count(distinct item->>'product_id') from jsonb_array_elements(p_selection) item)<>jsonb_array_length(p_selection)
    then raise exception 'Sélection invalide'; end if;
  -- Persist only IDs and quantities which belong to the requested brands and are selectable in the public directory.
  select coalesce(jsonb_agg(jsonb_build_object('product_id',p.id,'quantity',(item->>'quantity')::int)),'[]'::jsonb)
  into filtered
  from jsonb_array_elements(p_selection) item
  join public.products p on p.id=(item->>'product_id')::uuid and p.public_listing_visible
  join public.brands b on b.id=p.brand_id and b.slug=any(p_brand_slugs) and b.slug not in ('mel-uniq','mayilor')
  join public.brand_discovery_directory d on d.brand_id=b.id and d.discoverable
  where private.commercial_request_eligible(p.id)
    and not exists (select 1 from public.product_discontinuations x where x.brand_id=p.brand_id and x.ean=p.ean)
    and not exists (select 1 from public.althesia_product_specs x where x.product_id=p.id and x.market_status='food_cbd_blocked');
  lead:=private.submit_public_brand_interest_with_share(
    p_brand_slugs,p_pharmacy_name,p_contact_name,p_email,p_city,p_note,p_honeypot,p_share_code
  );
  update public.public_catalogue_leads set selection_items=filtered where id=lead;
  return lead;
end $$;
revoke execute on function private.submit_public_brand_selection(text[],text,text,text,text,text,text,text,jsonb) from public, anon, authenticated;
grant execute on function private.submit_public_brand_selection(text[],text,text,text,text,text,text,text,jsonb) to anon,authenticated;

create function public.submit_public_brand_selection(
  p_brand_slugs text[], p_pharmacy_name text, p_contact_name text, p_email text,
  p_city text, p_note text, p_honeypot text, p_share_code text, p_selection jsonb
) returns uuid language sql set search_path to '' as $$
  select private.submit_public_brand_selection(p_brand_slugs,p_pharmacy_name,p_contact_name,p_email,p_city,p_note,p_honeypot,p_share_code,p_selection)
$$;
revoke execute on function public.submit_public_brand_selection(text[],text,text,text,text,text,text,text,jsonb) from public, anon, authenticated;
grant execute on function public.submit_public_brand_selection(text[],text,text,text,text,text,text,text,jsonb) to anon,authenticated;

create function private.invitation_public_selection(p_token text) returns jsonb
language plpgsql stable security definer set search_path to '' as $$
declare l public.pharmacy_catalogue_links; saved jsonb; recipient text; filtered jsonb;
begin
  if auth.uid() is null or p_token is null or p_token !~ '^[a-f0-9]{64}$' then return null; end if;
  select lower(btrim(email)) into recipient from auth.users
    where id=auth.uid() and email_confirmed_at is not null and deleted_at is null;
  if recipient is null then return null; end if;
  select * into l from private.catalogue_link_lookup(p_token);
  if l.id is null or l.selection_lead_id is null or l.invite_email is distinct from recipient
    or not private.catalogue_invitation_email_allowed(p_token,recipient) then return null; end if;
  select selection_items into saved from public.public_catalogue_leads where id=l.selection_lead_id and lower(btrim(email))=recipient;
  if saved is null then return null; end if;
  select coalesce(jsonb_agg(item),'[]'::jsonb) into filtered
  from jsonb_array_elements(saved) item
  join public.products p on p.id=(item->>'product_id')::uuid and p.public_listing_visible
  join public.brands b on b.id=p.brand_id and b.slug not in ('mel-uniq','mayilor')
  join public.brand_discovery_directory d on d.brand_id=b.id and d.discoverable
  where private.commercial_request_eligible(p.id)
    and not exists (select 1 from public.product_discontinuations x where x.brand_id=p.brand_id and x.ean=p.ean)
    and not exists (select 1 from public.althesia_product_specs x where x.product_id=p.id and x.market_status='food_cbd_blocked');
  return jsonb_build_object('items',filtered,'unavailable',jsonb_array_length(saved)-jsonb_array_length(filtered));
end $$;
revoke execute on function private.invitation_public_selection(text) from public, anon, authenticated;
grant execute on function private.invitation_public_selection(text) to authenticated;

create function public.invitation_public_selection(p_token text) returns jsonb
language sql stable set search_path to '' as $$
  select private.invitation_public_selection(p_token)
$$;
revoke execute on function public.invitation_public_selection(text) from public, anon, authenticated;
grant execute on function public.invitation_public_selection(text) to authenticated;
