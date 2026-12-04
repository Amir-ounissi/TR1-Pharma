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

-- Public catalogue: remove supplier pricing and trade data from the anonymous RPC.
-- Pharmacy-specific prices and commercial conditions remain in catalogue_link_data.
CREATE OR REPLACE FUNCTION private.public_brand_directory()
RETURNS jsonb
LANGUAGE sql
STABLE
SET search_path TO ''
AS $function$
WITH product_rows AS (
  SELECT p.id,p.brand_id,b.slug AS brand_slug,b.name AS brand_name,p.name,p.sku,p.ean,p.format,p.category,
    p.image_url,p.description,p.benefits,p.actives,p.inci,p.usage_advice,p.precautions,
    NOT EXISTS (SELECT 1 FROM public.product_discontinuations d WHERE d.brand_id=p.brand_id AND d.ean=p.ean)
    AND NOT EXISTS (SELECT 1 FROM public.althesia_product_specs s WHERE s.product_id=p.id AND s.market_status='food_cbd_blocked') AS requestable
  FROM public.products p
  JOIN public.brands b ON b.id=p.brand_id
  JOIN public.brand_discovery_directory d ON d.brand_id=b.id
  WHERE p.public_listing_visible=true AND COALESCE(d.discoverable,false)=true
),
pvc_rows AS (
  SELECT p.brand_id,p.id,s.source_retail_ttc::numeric AS value
  FROM product_rows p
  JOIN public.brands b ON b.id=p.brand_id
  LEFT JOIN public.althesia_product_specs s ON s.product_id=p.id
  WHERE p.requestable AND b.slug IN ('vitalora','bloomster','noto')
    AND (b.slug<>'noto' OR p.ean IN ('3770019227558','3770019227541','3770019227572','3770019227565'))
  UNION ALL
  SELECT p.brand_id,p.id,v.price::numeric AS value
  FROM product_rows p
  JOIN public.brands b ON b.id=p.brand_id
  JOIN (VALUES
    ('7629999810969',29.90),('7629999601949',32.90),('7629999608559',31.90),
    ('7629999637191',34.90),('7629999731837',31.90),('7629999149366',34.90)
  ) AS v(ean,price) ON v.ean=p.ean
  WHERE p.requestable AND b.slug='vk-swiss'
),
pvc_summary AS (
  SELECT brand_id,ROUND(AVG(value) FILTER (WHERE value>0),2) AS average,
    COUNT(value) FILTER (WHERE value>0)::integer AS priced_count,COUNT(*)::integer AS total_count
  FROM pvc_rows GROUP BY brand_id
)
SELECT jsonb_build_object(
 'brands',COALESCE((
  SELECT jsonb_agg(jsonb_build_object(
   'id',b.id,'name',b.name,'slug',b.slug,'description',private.strip_public_catalogue_prices(d.short_description),
   'pvc_summary',CASE WHEN ps.priced_count>0 THEN jsonb_build_object('average',ps.average,'count',ps.priced_count,'total',ps.total_count) ELSE NULL END
  ) ORDER BY b.name)
  FROM public.brands b
  LEFT JOIN public.brand_discovery_directory d ON d.brand_id=b.id
  LEFT JOIN pvc_summary ps ON ps.brand_id=b.id
  WHERE b.active OR COALESCE(d.discoverable,false)
 ),'[]'::jsonb),
 'products',COALESCE((
  SELECT jsonb_agg(jsonb_build_object(
   'id',p.id,'brand_id',p.brand_id,'brand_slug',p.brand_slug,'brand_name',p.brand_name,
   'name',p.name,'sku',p.sku,'ean',p.ean,'format',p.format,'category',p.category,'image_url',p.image_url,
   'description',private.strip_public_catalogue_prices(p.description),'benefits',private.strip_public_catalogue_prices(p.benefits),'actives',private.strip_public_catalogue_prices(p.actives),'inci',private.strip_public_catalogue_prices(p.inci),
   'usage_advice',private.strip_public_catalogue_prices(p.usage_advice),'precautions',private.strip_public_catalogue_prices(p.precautions),'requestable',p.requestable,
   'min_qty',6,'qty_step',6
  ) ORDER BY p.brand_name,p.category,p.name,p.ean)
  FROM product_rows p
 ),'[]'::jsonb)
);
$function$;

COMMENT ON FUNCTION private.public_brand_directory() IS
 'Public-safe catalogue projection: no supplier purchase prices, individual retail prices, pricing sources, trade tiers or supplier conditions. Only aggregate supplement PVC summaries are retained.';

DO $$
DECLARE payload jsonb;
BEGIN
 payload:=public.public_catalogue_data();
 IF EXISTS (
  SELECT 1 FROM jsonb_array_elements(COALESCE(payload->'products','[]'::jsonb)) AS item(value)
  WHERE item.value?'price_ht' OR item.value?'retail_ttc' OR item.value?'tiers'
    OR item.value?'source_catalog' OR item.value?'source_document'
    OR item.value?'editorial_source_url' OR item.value?'vat_rate'
    OR COALESCE(item.value->>'description','') ~* 'prix de vente conseillé'
    OR COALESCE(item.value->>'benefits','') ~* 'prix de vente conseillé'
    OR COALESCE(item.value->>'actives','') ~* 'prix de vente conseillé'
    OR COALESCE(item.value->>'inci','') ~* 'prix de vente conseillé'
    OR COALESCE(item.value->>'usage_advice','') ~* 'prix de vente conseillé'
    OR COALESCE(item.value->>'precautions','') ~* 'prix de vente conseillé'
 ) THEN
  RAISE EXCEPTION 'Public catalogue still exposes private commercial fields.';
 END IF;
END
$$;
