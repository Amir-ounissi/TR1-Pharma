-- Mode dédié, révocable, sans changement pour les invitations existantes.
alter table public.pharmacy_catalogue_links
  add column presentation_without_korean_terms boolean not null default false,
  add constraint catalogue_limited_presentation_readonly check (
    not presentation_without_korean_terms or
    (show_supplier_estimates is false and selection_lead_id is null and activated_at is null and activated_by is null)
  );
grant insert (presentation_without_korean_terms) on public.pharmacy_catalogue_links to authenticated;

-- Liste positive des marques hors K-beauty actuellement contrôlées dans le catalogue.
-- Les nouvelles marques sont en découverte par défaut, pas en accès tarifaire implicite.
create function private.presentation_brand_has_terms(p_slug text)
returns boolean language sql immutable set search_path='' as $$
 select coalesce(p_slug in ('bloomster','mel-uniq','mayilor','noto','vitalora','vk-swiss'),false);
$$;
revoke all on function private.presentation_brand_has_terms(text) from public,anon,authenticated;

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

create or replace function private.catalogue_invitation_email_allowed(p_token text,p_email text) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.pharmacy_catalogue_links l where p_token ~ '^[a-f0-9]{64}$' and l.token_hash=pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(p_token,'UTF8')),'hex') and l.revoked_at is null and not l.presentation_without_korean_terms and l.invite_email=lower(trim(p_email)) and ((l.activated_at is null and l.expires_at>now()) or (l.activated_at is not null and exists(select 1 from public.pharmacy_memberships m join auth.users u on u.id=m.user_id where m.pharmacy_id=l.pharmacy_id and m.active and lower(u.email)=l.invite_email and u.email_confirmed_at is not null and u.deleted_at is null))) and not exists(select 1 from auth.users u join public.profiles p on p.id=u.id where lower(u.email)=l.invite_email and p.role='owner'));
$$;

create or replace function private.submit_catalogue_link_request(p_token text,p_contact_name text,p_email text,p_phone text,p_city text,p_note text,p_items jsonb,p_honeypot text) returns uuid language plpgsql security definer set search_path='' as $$
declare l public.pharmacy_catalogue_links; ph public.pharmacies; lead uuid; actor uuid:=auth.uid(); verified_email text; existing_role text;
begin
 if actor is null then raise exception 'Connexion nécessaire';end if;
 select lower(u.email) into verified_email from auth.users u where u.id=actor and u.email_confirmed_at is not null and u.deleted_at is null;
 if verified_email is null or verified_email<>lower(trim(coalesce(p_email,''))) then raise exception 'Adresse email non vérifiée';end if;
 select * into l from public.pharmacy_catalogue_links where p_token ~ '^[a-f0-9]{64}$' and token_hash=pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(p_token,'UTF8')),'hex') and revoked_at is null for update;
 if l.id is null then raise exception 'Lien invalide';end if;
 if l.presentation_without_korean_terms then raise exception 'Lien de consultation uniquement';end if;
 select p.role into existing_role from public.profiles p where p.id=actor;
 if existing_role is not null and existing_role<>'pharmacy' then raise exception 'Compte non officinal';end if;
 if l.activated_at is null then
   if l.expires_at<=now() or l.invite_email is null or l.invite_email<>verified_email then raise exception 'Invitation non valide pour cet email';end if;
   if exists(select 1 from public.pharmacy_memberships m where m.pharmacy_id=l.pharmacy_id and m.user_id=actor and not m.active) then raise exception 'Compte suspendu';end if;
   insert into public.profiles(id,role,display_name) values(actor,'pharmacy',trim(p_contact_name)) on conflict(id) do nothing;
   insert into public.pharmacy_memberships(pharmacy_id,user_id,active) values(l.pharmacy_id,actor,true) on conflict(pharmacy_id,user_id) do nothing;
 else
   if not exists(select 1 from public.pharmacy_memberships m where m.pharmacy_id=l.pharmacy_id and m.user_id=actor and m.active) then raise exception 'Officine non autorisée';end if;
 end if;
 select * into ph from public.pharmacies where id=l.pharmacy_id;
 lead:=private.submit_public_catalogue_request(p_contact_name,ph.name,verified_email,p_phone,coalesce(nullif(trim(ph.city),''),p_city),null,ph.siret,p_note,p_items,p_honeypot);
 update public.public_catalogue_leads set matched_pharmacy_id=l.pharmacy_id,catalogue_link_id=l.id where id=lead;
 update public.public_catalogue_request_items i set unit_price_ht=private.catalogue_link_price(l.pharmacy_id,i.product_id,i.quantity),line_total_ht=round(i.quantity*private.catalogue_link_price(l.pharmacy_id,i.product_id,i.quantity),2) where i.request_id in (select r.id from public.public_catalogue_requests r where r.lead_id=lead);
 update public.public_catalogue_requests r set total_ht=(select sum(i.line_total_ht) from public.public_catalogue_request_items i where i.request_id=r.id) where r.lead_id=lead;
 if l.activated_at is null then
   update public.pharmacy_catalogue_links set activated_at=now(),activated_by=actor where id=l.id;
   insert into public.audit_events(actor_id,entity_type,entity_id,event_name,details) values(actor,'pharmacy_membership',l.pharmacy_id,'catalogue_invitation_activated',jsonb_build_object('link_id',l.id,'lead_id',lead));
 end if;
 return lead;
end $$;
revoke execute on function private.submit_catalogue_link_request(text,text,text,text,text,text,jsonb,text) from public,anon;
revoke execute on function public.submit_catalogue_link_request(text,text,text,text,text,text,jsonb,text) from public,anon;
grant execute on function private.submit_catalogue_link_request(text,text,text,text,text,text,jsonb,text) to authenticated;
grant execute on function public.submit_catalogue_link_request(text,text,text,text,text,text,jsonb,text) to authenticated;
