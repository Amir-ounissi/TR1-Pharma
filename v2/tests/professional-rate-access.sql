-- Integration test for the December 2026 catalogue fixture (11 brands + separate VOG range).
begin;
-- Integration checks for an isolated, rolled-back pharmacy. No outbound actions.
do $checks$
declare
  ph uuid; u uuid; proprietor uuid; k text:=replace(gen_random_uuid()::text,'-','')||replace(gen_random_uuid()::text,'-','');
  invitation uuid; payload jsonb; rates jsonb; all_prices jsonb; expected_count int; hidden uuid; suspended uuid;
begin
  select id into strict u from public.profiles where role='pharmacy' limit 1;
  select id into strict proprietor from public.profiles where role='owner' limit 1;
  insert into public.pharmacies(name, city) values ('TEST ROLLBACK '||gen_random_uuid(),'Test') returning id into ph;
  select count(*) into expected_count from public.brand_discovery_directory where discoverable;
  insert into public.pharmacy_catalogue_links(pharmacy_id, token_hash, invite_email, expires_at, created_by)
  values (ph, encode(sha256(convert_to(k,'UTF8')),'hex'), 'test@example.invalid', now()+interval '1 day',proprietor) returning id into invitation;
  if public.catalogue_link_data('invalid') is not null or public.catalogue_link_data(repeat('0',64)) is not null then raise exception 'invalid token'; end if;
  payload:=public.catalogue_link_data(k);
  all_prices:=(payload->'products')||(payload->'price_preview');
  if jsonb_array_length(payload->'brands') is distinct from expected_count or jsonb_array_length(all_prices) is distinct from 282 or jsonb_array_length(payload->'price_preview') is distinct from 8 then
    raise exception 'coverage: expected % brands, got %, % prices and % previews',expected_count,jsonb_array_length(payload->'brands'),jsonb_array_length(all_prices),jsonb_array_length(payload->'price_preview');
  end if;
  if exists(select from jsonb_array_elements(payload->'price_preview') p where private.commercial_request_eligible((p->>'id')::uuid) or p->>'brand_slug' not in ('mayilor','mel-uniq')) then raise exception 'preview eligibility'; end if;
  if exists(select from jsonb_array_elements(all_prices) p where coalesce((p->>'price_ht')::numeric,0)<=0) then raise exception 'missing price'; end if;
  if private.officine_quote_rows(u,ph)<>'[]'::jsonb then raise exception 'nonmember'; end if;
  insert into public.pharmacy_memberships(pharmacy_id,user_id,active) values(ph,u,true);
  rates:=private.officine_quote_rows(u,ph);
  if jsonb_array_length(rates) is distinct from 282 or (select count(distinct p->>'brand_id') from jsonb_array_elements(rates) p)<>expected_count then raise exception 'default grants'; end if;
  if exists (select p->>'id',p->>'price_ht' from jsonb_array_elements(rates) p except select p->>'id',p->>'price_ht' from jsonb_array_elements(all_prices) p) then raise exception 'price parity'; end if;
  if exists(select from public.pharmacy_brand_access where pharmacy_id=ph) then raise exception 'unexpected order access'; end if;
  update public.pharmacy_catalogue_links set presentation_without_korean_terms=true where id=invitation;
  payload:=public.catalogue_link_data(k);
  if payload->>'mode' is distinct from 'presentation_without_korean_terms' or payload?'price_preview' or exists(select from jsonb_array_elements(payload->'products') p where not private.presentation_brand_has_terms(p->>'brand_slug')) then raise exception 'limited invitation'; end if;
  update public.pharmacy_catalogue_links set presentation_without_korean_terms=false where id=invitation;
  select id into strict hidden from public.brands where slug='mayilor';
  select id into strict suspended from public.brands where slug='vk-swiss';
  update private.officine_quote_brands set enabled=false where pharmacy_id=ph and brand_id=hidden;
  insert into public.pharmacy_brand_access(pharmacy_id,brand_id,active) values(ph,suspended,false);
  update public.pharmacy_memberships set active=false where pharmacy_id=ph;
  if private.officine_quote_rows(u,ph)<>'[]'::jsonb then raise exception 'inactive member'; end if;
  update public.pharmacy_memberships set active=true where pharmacy_id=ph;
  payload:=public.catalogue_link_data(k);
  if jsonb_array_length(private.officine_quote_rows(u,ph))<>272 or jsonb_array_length(payload->'brands')<>expected_count-2 or jsonb_array_length((payload->'products')||(payload->'price_preview'))<>272 then raise exception 'blocked brands'; end if;
  update public.pharmacy_catalogue_links set activated_at=now(),activated_by=u where id=invitation;
  if public.catalogue_link_data(k) is not null then raise exception 'activated token should require login'; end if;
  update public.pharmacy_catalogue_links set activated_at=null,activated_by=null,created_at=now()-interval '2 days',expires_at=now()-interval '1 day' where id=invitation;
  if public.catalogue_link_data(k) is not null then raise exception 'expired token'; end if;
  update public.pharmacy_catalogue_links set expires_at=now()+interval '1 day', revoked_at=now() where id=invitation;
  if public.catalogue_link_data(k) is not null then raise exception 'revoked token'; end if;
  if exists(select from jsonb_array_elements(public.public_catalogue_data()->'products') p where p ?| array['price_ht','tiers','vat_rate']) then raise exception 'public price'; end if;
end $checks$;
rollback;
