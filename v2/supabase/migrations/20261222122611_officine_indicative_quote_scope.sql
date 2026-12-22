-- Indicative quotes only. This never enables publication, ordering or public product access.
create table private.officine_quote_brands(
 pharmacy_id uuid not null references public.pharmacies(id) on delete cascade,
 brand_id uuid not null references public.brands(id) on delete cascade,
 primary key(pharmacy_id,brand_id)
);
alter table private.officine_quote_brands enable row level security;
revoke all on private.officine_quote_brands from public,anon,authenticated;

create function private.officine_quote_rows(p_user uuid,p_pharmacy uuid)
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
 where g.pharmacy_id=p_pharmacy and p.price_ht>0
 and exists(select 1 from public.pharmacy_memberships m join public.profiles u on u.id=m.user_id
            where m.active and m.pharmacy_id=g.pharmacy_id and m.user_id=p_user and u.role='pharmacy')
 and not exists(select 1 from public.pharmacy_brand_access a where a.pharmacy_id=g.pharmacy_id and a.brand_id=g.brand_id and not a.active)
 and not exists(select 1 from public.product_discontinuations x where x.brand_id=p.brand_id and x.ean=p.ean)
 and not exists(select 1 from public.althesia_product_specs x where x.product_id=p.id and x.market_status='food_cbd_blocked')
)
select coalesce(jsonb_agg(to_jsonb(e) order by e.id),'[]'::jsonb) from eligible e where price_ht>0
$$;
revoke all on function private.officine_quote_rows(uuid,uuid) from public,anon,authenticated;
create function private.officine_quote_rates(p_pharmacy uuid) returns jsonb
language sql stable security definer set search_path='' as $$
 select private.officine_quote_rows((select auth.uid()),p_pharmacy)
$$;
revoke all on function private.officine_quote_rates(uuid) from public,anon,authenticated;
grant execute on function private.officine_quote_rates(uuid) to authenticated;
create function public.officine_quote_rates(p_pharmacy uuid) returns jsonb
language sql stable security invoker set search_path='' as $$
 select private.officine_quote_rates(p_pharmacy)
$$;
revoke all on function public.officine_quote_rates(uuid) from public,anon,authenticated;
grant execute on function public.officine_quote_rates(uuid) to authenticated;

create unique index officine_quote_dedup on public.pharmacy_support_requests(pharmacy_id,created_by,subject)
 where subject like 'Devis catalogue · %';
