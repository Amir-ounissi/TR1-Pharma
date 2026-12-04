create or replace function private.commercial_request_eligible(p_product uuid)
returns boolean language sql stable set search_path to '' as $function$
  select exists (
    select 1
    from public.products p
    join public.brands b on b.id=p.brand_id
    where p.id=p_product
      and (b.slug not in ('mel-uniq','mayilor') or (b.active and p.published and p.price_verified and not p.requires_review))
  );
$function$;
update public.brand_discovery_directory d
set discoverable=true,
  short_description=case b.slug
    when 'mel-uniq' then 'Soins du visage pour les peaux riches en mélanine : nettoyage, éclat et irrégularités du teint. Présentation de gamme ; disponibilité professionnelle à confirmer auprès de TR1.'
    else 'Soins capillaires solides en sticks rechargeables pour les cheveux texturés. Présentation de gamme ; disponibilité professionnelle à confirmer auprès de TR1.' end,
  catalogue_note='Présentation de gamme uniquement. Commande professionnelle non ouverte.',
  updated_at=now()
from public.brands b where d.brand_id=b.id and b.slug in ('mel-uniq','mayilor') and not b.active;
update public.products p
set public_listing_visible=true
from public.brands b
where b.id=p.brand_id and not b.active and not p.published and p.image_url like 'https://%'
  and (b.slug,p.sku) in (
    ('mel-uniq','MEL-SERUM-BI-ECLAT-30ML'),('mel-uniq','MEL-NETTOYANT-DEMAQ-125ML'),
    ('mel-uniq','MEL-POUDRE-HYPERPIG-VISAGE-8G'),('mel-uniq','MEL-CREME-SORBET-VITALITE-VISAGE-50ML'),
    ('mayilor','MAY-STI-SHAMP001'),('mayilor','MAY-STI-CREM001'),('mayilor','MAY-STI-MASQ001'),('mayilor','EAN-3770038810069')
  );
