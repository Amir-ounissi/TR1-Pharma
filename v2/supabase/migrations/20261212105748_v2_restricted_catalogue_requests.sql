-- Quote intake from a restricted invitation. Does not create a customer account, order or email.
create table public.restricted_catalogue_requests (
  id uuid primary key default pg_catalog.gen_random_uuid(),
  catalogue_link_id uuid not null references public.pharmacy_catalogue_links(id) on delete restrict,
  pharmacy_id uuid not null references public.pharmacies(id) on delete restrict,
  pharmacy_name text not null,
  city text,
  contact_name text not null check (char_length(contact_name) between 2 and 120),
  contact_email text not null check (char_length(contact_email) between 3 and 254),
  matches_invitation_email boolean not null default false,
  note text not null default '' check (char_length(note)<=600),
  quote_snapshot jsonb not null check (jsonb_typeof(quote_snapshot)='object'),
  fingerprint bytea not null check (octet_length(fingerprint)=32),
  created_at timestamptz not null default now()
);
create index restricted_catalogue_requests_recent on public.restricted_catalogue_requests(created_at desc);
create index restricted_catalogue_requests_link_recent on public.restricted_catalogue_requests(catalogue_link_id,created_at desc);
create index restricted_catalogue_requests_pharmacy on public.restricted_catalogue_requests(pharmacy_id);
alter table public.restricted_catalogue_requests enable row level security;
revoke all on public.restricted_catalogue_requests from public,anon,authenticated;
grant select on public.restricted_catalogue_requests to authenticated;
create policy restricted_catalogue_requests_owner_read on public.restricted_catalogue_requests
  for select to authenticated using ((select auth.uid()) is not null and (select public.tr1_is_owner()));

-- Only the V2 server signs a payload, after token-scoped catalogue and price validation.
-- The write repeats the link's authority check under a row lock; the catalogue remains read-only otherwise.
create function private.receive_restricted_catalogue_request(p_token text,p_payload text,p_issued bigint,p_signature text)
returns uuid language plpgsql security definer set search_path='' as $$
declare
  signing_key text;
  l public.pharmacy_catalogue_links;
  ph public.pharmacies;
  data jsonb;
  contact jsonb;
  snapshot jsonb;
  payload_hash bytea;
  receipt uuid;
begin
  if p_token is null or p_token !~ '^[a-f0-9]{64}$' or p_signature is null or p_signature !~ '^[a-f0-9]{64}$'
     or p_issued is null or pg_catalog.abs(extract(epoch from pg_catalog.now())-p_issued)>120
     or p_payload is null or pg_catalog.octet_length(p_payload)>100000 then
    raise exception 'restricted_request_invalid';
  end if;
  select decrypted_secret into signing_key from vault.decrypted_secrets where name='tr1_v2_restricted_request_key';
  if signing_key is null or extensions.hmac(pg_catalog.convert_to(p_token||'.'||p_issued||'.'||p_payload,'UTF8'),pg_catalog.convert_to(signing_key,'UTF8'),'sha256')<>pg_catalog.decode(p_signature,'hex') then
    raise exception 'restricted_request_invalid';
  end if;
  select * into l from public.pharmacy_catalogue_links
  where token_hash=pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(p_token,'UTF8')),'hex')
    and presentation_without_korean_terms and revoked_at is null and expires_at>pg_catalog.now()
  for update;
  if l.id is null then raise exception 'restricted_request_expired'; end if;
  data:=p_payload::jsonb;
  contact:=data->'contact';
  snapshot:=data->'snapshot';
  if coalesce(pg_catalog.jsonb_typeof(snapshot->'brands'),'null')<>'array' or coalesce(pg_catalog.jsonb_array_length(snapshot->'brands'),0) not between 1 and 12
     or coalesce(pg_catalog.jsonb_typeof(contact),'null')<>'object' then
    raise exception 'restricted_request_invalid';
  end if;
  payload_hash:=pg_catalog.sha256(pg_catalog.convert_to(p_payload,'UTF8'));
  select id into receipt from public.restricted_catalogue_requests
    where catalogue_link_id=l.id and fingerprint=payload_hash and created_at>=pg_catalog.now()-interval '10 minutes'
    order by created_at desc limit 1;
  if receipt is not null then return receipt; end if;
  if (select count(*) from (select 1 from public.restricted_catalogue_requests
    where catalogue_link_id=l.id and created_at>=pg_catalog.now()-interval '1 hour' limit 8) recent)>=8 then
    raise exception 'restricted_request_rate_limited';
  end if;
  select * into ph from public.pharmacies where id=l.pharmacy_id;
  insert into public.restricted_catalogue_requests (
    catalogue_link_id,pharmacy_id,pharmacy_name,city,contact_name,contact_email,matches_invitation_email,note,quote_snapshot,fingerprint
  ) values (l.id,l.pharmacy_id,ph.name,ph.city,contact->>'name',contact->>'email',
    coalesce(l.invite_email=(contact->>'email'),false),coalesce(contact->>'note',''),snapshot,payload_hash)
  returning id into receipt;
  return receipt;
end $$;

revoke all on function private.receive_restricted_catalogue_request(text,text,bigint,text) from public,anon,authenticated;
grant execute on function private.receive_restricted_catalogue_request(text,text,bigint,text) to anon,authenticated;
create function public.receive_restricted_catalogue_request(p_token text,p_payload text,p_issued bigint,p_signature text)
returns uuid language sql security invoker set search_path='' as $$
  select private.receive_restricted_catalogue_request(p_token,p_payload,p_issued,p_signature);
$$;
revoke all on function public.receive_restricted_catalogue_request(text,text,bigint,text) from public,anon,authenticated;
grant execute on function public.receive_restricted_catalogue_request(text,text,bigint,text) to anon,authenticated;
