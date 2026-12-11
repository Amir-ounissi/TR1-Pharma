-- Expose only the recommended retail and tax for products already allowed by the private-link whitelist.
-- Keep token lookup, expiry, grants, the brand allow-list and the submission guard unchanged.
CREATE OR REPLACE FUNCTION private.catalogue_link_data(p_token text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare l public.pharmacy_catalogue_links; ph public.pharmacies; raw jsonb; result_products jsonb; discovery jsonb; presentation_brands jsonb; presentation_products jsonb;
begin
 select * into l from private.catalogue_link_lookup(p_token);
 if l.id is null then return null;end if;
 select * into ph from public.pharmacies where id=l.pharmacy_id;
 raw:=private.commercial_request_catalogue_data();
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
 select coalesce(jsonb_agg(p || jsonb_build_object('price_ht',private.catalogue_link_price(l.pharmacy_id,(p->>'id')::uuid,(p->>'min_qty')::int),
 'tiers',coalesce((select jsonb_agg(jsonb_build_object('min_qty',n,'price_ht',private.catalogue_link_price(l.pharmacy_id,(p->>'id')::uuid,n)) order by n)
 from (select (p->>'min_qty')::int n union select q.min_qty from public.product_quantity_tiers q where q.product_id=(p->>'id')::uuid and q.verified union select o.paid_quantity from public.althesia_trade_offers o where o.product_id=(p->>'id')::uuid and o.price_confirmed and o.free_quantity=0 union select r.min_qty from public.price_rules r where r.product_id=(p->>'id')::uuid and r.pharmacy_id=l.pharmacy_id) thresholds where n>=(p->>'min_qty')::int),'[]'::jsonb)) order by p->>'brand',p->>'name'),'[]'::jsonb) into result_products from jsonb_array_elements(raw->'products') p;
 return jsonb_build_object('brands',raw->'brands','products',result_products,'pharmacy',jsonb_build_object('name',ph.name,'city',ph.city),'expires_at',l.expires_at);
end $function$
;
