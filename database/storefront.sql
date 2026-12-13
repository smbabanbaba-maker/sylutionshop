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
create policy storefront_owner_read on public.sybano_storefronts for select to authenticated using (exists (select 1 from public.sybano_companies c where c.id=sybano_storefronts.company_id and c.owner_id=(select auth.uid())));
create policy storefront_owner_insert on public.sybano_storefronts for insert to authenticated with check (exists (select 1 from public.sybano_companies c where c.id=sybano_storefronts.company_id and c.owner_id=(select auth.uid())));
create policy storefront_owner_update on public.sybano_storefronts for update to authenticated using (exists (select 1 from public.sybano_companies c where c.id=sybano_storefronts.company_id and c.owner_id=(select auth.uid()))) with check (exists (select 1 from public.sybano_companies c where c.id=sybano_storefronts.company_id and c.owner_id=(select auth.uid())));
create policy storefront_owner_delete on public.sybano_storefronts for delete to authenticated using (exists (select 1 from public.sybano_companies c where c.id=sybano_storefronts.company_id and c.owner_id=(select auth.uid())));
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('sybano-storefront-media','sybano-storefront-media',true,5242880,array['image/jpeg','image/png','image/webp']);
create policy storefront_media_insert on storage.objects for insert to authenticated with check (bucket_id='sybano-storefront-media' and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy storefront_media_owner_read on storage.objects for select to authenticated using (bucket_id='sybano-storefront-media' and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy storefront_media_delete on storage.objects for delete to authenticated using (bucket_id='sybano-storefront-media' and (storage.foldername(name))[1]=(select auth.uid())::text);

-- Store interactions. A review is an account review, not proof of a purchase.
create table public.sybano_store_favorites (
 user_id uuid not null references auth.users(id) on delete cascade,
 company_id uuid not null references public.sybano_storefronts(company_id) on delete cascade,
 primary key(user_id,company_id)
);
create table public.sybano_store_reviews (
 company_id uuid not null references public.sybano_storefronts(company_id) on delete cascade,
 reviewer_id uuid not null references auth.users(id) on delete cascade,
 rating integer not null check (rating between 1 and 5),
 body text not null check (char_length(body) between 1 and 1000),
 created_at timestamptz not null default now(),
 primary key(company_id,reviewer_id)
);
create table public.sybano_store_threads (
 id uuid primary key default gen_random_uuid(),
 company_id uuid not null references public.sybano_storefronts(company_id) on delete cascade,
 buyer_id uuid not null references auth.users(id) on delete cascade,
 subject text not null check (char_length(subject) between 1 and 160),
 created_at timestamptz not null default now()
);
create table public.sybano_store_messages (
 id uuid primary key default gen_random_uuid(),
 thread_id uuid not null references public.sybano_store_threads(id) on delete cascade,
 sender_id uuid not null references auth.users(id) on delete cascade,
 body text not null check (char_length(body) between 1 and 3000),
 created_at timestamptz not null default now()
);
create index sybano_store_threads_company on public.sybano_store_threads(company_id);
create index sybano_store_threads_buyer on public.sybano_store_threads(buyer_id);
create index sybano_store_messages_thread on public.sybano_store_messages(thread_id,created_at);
alter table public.sybano_store_favorites enable row level security;
alter table public.sybano_store_reviews enable row level security;
alter table public.sybano_store_threads enable row level security;
alter table public.sybano_store_messages enable row level security;
revoke all on public.sybano_store_favorites,public.sybano_store_reviews,public.sybano_store_threads,public.sybano_store_messages from anon,authenticated;
grant select,insert,delete on public.sybano_store_favorites to authenticated;
grant select on public.sybano_store_reviews to anon,authenticated;
grant insert,delete on public.sybano_store_reviews to authenticated;
grant select,insert on public.sybano_store_threads,public.sybano_store_messages to authenticated;
create policy favorite_read on public.sybano_store_favorites for select to authenticated using (user_id=(select auth.uid()));
create policy favorite_add on public.sybano_store_favorites for insert to authenticated with check (user_id=(select auth.uid()) and exists(select 1 from public.sybano_storefronts s where s.company_id=sybano_store_favorites.company_id and s.published));
create policy favorite_remove on public.sybano_store_favorites for delete to authenticated using (user_id=(select auth.uid()));
create policy review_read on public.sybano_store_reviews for select to anon,authenticated using (exists(select 1 from public.sybano_storefronts s where s.company_id=sybano_store_reviews.company_id and s.published));
create policy review_add on public.sybano_store_reviews for insert to authenticated with check (reviewer_id=(select auth.uid()) and exists(select 1 from public.sybano_storefronts s where s.company_id=sybano_store_reviews.company_id and s.published) and not exists(select 1 from public.sybano_companies c where c.id=sybano_store_reviews.company_id and c.owner_id=(select auth.uid())));
create policy review_remove on public.sybano_store_reviews for delete to authenticated using (reviewer_id=(select auth.uid()));
create policy thread_read on public.sybano_store_threads for select to authenticated using (buyer_id=(select auth.uid()) or exists(select 1 from public.sybano_companies c where c.id=sybano_store_threads.company_id and c.owner_id=(select auth.uid())));
create policy thread_add on public.sybano_store_threads for insert to authenticated with check (buyer_id=(select auth.uid()) and exists(select 1 from public.sybano_storefronts s where s.company_id=sybano_store_threads.company_id and s.published) and not exists(select 1 from public.sybano_companies c where c.id=sybano_store_threads.company_id and c.owner_id=(select auth.uid())));
create policy message_read on public.sybano_store_messages for select to authenticated using (exists(select 1 from public.sybano_store_threads t where t.id=sybano_store_messages.thread_id));
create policy message_add on public.sybano_store_messages for insert to authenticated with check (sender_id=(select auth.uid()) and exists(select 1 from public.sybano_store_threads t where t.id=sybano_store_messages.thread_id));

commit;
-- Images are public by design. Never upload identity or verification documents here.
