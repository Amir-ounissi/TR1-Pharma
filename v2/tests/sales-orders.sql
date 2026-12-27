-- Smoke test with throwaway fixtures. No outbound integrations, no fixture persists.
begin;
do $test$
declare actor uuid; key_text text; t text:=encode(extensions.gen_random_bytes(32),'hex'); link uuid; r uuid;
  a jsonb; ph uuid; stamp bigint:=floor(extract(epoch from now())); sig text;
  data jsonb; body text; slugs text[]; token2 text:=encode(extensions.gen_random_bytes(32),'hex');
begin
  select id into strict actor from public.profiles where role='owner' limit 1;
  select id into strict ph from public.pharmacies limit 1;
  if has_function_privilege('anon','public.sales_desk()','execute') then raise exception 'anon desk'; end if;
  if has_table_privilege('authenticated','private.sales_orders','SELECT') then raise exception 'orders exposed'; end if;
  begin
    perform public.sales_desk();
    raise exception 'owner missing check';
  exception when others then if sqlerrm<>'owner_only' then raise; end if; end;
  perform set_config('request.jwt.claim.sub',actor::text,true);
  select array_agg(b->>'slug' order by b->>'slug') into slugs from jsonb_array_elements(public.sales_desk()->'brands') b where b->>'slug'<>'vitalora';
  if cardinality(slugs)<>18 then raise exception 'unexpected brand count';end if;
  link:=public.manage_sales_link(null,'TR1 TEST',slugs,encode(sha256(convert_to(t,'UTF8')),'hex'),false,array[ph]);
  a:=public.sales_catalogue_data(t);
  if a is null or jsonb_array_length(a->'pharmacies')<>1 or a->'slugs'?'vitalora' or not (a->'slugs'?'vog-protect')
      or exists(select from jsonb_array_elements(a->'rates') p where p->>'brand_slug'='vitalora')
      or (select count(distinct p->>'brand_slug') from jsonb_array_elements(a->'rates') p)<>17 then raise exception 'sales filtering'; end if;
  if public.sales_catalogue_data('wrong') is not null then raise exception 'invalid token accepted'; end if;
  if public.sales_desk()::text like '%token_hash%' then raise exception 'link leakage'; end if;
  update private.sales_catalogue_links set unclaimed=true where id=link;
  if public.sales_catalogue_data(t) is not null then raise exception 'unclaimed'; end if;
  if public.claim_sales_link(link,encode(sha256(convert_to(token2,'UTF8')),'hex')) is distinct from link then raise exception 'claim'; end if;
  begin
    perform public.claim_sales_link(link,encode(sha256(convert_to(t,'UTF8')),'hex'));
    raise exception 'second claim';
  exception when others then if sqlerrm<>'invalid_link' then raise; end if; end;
  t:=token2;
  perform set_config('request.jwt.claim.sub','',true);
  select decrypted_secret into strict key_text from vault.decrypted_secrets where name='tr1_v2_restricted_request_key';
  select jsonb_build_object('nonce',gen_random_uuid(),'pharmacy',jsonb_build_object('name','TEST DEMO','city','Test','existing',false,'email','demo@example.invalid','note',''),
    'snapshot',jsonb_build_object('paid',6,'free',0,'purchaseHtCents',6*round((x->>'price_ht')::numeric*100),'shipping','[]'::jsonb,
    'brands',jsonb_build_array(jsonb_build_object('slug',x->>'brand_slug','name','Biodance','items',jsonb_build_array(jsonb_build_object('id',x->>'id','paid',6,'unitHtCents',round((x->>'price_ht')::numeric*100))))))) into data
    from jsonb_array_elements(a->'rates') x where x->>'brand_slug'='biodance' and x->>'min_qty'='6' limit 1;
  body:=data::text;
  sig:=encode(extensions.hmac(convert_to('tr1-sales-order-v1.'||t||'.'||stamp||'.'||body,'UTF8'),convert_to(key_text,'UTF8'),'sha256'),'hex');
  r:=public.receive_sales_order(t,body,stamp,sig);
  if r is null or public.receive_sales_order(t,body,stamp,sig) is distinct from r then raise exception 'duplicate'; end if;
  begin
    perform public.receive_sales_order(t,body||' ',stamp,sig);
    raise exception 'altered order accepted';
  exception when others then if sqlerrm<>'invalid_order' then raise; end if; end;
  body:=jsonb_set(data,'{snapshot,brands,0,slug}','"vitalora"')::text;
  sig:=encode(extensions.hmac(convert_to('tr1-sales-order-v1.'||t||'.'||stamp||'.'||body,'UTF8'),convert_to(key_text,'UTF8'),'sha256'),'hex');
  begin
    perform public.receive_sales_order(t,body,stamp,sig);
    raise exception 'brand outside grant';
  exception when others then if sqlerrm<>'invalid_scope' then raise; end if; end;
  perform set_config('request.jwt.claim.sub',actor::text,true);
  if public.sales_order_document(r)->>'agent' is distinct from 'TR1 TEST' or public.sales_order_document(r)->>'status' is distinct from 'pending' then raise exception 'attribution'; end if;
  if not public.review_sales_order(r,'approved') or public.review_sales_order(r,'declined') then raise exception 'decision';end if;
  perform public.manage_sales_link(link,'TR1 TEST',array['biodance'],null,false,'{}');
  a:=public.sales_catalogue_data(t);
  if jsonb_array_length(a->'pharmacies')<>0 or exists(select from jsonb_array_elements(a->'rates') x where x->>'brand_slug'<>'biodance') then raise exception 'scope edit';end if;
  perform public.manage_sales_link(link,'TR1 TEST',slugs,null,true,'{}');
  if public.sales_catalogue_data(t) is not null then raise exception 'revoked'; end if;
  begin
    perform public.receive_sales_order(t,body,stamp,sig);
    raise exception 'revoked submitted';
  exception when others then if sqlerrm<>'invalid_link' then raise; end if; end;
end $test$;
select 'OK' as checks;
rollback;
