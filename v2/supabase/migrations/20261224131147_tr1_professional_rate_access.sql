-- Reading an indicative price does not grant permission to order or to reopen a suspended brand.
create or replace function private.tr1_init_officine_rates()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if not exists (select 1 from public.profiles u where u.id=new.user_id and u.role='pharmacy') then
    return new;
  end if;
  insert into private.officine_quote_brands(pharmacy_id, brand_id, enabled)
  select new.pharmacy_id, d.brand_id, true
    from public.brand_discovery_directory d
   where d.discoverable
     and not exists (select 1 from public.pharmacy_brand_access a
       where a.pharmacy_id=new.pharmacy_id and a.brand_id=d.brand_id and not a.active)
  on conflict (pharmacy_id,brand_id) do nothing;
  return new;
end $$;
revoke all on function private.tr1_init_officine_rates() from public, anon, authenticated;

create trigger tr1_init_officine_rates after insert or update of active on public.pharmacy_memberships
  for each row when (new.active) execute function private.tr1_init_officine_rates();

-- Preserve token checks and the separate presentation-only projection.
CREATE OR REPLACE FUNCTION private.catalogue_link_data(p_token text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare l public.pharmacy_catalogue_links; ph public.pharmacies; raw jsonb; result_products jsonb; price_preview jsonb; discovery jsonb; presentation_brands jsonb; presentation_products jsonb;
begin
 select * into l from private.catalogue_link_lookup(p_token);
 if l.id is null or l.invite_email is null then return null;end if;
 select * into ph from public.pharmacies where id=l.pharmacy_id;
 raw:=private.commercial_request_catalogue_data();
 -- Enforce suspensions and explicit price opt-outs on private links too.
 select jsonb_set(raw, '{brands}', coalesce(jsonb_agg(b order by b->>'name'), '[]'::jsonb))
   into raw
   from jsonb_array_elements(raw->'brands') b
   join public.brand_discovery_directory d on d.brand_id=(b->>'id')::uuid and d.discoverable
   where not exists (select 1 from public.pharmacy_brand_access a
     where a.pharmacy_id=l.pharmacy_id and a.brand_id=d.brand_id and not a.active)
     and not exists (select 1 from private.officine_quote_brands g
     where g.pharmacy_id=l.pharmacy_id and g.brand_id=d.brand_id and not g.enabled);

 -- Exclude hidden, discontinued and commercially blocked references.
 select jsonb_set(raw, '{products}', coalesce(jsonb_agg(p), '[]'::jsonb)) into raw
   from jsonb_array_elements(raw->'products') p
   join public.products x on x.id=(p->>'id')::uuid and x.brand_id=(p->>'brand_id')::uuid
   where x.public_listing_visible and x.price_ht>0
     and exists (select 1 from jsonb_array_elements(raw->'brands') b where b->>'id'=p->>'brand_id')
     and not exists (select 1 from public.product_discontinuations d where d.brand_id=x.brand_id and d.ean=x.ean)
     and not exists (select 1 from public.althesia_product_specs s where s.product_id=x.id and s.market_status='food_cbd_blocked');
 if l.presentation_without_korean_terms then
   -- Keep a display-only directory for all other brands: no commercial or free-text fields.
   select coalesce(jsonb_agg(jsonb_build_object('name',b->>'name','slug',b->>'slug') order by b->>'name'),'[]'::jsonb)
     into discovery from jsonb_array_elements(raw->'brands') as b
     where not private.presentation_brand_has_terms(b->>'slug');
   select coalesce(jsonb_agg(
     case when b->>'catalogue_active'='true' or b->>'slug'='vk-swiss'
       then (b - 'catalogue_note' - 'short_description')
       else jsonb_build_object('id',b->>'id','name',b->>'name','slug',b->>'slug','terms',null,'offers','[]'::jsonb)
     end order by b->>'name'),'[]'::jsonb) into presentation_brands
     from jsonb_array_elements(raw->'brands') as b
     where private.presentation_brand_has_terms(b->>'slug');
   select coalesce(jsonb_agg(jsonb_build_object(
     'brand_slug',p->>'brand_slug','name',p->>'name','ean',p->>'ean','format',p->>'format',
     'image_url',p->>'image_url',
     'id',p->>'id','retail_ttc',p->'retail_ttc','vat_rate',p->'vat_rate',
     'price_ht',private.catalogue_link_price(l.pharmacy_id,(p->>'id')::uuid,(p->>'min_qty')::int),
     'min_qty',p->'min_qty','qty_step',p->'qty_step',
     'tiers',coalesce((select jsonb_agg(jsonb_build_object('min_qty',n,'price_ht',private.catalogue_link_price(l.pharmacy_id,(p->>'id')::uuid,n)) order by n)
       from (select (p->>'min_qty')::int n
         union select q.min_qty from public.product_quantity_tiers q where q.product_id=(p->>'id')::uuid and q.verified
         union select o.paid_quantity from public.althesia_trade_offers o where o.product_id=(p->>'id')::uuid and o.price_confirmed and o.free_quantity=0
         union select r.min_qty from public.price_rules r where r.product_id=(p->>'id')::uuid and r.pharmacy_id=l.pharmacy_id) as thresholds where n>=(p->>'min_qty')::int),'[]'::jsonb)
   ) order by p->>'brand_slug',p->>'name'),'[]'::jsonb) into presentation_products
   from jsonb_array_elements(raw->'products') as p
   where private.presentation_brand_has_terms(p->>'brand_slug');
   return jsonb_build_object(
     'mode','presentation_without_korean_terms',
     'brands',presentation_brands,'products',presentation_products,'discovery_brands',discovery,
     'pharmacy',jsonb_build_object('name',ph.name,'city',ph.city),'expires_at',l.expires_at);
 end if;
 -- Keep consultation-only prices outside products so old and new clients cannot
 -- import these references into a basket. Order eligibility is still checked server-side.
 with candidates as (
   select p, false as preview from jsonb_array_elements(raw->'products') p
   union all
   select p || jsonb_build_object(
       'brand',p->>'brand_name','retail_ttc',p->'recommended_retail_ttc','vat_rate',x.vat_rate,
       'commercial_status','Sur demande','commercial_note','Tarif indicatif. Contactez TR1 pour une proposition de référencement.'
     ), true
   from jsonb_array_elements(private.public_brand_directory()->'products') p
   join public.products x on x.id=(p->>'id')::uuid and x.brand_id=(p->>'brand_id')::uuid
   where p->>'brand_slug' in ('mel-uniq','mayilor') and p->>'requestable'='true'
     and x.public_listing_visible and x.price_ht>0 and not private.commercial_request_eligible(x.id)
     and exists (select 1 from jsonb_array_elements(raw->'brands') b where b->>'id'=p->>'brand_id')
     and not exists (select 1 from public.product_discontinuations d where d.brand_id=x.brand_id and d.ean=x.ean)
     and not exists (select 1 from public.althesia_product_specs s where s.product_id=x.id and s.market_status='food_cbd_blocked')
 ), priced as materialized (
   select preview, p || jsonb_build_object(
      'price_ht',private.catalogue_link_price(l.pharmacy_id,(p->>'id')::uuid,(p->>'min_qty')::int),
      'tiers',coalesce((
        select jsonb_agg(jsonb_build_object('min_qty',n,'price_ht',private.catalogue_link_price(l.pharmacy_id,(p->>'id')::uuid,n)) order by n)
        from (select (p->>'min_qty')::int n
            union select q.min_qty from public.product_quantity_tiers q where q.product_id=(p->>'id')::uuid and q.verified
            union select o.paid_quantity from public.althesia_trade_offers o where o.product_id=(p->>'id')::uuid and o.price_confirmed and o.free_quantity=0
            union select r.min_qty from public.price_rules r where r.product_id=(p->>'id')::uuid and r.pharmacy_id=l.pharmacy_id
        ) thresholds where n>=(p->>'min_qty')::int),'[]'::jsonb)
   ) as row_data from candidates
 )
 select coalesce(jsonb_agg(row_data order by row_data->>'brand',row_data->>'name') filter (where not preview),'[]'::jsonb),
        coalesce(jsonb_agg(row_data order by row_data->>'brand',row_data->>'name') filter (where preview),'[]'::jsonb)
   into result_products, price_preview from priced where (row_data->>'price_ht')::numeric>0;
 return jsonb_build_object('brands',raw->'brands','products',result_products,'price_preview',price_preview,
   'pharmacy',jsonb_build_object('name',ph.name,'city',ph.city),'expires_at',l.expires_at);
end $function$;
