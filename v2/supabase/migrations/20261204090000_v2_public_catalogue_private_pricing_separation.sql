CREATE OR REPLACE FUNCTION private.strip_public_catalogue_prices(value text)
RETURNS text
LANGUAGE sql
IMMUTABLE
SET search_path TO ''
AS $function$
 SELECT NULLIF(
  btrim(regexp_replace(
   regexp_replace(
    COALESCE(value,''),
    '(?i)prix de vente conseillé(?:\s+catalogue)?\s*:\s*[0-9][0-9\s.,]*\s*(?:€|EUR)\s*TTC\.?',
    ' ',
    'g'
   ),
   '[[:space:]]{2,}',
   ' ',
   'g'
  )),
  ''
 );
$function$;

-- Public catalogue: expose only source-backed recommended retail prices (TTC).
-- Supplier purchase prices, discounts, coefficients, price sources and trade tiers
-- remain private and are never included in the anonymous catalogue projection.
CREATE OR REPLACE FUNCTION private.public_brand_directory()
RETURNS jsonb
LANGUAGE sql
STABLE
SET search_path TO ''
AS $function$
WITH product_base AS (
  SELECT p.id,p.brand_id,b.slug AS brand_slug,b.name AS brand_name,p.name,p.sku,p.ean,p.format,p.category,
    p.image_url,p.description,p.benefits,p.actives,p.inci,p.usage_advice,p.precautions,
    NOT EXISTS (SELECT 1 FROM public.product_discontinuations d WHERE d.brand_id=p.brand_id AND d.ean=p.ean)
    AND NOT EXISTS (SELECT 1 FROM public.althesia_product_specs s WHERE s.product_id=p.id AND s.market_status='food_cbd_blocked') AS requestable,
    s.source_retail_ttc::numeric AS source_retail_ttc,
    vk.price::numeric AS vk_retail_ttc
  FROM public.products p
  JOIN public.brands b ON b.id=p.brand_id
  JOIN public.brand_discovery_directory d ON d.brand_id=b.id
  LEFT JOIN public.althesia_product_specs s ON s.product_id=p.id
  LEFT JOIN (VALUES
    ('7629999810969',29.90),('7629999601949',32.90),('7629999608559',31.90),
    ('7629999637191',34.90),('7629999731837',31.90),('7629999149366',34.90)
  ) AS vk(ean,price) ON vk.ean=p.ean AND b.slug='vk-swiss'
  WHERE p.public_listing_visible=true AND COALESCE(d.discoverable,false)=true
),
product_rows AS (
  SELECT pb.*,
    CASE
      WHEN NOT pb.requestable THEN NULL
      WHEN pb.source_retail_ttc>0 THEN pb.source_retail_ttc
      WHEN pb.brand_slug='vk-swiss' AND pb.vk_retail_ttc>0 THEN pb.vk_retail_ttc
      ELSE NULL
    END AS recommended_retail_ttc
  FROM product_base pb
)
SELECT jsonb_build_object(
 'brands',COALESCE((
  SELECT jsonb_agg(jsonb_build_object(
   'id',b.id,'name',b.name,'slug',b.slug,
   'description',private.strip_public_catalogue_prices(d.short_description)
  ) ORDER BY b.name)
  FROM public.brands b
  LEFT JOIN public.brand_discovery_directory d ON d.brand_id=b.id
  WHERE b.active OR COALESCE(d.discoverable,false)
 ),'[]'::jsonb),
 'products',COALESCE((
  SELECT jsonb_agg(jsonb_build_object(
   'id',p.id,'brand_id',p.brand_id,'brand_slug',p.brand_slug,'brand_name',p.brand_name,
   'name',p.name,'sku',p.sku,'ean',p.ean,'format',p.format,'category',p.category,'image_url',p.image_url,
   'description',private.strip_public_catalogue_prices(p.description),
   'benefits',private.strip_public_catalogue_prices(p.benefits),
   'actives',private.strip_public_catalogue_prices(p.actives),
   'inci',private.strip_public_catalogue_prices(p.inci),
   'usage_advice',private.strip_public_catalogue_prices(p.usage_advice),
   'precautions',private.strip_public_catalogue_prices(p.precautions),
   'requestable',p.requestable,
   'recommended_retail_ttc',p.recommended_retail_ttc,
   'min_qty',6,'qty_step',6
  ) ORDER BY p.brand_name,p.category,p.name,p.ean)
  FROM product_rows p
 ),'[]'::jsonb)
);
$function$;

COMMENT ON FUNCTION private.public_brand_directory() IS
 'Public-safe catalogue projection: exposes only source-backed recommended retail prices TTC. No supplier purchase prices, supplier terms, coefficients, price sources or trade tiers.';

-- These helpers are implementation details, not public RPC endpoints.
-- The public wrapper runs as its owner and can still invoke them.
REVOKE EXECUTE ON FUNCTION private.public_brand_directory() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION private.strip_public_catalogue_prices(text) FROM PUBLIC, anon, authenticated;

COMMENT ON FUNCTION public.public_catalogue_data() IS
 'Intentionally public read-only catalogue RPC. SECURITY DEFINER is required to read the curated catalogue projection; the internal helpers are not directly executable by anon/authenticated and the payload is explicitly allow-listed.';

DO $$
DECLARE payload jsonb;
BEGIN
 IF has_function_privilege('anon','private.public_brand_directory()','EXECUTE')
    OR has_function_privilege('authenticated','private.public_brand_directory()','EXECUTE')
    OR has_function_privilege('anon','private.strip_public_catalogue_prices(text)','EXECUTE')
    OR has_function_privilege('authenticated','private.strip_public_catalogue_prices(text)','EXECUTE') THEN
  RAISE EXCEPTION 'A private catalogue helper is directly executable by anon/authenticated.';
 END IF;
 payload:=public.public_catalogue_data();
 IF EXISTS (
  SELECT 1 FROM jsonb_array_elements(COALESCE(payload->'products','[]'::jsonb)) AS item(value)
  WHERE item.value?'price_ht' OR item.value?'retail_ttc' OR item.value?'tiers'
    OR item.value?'source_catalog' OR item.value?'source_document' OR item.value?'source_retail_ttc'
    OR item.value?'source_vat_rate' OR item.value?'editorial_source_url' OR item.value?'vat_rate'
    OR item.value?'units_per_carton' OR item.value?'purchase_unit_ht'
    OR item.value?'price_confirmed' OR item.value?'paid_quantity' OR item.value?'free_quantity'
    OR item.value?'coefficient' OR item.value?'discount'
    OR (item.value?'recommended_retail_ttc' AND jsonb_typeof(item.value->'recommended_retail_ttc') NOT IN ('number','null'))
    OR (jsonb_typeof(item.value->'recommended_retail_ttc')='number' AND (item.value->>'recommended_retail_ttc')::numeric<=0)
    OR COALESCE(item.value->>'description','') ~* 'prix de vente conseillé'
    OR COALESCE(item.value->>'benefits','') ~* 'prix de vente conseillé'
    OR COALESCE(item.value->>'actives','') ~* 'prix de vente conseillé'
    OR COALESCE(item.value->>'inci','') ~* 'prix de vente conseillé'
    OR COALESCE(item.value->>'usage_advice','') ~* 'prix de vente conseillé'
    OR COALESCE(item.value->>'precautions','') ~* 'prix de vente conseillé'
 ) THEN
  RAISE EXCEPTION 'Public catalogue exposes a private price field or an invalid embedded PVC.';
 END IF;
END
$$;
