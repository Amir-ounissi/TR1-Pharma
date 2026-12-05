create or replace function private.submit_public_brand_selection(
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
         or not (item ? 'quantity')
         or jsonb_typeof(item->'quantity') not in ('null','number')
         or (jsonb_typeof(item->'quantity')='number' and coalesce(item->>'quantity','') !~ '^[1-9][0-9]{0,3}$')
    ) then raise exception 'Sélection invalide'; end if;
  if exists (select 1 from jsonb_array_elements(p_selection) item where (item->>'quantity')::int>5000)
     or (select count(distinct item->>'product_id') from jsonb_array_elements(p_selection) item)<>jsonb_array_length(p_selection)
    then raise exception 'Sélection invalide'; end if;
  -- Unquantified interest is valid for public showcase references. It does not imply commercial availability.
  -- Existing quantified selections keep their original, stricter commercial checks.
  select coalesce(jsonb_agg(jsonb_build_object('product_id',p.id,'quantity',(item->>'quantity')::int)),'[]'::jsonb)
  into filtered
  from jsonb_array_elements(p_selection) item
  join public.products p on p.id=(item->>'product_id')::uuid and p.public_listing_visible
  join public.brands b on b.id=p.brand_id and b.slug=any(p_brand_slugs)
  join public.brand_discovery_directory d on d.brand_id=b.id and d.discoverable
  where jsonb_typeof(item->'quantity')='null'
    or (b.slug not in ('mel-uniq','mayilor') and private.commercial_request_eligible(p.id)
      and not exists (select 1 from public.product_discontinuations x where x.brand_id=p.brand_id and x.ean=p.ean)
      and not exists (select 1 from public.althesia_product_specs x where x.product_id=p.id and x.market_status='food_cbd_blocked'));
  lead:=private.submit_public_brand_interest_with_share(
    p_brand_slugs,p_pharmacy_name,p_contact_name,p_email,p_city,p_note,p_honeypot,p_share_code
  );
  update public.public_catalogue_leads set selection_items=filtered where id=lead;
  return lead;
end $$;
