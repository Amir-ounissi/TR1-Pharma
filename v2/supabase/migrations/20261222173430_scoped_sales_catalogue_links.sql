-- A representative can prepare a proposal, never act as a pharmacy.
create table private.sales_catalogue_links (
  token_hash text primary key check (token_hash ~ '^[0-9a-f]{64}$'),
  display_name text not null check (length(btrim(display_name)) between 1 and 100),
  brand_slugs text[] not null check (cardinality(brand_slugs)>0),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  revoked_at timestamptz
);
alter table private.sales_catalogue_links enable row level security;
revoke all on private.sales_catalogue_links from public, anon, authenticated;

-- A valid bearer link is required even if the viewer has a pharmacy session.
-- No pharmacy identifier is accepted. Null selects the common indicative rate.
create function private.sales_catalogue_data(p_token text) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare grant_row private.sales_catalogue_links; rates jsonb;
begin
  if p_token is null or p_token !~ '^[0-9a-f]{64}$' then return null; end if;
  select * into grant_row from private.sales_catalogue_links
  where token_hash=encode(sha256(convert_to(p_token,'UTF8')),'hex')
    and revoked_at is null and expires_at>now();
  if not found then return null; end if;
  select coalesce(jsonb_agg(jsonb_build_object(
    'id',p.id,'brand_slug',b.slug,'vat_rate',p.vat_rate,'min_qty',p.min_qty,'qty_step',p.qty_step,
    'price_ht',private.catalogue_link_price(null,p.id,p.min_qty),
    'tiers',coalesce((select jsonb_agg(jsonb_build_object(
        'min_qty',q.min_qty,'price_ht',private.catalogue_link_price(null,p.id,q.min_qty)) order by q.min_qty)
      from public.product_quantity_tiers q
      where q.product_id=p.id and q.verified and q.min_qty>p.min_qty),'[]'::jsonb)
  ) order by b.slug,p.id),'[]'::jsonb) into rates
  from public.products p join public.brands b on b.id=p.brand_id
  join public.brand_discovery_directory d on d.brand_id=b.id and d.discoverable
  where b.slug=any(grant_row.brand_slugs) and p.public_listing_visible and p.price_ht>0
    and not exists(select 1 from public.product_discontinuations x where x.brand_id=b.id and x.ean=p.ean)
    and not exists(select 1 from public.althesia_product_specs x where x.product_id=p.id and x.market_status='food_cbd_blocked');
  return jsonb_build_object('name',grant_row.display_name,'expires_at',grant_row.expires_at,
    'slugs',grant_row.brand_slugs,'rates',rates);
end $$;
create function public.sales_catalogue_data(p_token text) returns jsonb
language sql stable security invoker set search_path='' as $$
  select private.sales_catalogue_data(p_token)
$$;
revoke all on function private.sales_catalogue_data(text),public.sales_catalogue_data(text) from public,anon,authenticated;
grant execute on function private.sales_catalogue_data(text),public.sales_catalogue_data(text) to anon,authenticated;
