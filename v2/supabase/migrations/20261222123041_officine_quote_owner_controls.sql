-- Owner-only controls for the existing indicative price assignments. No ordering rights.
alter table private.officine_quote_brands add column enabled boolean not null default true;
alter table private.officine_quote_brands enable row level security;
create function private.officine_quote_admin() returns jsonb
language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(jsonb_build_object('pharmacy_id',q.pharmacy_id,'brand_id',q.brand_id,'enabled',q.enabled)),'[]'::jsonb)
 from private.officine_quote_brands q where public.tr1_is_owner()
$$;
create function private.set_officine_quote_enabled(p_pharmacy uuid,p_brand uuid,p_enabled boolean) returns boolean
language plpgsql security definer set search_path='' as $$
begin
 if not public.tr1_is_owner() then raise exception 'Accès propriétaire requis'; end if;
 update private.officine_quote_brands set enabled=p_enabled where pharmacy_id=p_pharmacy and brand_id=p_brand;
 return found;
end
$$;
create function public.officine_quote_admin() returns jsonb language sql stable security invoker set search_path='' as $$
 select private.officine_quote_admin()
$$;
create function public.set_officine_quote_enabled(p_pharmacy uuid,p_brand uuid,p_enabled boolean) returns boolean language sql security invoker set search_path='' as $$
 select private.set_officine_quote_enabled(p_pharmacy,p_brand,p_enabled)
$$;
revoke all on function private.officine_quote_admin(), private.set_officine_quote_enabled(uuid,uuid,boolean), public.officine_quote_admin(), public.set_officine_quote_enabled(uuid,uuid,boolean) from public,anon,authenticated;
grant execute on function private.officine_quote_admin(), private.set_officine_quote_enabled(uuid,uuid,boolean), public.officine_quote_admin(), public.set_officine_quote_enabled(uuid,uuid,boolean) to authenticated;
create or replace function private.officine_quote_rows(p_user uuid,p_pharmacy uuid)
returns jsonb language sql stable security invoker set search_path='' as $$
with eligible as (
 select p.id,p.brand_id,p.min_qty,p.qty_step,p.vat_rate,
  private.catalogue_link_price(g.pharmacy_id,p.id,p.min_qty) price_ht,
  (select coalesce(jsonb_agg(jsonb_build_object('min_qty',n,'price_ht',private.catalogue_link_price(g.pharmacy_id,p.id,n)) order by n),'[]'::jsonb)
   from (select q.min_qty n from public.product_quantity_tiers q where q.product_id=p.id and q.verified
         union select o.paid_quantity from public.althesia_trade_offers o where o.product_id=p.id and o.price_confirmed and o.free_quantity=0
         union select r.min_qty from public.price_rules r where r.product_id=p.id and r.pharmacy_id=g.pharmacy_id) t
   where n>p.min_qty) tiers,
  case when tt.verified then jsonb_build_object('minimum_order_units',tt.minimum_order_units,'minimum_order_ht',tt.minimum_order_ht,
   'shipping_fee_ht',tt.shipping_fee_ht,'free_shipping_from_ht',tt.free_shipping_from_ht) end terms
 from private.officine_quote_brands g
 join public.products p on p.brand_id=g.brand_id and p.public_listing_visible
 join public.brand_discovery_directory d on d.brand_id=g.brand_id and d.discoverable
 left join public.brand_trade_terms tt on tt.brand_id=g.brand_id
 where g.enabled and g.pharmacy_id=p_pharmacy and p.price_ht>0
 and exists(select 1 from public.pharmacy_memberships m join public.profiles u on u.id=m.user_id
            where m.active and m.pharmacy_id=g.pharmacy_id and m.user_id=p_user and u.role='pharmacy')
 and not exists(select 1 from public.pharmacy_brand_access a where a.pharmacy_id=g.pharmacy_id and a.brand_id=g.brand_id and not a.active)
 and not exists(select 1 from public.product_discontinuations x where x.brand_id=p.brand_id and x.ean=p.ean)
 and not exists(select 1 from public.althesia_product_specs x where x.product_id=p.id and x.market_status='food_cbd_blocked')
)
select coalesce(jsonb_agg(to_jsonb(e) order by e.id),'[]'::jsonb) from eligible e where price_ht>0
$$;
revoke all on function private.officine_quote_rows(uuid,uuid) from public,anon,authenticated;
