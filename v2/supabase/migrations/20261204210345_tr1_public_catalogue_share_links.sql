-- Public presentation links are sources for submitted leads, never authentication.
create table public.public_catalogue_share_links (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[a-f0-9]{64}$'),
  label text not null check (char_length(btrim(label)) between 2 and 120),
  pharmacy_id uuid references public.pharmacies(id) on delete set null,
  created_at timestamptz not null default now(),
  revoked_at timestamptz,
  check (revoked_at is null or revoked_at >= created_at)
);

create unique index public_catalogue_share_one_active_per_pharmacy
  on public.public_catalogue_share_links(pharmacy_id)
  where pharmacy_id is not null and revoked_at is null;

alter table public.public_catalogue_share_links enable row level security;
revoke all on public.public_catalogue_share_links from public, anon, authenticated;
grant select,insert,update on public.public_catalogue_share_links to authenticated;
create policy public_share_owner_select on public.public_catalogue_share_links
  for select to authenticated using ((select public.tr1_is_owner()));
create policy public_share_owner_insert on public.public_catalogue_share_links
  for insert to authenticated with check ((select public.tr1_is_owner()));
create policy public_share_owner_update on public.public_catalogue_share_links
  for update to authenticated using ((select public.tr1_is_owner()))
  with check ((select public.tr1_is_owner()));

alter table public.public_catalogue_leads add column public_share_link_id uuid
  references public.public_catalogue_share_links(id) on delete set null;
create index public_catalogue_leads_public_share_index
  on public.public_catalogue_leads(public_share_link_id)
  where public_share_link_id is not null;

create function private.submit_public_brand_interest_with_share(
  p_brand_slugs text[], p_pharmacy_name text, p_contact_name text, p_email text,
  p_city text, p_note text, p_honeypot text, p_share_code text
) returns uuid
language plpgsql security definer set search_path to ''
as $function$
declare
  lead_id uuid;
  share_id uuid;
begin
  lead_id := private.submit_public_brand_interests(
    p_brand_slugs, p_pharmacy_name, p_contact_name, p_email, p_city, p_note, p_honeypot
  );
  if p_share_code is not null and p_share_code ~ '^[a-f0-9]{64}$' then
    select s.id into share_id from public.public_catalogue_share_links s
      where s.code = p_share_code and s.revoked_at is null
      for share;
    if share_id is not null then
      update public.public_catalogue_leads set public_share_link_id=share_id where id=lead_id;
    end if;
  end if;
  return lead_id;
end;
$function$;
revoke execute on function private.submit_public_brand_interest_with_share(text[],text,text,text,text,text,text,text) from public;
grant execute on function private.submit_public_brand_interest_with_share(text[],text,text,text,text,text,text,text) to anon,authenticated;

create function public.submit_public_brand_interest_with_share(
  p_brand_slugs text[], p_pharmacy_name text, p_contact_name text, p_email text,
  p_city text, p_note text, p_honeypot text, p_share_code text
) returns uuid
language sql security invoker set search_path to ''
as $function$
  select private.submit_public_brand_interest_with_share(
    p_brand_slugs, p_pharmacy_name, p_contact_name, p_email, p_city, p_note, p_honeypot, p_share_code
  );
$function$;
revoke execute on function public.submit_public_brand_interest_with_share(text[],text,text,text,text,text,text,text) from public;
grant execute on function public.submit_public_brand_interest_with_share(text[],text,text,text,text,text,text,text) to anon,authenticated;
