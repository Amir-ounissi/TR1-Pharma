-- Personal catalogue grants do not grant any access to the owner or pharmacy workspaces.
alter table private.sales_catalogue_links
  add column id uuid not null default gen_random_uuid() unique,
  add column pharmacy_ids uuid[] not null default '{}',
  add column unclaimed boolean not null default false;
alter table private.sales_catalogue_links enable row level security;
revoke all on private.sales_catalogue_links from public,anon,authenticated;

create table private.sales_orders(
 id uuid primary key default gen_random_uuid(),
 link_id uuid not null references private.sales_catalogue_links(id),
 nonce uuid not null,
 agent text not null,
 pharmacy jsonb not null,
 snapshot jsonb not null,
 status text not null default 'pending' check(status in ('pending','approved','declined')),
 created_at timestamptz not null default now(), reviewed_at timestamptz, reviewed_by uuid,
 unique(link_id,nonce)
);
alter table private.sales_orders enable row level security;
revoke all on private.sales_orders from public,anon,authenticated;
create index sales_orders_created on private.sales_orders(created_at desc);
create index sales_orders_by_link on private.sales_orders(link_id,created_at desc);

CREATE OR REPLACE FUNCTION private.sales_catalogue_data(p_token text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare grant_row private.sales_catalogue_links; rates jsonb;
begin
  if p_token is null or p_token !~ '^[0-9a-f]{64}$' then return null; end if;
  select * into grant_row from private.sales_catalogue_links
  where token_hash=encode(sha256(convert_to(p_token,'UTF8')),'hex')
    and not unclaimed and revoked_at is null and expires_at>now();
  if not found then return null; end if;
  select coalesce(jsonb_agg(jsonb_build_object(
    'id',p.id,'brand_slug',b.slug,'vat_rate',p.vat_rate,'min_qty',p.min_qty,'qty_step',p.qty_step,
    'price_ht',private.catalogue_link_price(null,p.id,p.min_qty),
    'tiers',coalesce((select jsonb_agg(jsonb_build_object(
        'min_qty',q.min_qty,'price_ht',private.catalogue_link_price(null,p.id,q.min_qty)) order by q.min_qty)
      from (select tier.min_qty from public.product_quantity_tiers tier
            where tier.product_id=p.id and tier.verified and tier.min_qty>p.min_qty
            union select o.paid_quantity from public.althesia_trade_offers o
            where o.product_id=p.id and o.price_confirmed and o.free_quantity=0 and o.paid_quantity>p.min_qty) q),'[]'::jsonb)
  ) order by b.slug,p.id),'[]'::jsonb) into rates
  from public.products p join public.brands b on b.id=p.brand_id
  join public.brand_discovery_directory d on d.brand_id=b.id and d.discoverable
  where b.slug=any(grant_row.brand_slugs) and p.public_listing_visible and p.price_ht>0
    and not exists(select 1 from public.product_discontinuations x where x.brand_id=b.id and x.ean=p.ean)
    and not exists(select 1 from public.althesia_product_specs x where x.product_id=p.id and x.market_status='food_cbd_blocked');
  return jsonb_build_object('name',grant_row.display_name,'expires_at',grant_row.expires_at,
    'slugs',grant_row.brand_slugs,'rates',rates,
    'pharmacies',(select coalesce(jsonb_agg(jsonb_build_object('id',p.id,'name',p.name,'city',p.city) order by p.name),'[]'::jsonb)
        from public.pharmacies p where p.id=any(grant_row.pharmacy_ids)));
end $function$;

create or replace function private.sales_desk()
returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 if auth.uid() is null or not public.tr1_is_owner() then raise exception 'owner_only'; end if;
 return jsonb_build_object(
   'links',coalesce((select jsonb_agg(jsonb_build_object('id',l.id,'name',l.display_name,'slugs',l.brand_slugs,
      'pharmacy_ids',l.pharmacy_ids,'expires_at',l.expires_at,'revoked_at',l.revoked_at,'unclaimed',l.unclaimed)
      order by l.created_at desc) from private.sales_catalogue_links l),'[]'::jsonb),
   'brands',(select jsonb_agg(jsonb_build_object('slug',b.slug,'name',b.name) order by b.name)
     from (select b.slug,b.name from public.brands b join public.brand_discovery_directory d on d.brand_id=b.id where d.discoverable
       union select 'vog-protect','Vog Protect') b),
   'pharmacies',coalesce((select jsonb_agg(jsonb_build_object('id',p.id,'name',p.name,'city',p.city) order by p.name) from public.pharmacies p),'[]'::jsonb),
   'orders',coalesce((select jsonb_agg(to_jsonb(o)-'nonce'-'link_id'-'reviewed_by' order by o.created_at desc)
      from private.sales_orders o),'[]'::jsonb));
end $$;

create or replace function private.manage_sales_link(p_id uuid,p_name text,p_slugs text[],p_hash text,p_revoke boolean,p_pharmacies uuid[])
returns uuid language plpgsql security definer set search_path='' as $$
declare l private.sales_catalogue_links; result uuid;
begin
 if auth.uid() is null or not public.tr1_is_owner() then raise exception 'owner_only'; end if;
 if p_id is not null then
   select * into l from private.sales_catalogue_links where id=p_id and revoked_at is null for update;
   if l.id is null then raise exception 'invalid_link'; end if;
   if p_revoke then
     update private.sales_catalogue_links set revoked_at=now() where id=l.id;
     return l.id;
   end if;
 end if;
 if p_revoke is distinct from false or p_name is null or length(btrim(p_name)) not between 1 and 100
    or p_name~'[[:cntrl:]]' or coalesce(cardinality(p_slugs),0) not between 1 and 100
    or p_pharmacies is null or array_ndims(p_slugs)<>1 or coalesce(array_ndims(p_pharmacies),1)<>1
    or exists(select from unnest(p_slugs) t(s) where s is null or (s<>'vog-protect'
      and not (s=any(coalesce(l.brand_slugs,'{}'))) and not exists(
         select from public.brands b join public.brand_discovery_directory d on d.brand_id=b.id where b.slug=s and d.discoverable)))
    or exists(select from unnest(p_pharmacies) t(pid) where pid is null or
      (not (pid=any(coalesce(l.pharmacy_ids,'{}'))) and not exists(select from public.pharmacies p where p.id=pid)))
 then raise exception 'invalid_scope'; end if;
 if p_id is null then
   if p_hash is null or p_hash!~'^[a-f0-9]{64}$' then raise exception 'invalid_link'; end if;
   insert into private.sales_catalogue_links(token_hash,display_name,brand_slugs,pharmacy_ids,expires_at)
     values(p_hash,btrim(p_name),p_slugs,p_pharmacies,'infinity') returning id into result;
 else
   if p_hash is not null or p_name<>l.display_name then raise exception 'invalid_link'; end if;
   update private.sales_catalogue_links set brand_slugs=p_slugs,pharmacy_ids=p_pharmacies where id=l.id returning id into result;
 end if;
 return result;
end $$;

create or replace function private.claim_sales_link(p_id uuid,p_hash text)
returns uuid language plpgsql security definer set search_path='' as $$
declare claimed uuid;
begin
 if auth.uid() is null or not public.tr1_is_owner() then raise exception 'owner_only'; end if;
 if p_hash is null or p_hash!~'^[a-f0-9]{64}$' then raise exception 'invalid_link'; end if;
 update private.sales_catalogue_links set token_hash=p_hash,unclaimed=false
 where id=p_id and revoked_at is null and unclaimed and expires_at>now() returning id into claimed;
 if claimed is null then raise exception 'invalid_link'; end if;
 return claimed;
end $$;

create or replace function private.sales_order_document(p_id uuid)
returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 if auth.uid() is null or not public.tr1_is_owner() then raise exception 'owner_only'; end if;
 return (select to_jsonb(o)-'nonce'-'link_id'-'reviewed_by' from private.sales_orders o where id=p_id);
end $$;

create or replace function private.review_sales_order(p_id uuid,p_status text)
returns boolean language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or not public.tr1_is_owner() then raise exception 'owner_only'; end if;
 if p_status not in ('approved','declined') or p_status is null then raise exception 'invalid_decision'; end if;
 update private.sales_orders set status=p_status,reviewed_at=now(),reviewed_by=auth.uid() where id=p_id and status='pending';
 return found;
end $$;

-- Invitation plus a short-lived, purpose-specific server attestation.
-- Only the signed cart re-priced by the app can be submitted. No read API for agents.
create or replace function private.receive_sales_order(p_token text,p_payload text,p_issued bigint,p_signature text)
returns uuid language plpgsql security definer set search_path='' as $$
declare
 signing_key text; l private.sales_catalogue_links; data jsonb; ph jsonb; snap jsonb; n uuid;
 previous private.sales_orders; receipt uuid; row_count int;
begin
 if p_token is null or p_token!~'^[a-f0-9]{64}$' or p_signature is null or p_signature!~'^[a-f0-9]{64}$'
    or p_issued is null or abs(extract(epoch from now())-p_issued)>120
    or p_payload is null or octet_length(p_payload)>100000 then raise exception 'invalid_order'; end if;
 select decrypted_secret into signing_key from vault.decrypted_secrets where name='tr1_v2_restricted_request_key';
 if signing_key is null or extensions.hmac(convert_to('tr1-sales-order-v1.'||p_token||'.'||p_issued||'.'||p_payload,'UTF8'),
     convert_to(signing_key,'UTF8'),'sha256')<>decode(p_signature,'hex') then raise exception 'invalid_order'; end if;
 select * into l from private.sales_catalogue_links where token_hash=encode(sha256(convert_to(p_token,'UTF8')),'hex')
   and not unclaimed and revoked_at is null and expires_at>now() for update;
 if not found then raise exception 'invalid_link'; end if;
 data:=p_payload::jsonb; ph:=data->'pharmacy'; snap:=data->'snapshot'; n:=(data->>'nonce')::uuid;
 if n is null or jsonb_typeof(ph) is distinct from 'object' or jsonb_typeof(snap->'brands') is distinct from 'array'
    or jsonb_array_length(snap->'brands') not between 1 and 100
    or coalesce(length(btrim(ph->>'name')),0) not between 2 and 150
    or coalesce(length(btrim(ph->>'city')),0) not between 2 and 100
    or coalesce(length(ph->>'email'),0)>254 or coalesce(length(ph->>'note'),0)>500
    or jsonb_typeof(ph->'existing') is distinct from 'boolean'
    or (ph->>'existing'='false' and coalesce(length(ph->>'email'),0)=0)
    then raise exception 'invalid_order'; end if;
 if nullif(ph->>'id','') is not null and not exists(
   select from public.pharmacies p where p.id=any(l.pharmacy_ids) and p.id=(ph->>'id')::uuid
   and btrim(p.name)=ph->>'name' and (nullif(btrim(p.city),'') is null or btrim(p.city)=ph->>'city')
   and ph->>'existing'='true') then raise exception 'invalid_scope'; end if;
 if exists(select from jsonb_array_elements(snap->'brands') b
   where not coalesce((b->>'slug')=any(l.brand_slugs),false) or jsonb_typeof(b->'items') is distinct from 'array'
   or jsonb_array_length(b->'items')=0) then raise exception 'invalid_scope'; end if;
 select count(*) into row_count from jsonb_array_elements(snap->'brands') b, jsonb_array_elements(b->'items') i;
 if row_count not between 1 and 100 or exists(
    select from jsonb_array_elements(snap->'brands') b, jsonb_array_elements(b->'items') i
    where coalesce((i->>'paid')::int,0) not between 1 and 5000 or coalesce((i->>'unitHtCents')::bigint,0)<=0
       or case when b->>'slug'='vog-protect' then coalesce(i->>'id','') not like 'vog:_%'
         else not exists(select from public.products p join public.brands br on br.id=p.brand_id
           join public.brand_discovery_directory d on d.brand_id=br.id and d.discoverable
           where p.id=(i->>'id')::uuid and br.slug=b->>'slug' and p.public_listing_visible and p.price_ht>0
           and not exists(select from public.product_discontinuations x where x.brand_id=p.brand_id and x.ean=p.ean)
           and not exists(select from public.althesia_product_specs x where x.product_id=p.id and x.market_status='food_cbd_blocked'))
       end) then raise exception 'invalid_scope'; end if;
 select * into previous from private.sales_orders where link_id=l.id and nonce=n;
 if found then
   if previous.pharmacy<>ph or previous.snapshot<>snap then raise exception 'nonce_conflict'; end if;
   return previous.id;
 end if;
 select id into receipt from private.sales_orders where link_id=l.id and created_at>=now()-interval '3 minutes'
     and pharmacy=ph and snapshot=snap order by created_at desc limit 1;
 if found then return receipt; end if;
 if (select count(*) from private.sales_orders where link_id=l.id and created_at>=now()-interval '10 minutes')>=20 then
    raise exception 'sales_limit'; end if;
 insert into private.sales_orders(link_id,nonce,agent,pharmacy,snapshot) values(l.id,n,l.display_name,ph,snap)
   returning id into receipt;
 return receipt;
end $$;

create or replace function public.sales_desk() returns jsonb language sql stable security invoker set search_path=''
as $$ select private.sales_desk() $$;
revoke all on function private.sales_desk(),public.sales_desk() from public,anon,authenticated;
grant execute on function private.sales_desk(),public.sales_desk() to authenticated;

create or replace function public.manage_sales_link(p_id uuid,p_name text,p_slugs text[],p_hash text,p_revoke boolean,p_pharmacies uuid[]) returns uuid language sql volatile security invoker set search_path=''
as $$ select private.manage_sales_link(p_id,p_name,p_slugs,p_hash,p_revoke,p_pharmacies) $$;
revoke all on function private.manage_sales_link(uuid,text,text[],text,boolean,uuid[]),public.manage_sales_link(uuid,text,text[],text,boolean,uuid[]) from public,anon,authenticated;
grant execute on function private.manage_sales_link(uuid,text,text[],text,boolean,uuid[]),public.manage_sales_link(uuid,text,text[],text,boolean,uuid[]) to authenticated;

create or replace function public.claim_sales_link(p_id uuid,p_hash text) returns uuid language sql volatile security invoker set search_path=''
as $$ select private.claim_sales_link(p_id,p_hash) $$;
revoke all on function private.claim_sales_link(uuid,text),public.claim_sales_link(uuid,text) from public,anon,authenticated;
grant execute on function private.claim_sales_link(uuid,text),public.claim_sales_link(uuid,text) to authenticated;

create or replace function public.review_sales_order(p_id uuid,p_status text) returns boolean language sql volatile security invoker set search_path=''
as $$ select private.review_sales_order(p_id,p_status) $$;
revoke all on function private.review_sales_order(uuid,text),public.review_sales_order(uuid,text) from public,anon,authenticated;
grant execute on function private.review_sales_order(uuid,text),public.review_sales_order(uuid,text) to authenticated;

create or replace function public.sales_order_document(p_id uuid) returns jsonb language sql stable security invoker set search_path=''
as $$ select private.sales_order_document(p_id) $$;
revoke all on function private.sales_order_document(uuid),public.sales_order_document(uuid) from public,anon,authenticated;
grant execute on function private.sales_order_document(uuid),public.sales_order_document(uuid) to authenticated;

create or replace function public.receive_sales_order(p_token text,p_payload text,p_issued bigint,p_signature text) returns uuid language sql volatile security invoker set search_path=''
as $$ select private.receive_sales_order(p_token,p_payload,p_issued,p_signature) $$;
revoke all on function private.receive_sales_order(text,text,bigint,text),public.receive_sales_order(text,text,bigint,text) from public,anon,authenticated;
grant execute on function private.receive_sales_order(text,text,bigint,text),public.receive_sales_order(text,text,bigint,text) to anon,authenticated;
notify pgrst,'reload schema';
