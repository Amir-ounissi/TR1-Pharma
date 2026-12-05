-- Allow the existing owner-RLS invitation insert to attach its verified source.
grant insert (selection_lead_id) on public.pharmacy_catalogue_links to authenticated;
