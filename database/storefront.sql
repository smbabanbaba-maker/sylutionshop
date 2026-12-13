-- Apply only to the Supabase project used by index.html after schema review.
begin;
create table public.sybano_storefronts (
 company_id uuid primary key references public.sybano_companies(id) on delete cascade,
 slug text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{2,62}$'),
 display_name text not null check (char_length(display_name) between 1 and 160),
 about text not null default '' check (char_length(about)<=1200),
 country text not null default '' check (char_length(country)<=100),
 theme_color text not null default '#EA0934' check (theme_color ~ '^#[0-9A-Fa-f]{6}$'),
 logo_path text, cover_path text, wallpaper_path text,
 gallery jsonb not null default '{"general":[],"office":[],"factory":[],"products":[]}'::jsonb check (jsonb_typeof(gallery)='object' and octet_length(gallery::text)<20000),
 published boolean not null default false
);
alter table public.sybano_storefronts enable row level security;
revoke all on public.sybano_storefronts from anon, authenticated;
grant select on public.sybano_storefronts to anon, authenticated;
grant insert, update, delete on public.sybano_storefronts to authenticated;
create policy storefront_public on public.sybano_storefronts for select to anon,authenticated using (published);
create policy storefront_owner_read on public.sybano_storefronts for select to authenticated using (exists (select 1 from public.sybano_companies c where c.id=company_id and c.owner_id=(select auth.uid())));
create policy storefront_owner_insert on public.sybano_storefronts for insert to authenticated with check (exists (select 1 from public.sybano_companies c where c.id=company_id and c.owner_id=(select auth.uid())));
create policy storefront_owner_update on public.sybano_storefronts for update to authenticated using (exists (select 1 from public.sybano_companies c where c.id=company_id and c.owner_id=(select auth.uid()))) with check (exists (select 1 from public.sybano_companies c where c.id=company_id and c.owner_id=(select auth.uid())));
create policy storefront_owner_delete on public.sybano_storefronts for delete to authenticated using (exists (select 1 from public.sybano_companies c where c.id=company_id and c.owner_id=(select auth.uid())));
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('sybano-storefront-media','sybano-storefront-media',true,5242880,array['image/jpeg','image/png','image/webp']);
create policy storefront_media_insert on storage.objects for insert to authenticated with check (bucket_id='sybano-storefront-media' and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy storefront_media_owner_read on storage.objects for select to authenticated using (bucket_id='sybano-storefront-media' and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy storefront_media_delete on storage.objects for delete to authenticated using (bucket_id='sybano-storefront-media' and (storage.foldername(name))[1]=(select auth.uid())::text);
commit;
-- Images are public by design. Never upload identity or verification documents here.
