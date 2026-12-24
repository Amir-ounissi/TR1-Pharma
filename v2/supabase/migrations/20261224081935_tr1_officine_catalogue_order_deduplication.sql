CREATE UNIQUE INDEX tr1_officine_order_dedup ON public.pharmacy_support_requests (pharmacy_id, created_by, subject) WHERE subject LIKE 'Commande catalogue · %';
CREATE UNIQUE INDEX tr1_public_order_dedup ON public.public_catalogue_leads (lower(email), left(note,51)) WHERE note LIKE '[TR1 commande %';
