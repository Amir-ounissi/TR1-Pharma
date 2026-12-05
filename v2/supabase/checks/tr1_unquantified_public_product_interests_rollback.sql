-- Manual smoke test requiring public catalogue data. All synthetic writes are rolled back.
begin;
do $$
declare used jsonb; slugs text[]; token text:=repeat('d',64); tok2 text:=repeat('c',64);
  lead uuid; ph uuid; wrong_ph uuid; l uuid; v jsonb; blocked boolean; showcase_product uuid; uid uuid:=gen_random_uuid(); lead_id uuid;
  issuer uuid:=gen_random_uuid(); unconfirmed uuid:=gen_random_uuid(); stranger uuid:=gen_random_uuid();
begin
 select jsonb_agg(jsonb_build_object('product_id',q.id,'quantity',q.qty)),array_agg(q.slug)
 into used,slugs
 from (
   select distinct on (b.slug) p.id,b.slug,case when b.slug='beauty-of-joseon' then 12 else null::int end qty
   from public.products p join public.brands b on p.brand_id=b.id
     join public.brand_discovery_directory d on d.brand_id=b.id and d.discoverable
   where b.slug in ('beauty-of-joseon','vitalora') and p.public_listing_visible
     and private.commercial_request_eligible(p.id)
     and not exists(select 1 from public.product_discontinuations di where di.brand_id=b.id and di.ean=p.ean)
     and not exists(select 1 from public.althesia_product_specs sp where sp.product_id=p.id and sp.market_status='food_cbd_blocked')
   order by b.slug,p.id
 ) q;
 if jsonb_array_length(used) is distinct from 2 then raise exception 'Fixture requires two public products'; end if;
 if has_function_privilege('anon','public.invitation_public_selection(text)','EXECUTE') then raise exception 'anonymous select grant';end if;
 select p.id into showcase_product from public.products p join public.brands b on p.brand_id=b.id where b.slug='mel-uniq' and p.public_listing_visible order by p.id limit 1;
 if showcase_product is null then raise exception 'Fixture requires a public showcase item'; end if;
 set local role anon;
 lead:=public.submit_public_brand_selection(array_append(slugs,'mel-uniq'),'TR1 Test Officine Interappareils','Test sans envoi','tr1-test-cross-device-20261205@example.invalid','Ville Test','Sélection fictive','',null,used||jsonb_build_array(jsonb_build_object('product_id',showcase_product,'quantity',null)));
 blocked:=false;
 begin
  perform public.submit_public_brand_selection(slugs,'TR1 Test Forme','Test sans envoi','tr1-test-cross-device-20261205@example.invalid','Ville Test','Doit échouer','',null,used||used);
 exception when raise_exception then blocked:=true;
 end;
 if not blocked then raise exception 'Duplicate products accepted'; end if;
 reset role;
 lead_id:=lead;
 select selection_items into v from public.public_catalogue_leads where id=lead_id;
 if jsonb_array_length(v)<>3 or not (v @> used) or not (v @> jsonb_build_array(jsonb_build_object('product_id',showcase_product,'quantity',null))) then raise exception 'Persisted interests differ: %',v;end if;
 insert into auth.users(id,email,email_confirmed_at) values
 (issuer,'tr1-test-cross-device-issuer@example.invalid',now()),
 (uid,'tr1-test-cross-device-20261205@example.invalid',now()),
 (unconfirmed,'tr1-test-cross-device-other@example.invalid',null),
 (stranger,'tr1-test-cross-device-stranger@example.invalid',now());
 insert into public.profiles(id,role) values(issuer,'owner');
 insert into public.pharmacies (name,city) values('TR1 Test Officine Interappareils','Ville Test') returning id into ph;
 insert into public.pharmacies (name,city) values('TR1 Mauvaise Officine Interappareils','Ville Test') returning id into wrong_ph;
 blocked:=false;
 begin
  insert into public.pharmacy_catalogue_links (pharmacy_id,created_by,token_hash,invite_email,expires_at,selection_lead_id)
  values(wrong_ph,issuer,encode(sha256(convert_to(tok2,'UTF8')),'hex'),'tr1-test-cross-device-20261205@example.invalid',now()+interval '30 days',lead);
 exception when raise_exception then blocked:=true;
 end;
 if not blocked then raise exception 'Other pharmacy accepted';end if;
 blocked:=false;
 begin
  insert into public.pharmacy_catalogue_links (pharmacy_id,created_by,token_hash,invite_email,expires_at,selection_lead_id)
  values(ph,issuer,encode(sha256(convert_to(tok2,'UTF8')),'hex'),'tr1-test-cross-device-stranger@example.invalid',now()+interval '30 days',lead);
 exception when raise_exception then blocked:=true;
 end;
 if not blocked then raise exception 'Other recipient accepted';end if;
 set local role authenticated;
 perform set_config('request.jwt.claim.sub',issuer::text,true);
 insert into public.pharmacy_catalogue_links (pharmacy_id,token_hash,invite_email,expires_at,selection_lead_id)
 values(ph,encode(sha256(convert_to(token,'UTF8')),'hex'),'tr1-test-cross-device-20261205@example.invalid',now()+interval '30 days',lead)
 returning id into l;
 set local role authenticated;
 perform set_config('request.jwt.claim.sub',stranger::text,true);
 if public.invitation_public_selection(token) is not null then raise exception 'Other verified recipient could read selection';end if;
 perform set_config('request.jwt.claim.sub',unconfirmed::text,true);
 if public.invitation_public_selection(token) is not null then raise exception 'Unverified user could read selection';end if;
 perform set_config('request.jwt.claim.sub',uid::text,true);
 if exists(select 1 from public.public_catalogue_leads k where k.id=lead) then raise exception 'Recipient could access lead directly';end if;
 v:=public.invitation_public_selection(token);
 if not ((v->'items') @> used and used @> (v->'items')) or v is null then raise exception 'Verified recipient lost one or both quantities: %',v;end if;
 if v->>'unavailable'<>'1' then raise exception 'Showcase product should be unavailable for private add: %',v; end if;
 if public.invitation_public_selection(tok2) is not null then raise exception 'Unbound token displayed selection';end if;
 reset role;
 update public.pharmacy_catalogue_links set revoked_at=now() where id=l;
 set local role authenticated;
 if public.invitation_public_selection(token) is not null then raise exception 'Revoked token displayed selection';end if;
 reset role;
end $$;
select 'OK: structured interest with no quantity, legacy exact quantity, unavailable showcase not imported, wrong recipient/office and revoked token rejected' result;
rollback;
