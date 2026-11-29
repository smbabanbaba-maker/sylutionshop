-- SYBANO Global B2B Marketplace — foundational production schema
-- Apply ONLY to a new, dedicated SYBANO Supabase project, never to Bebe26.
-- This script is intentionally unapplied until project creation is authorized.
-- Auth: Supabase auth.users; all user-facing public tables are RLS-protected.
create extension if not exists pgcrypto;

create table if not exists public.sybano_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  country text not null default '',
  account_type text not null default 'buyer' check (account_type in ('buyer','seller')),
  avatar_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.sybano_companies (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (length(trim(name)) between 2 and 160),
  country text not null,
  description text,
  registration_number text,
  verification_status text not null default 'unverified'
    check (verification_status in ('unverified','pending','verified','rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists sybano_companies_owner_idx on public.sybano_companies(owner_id);

create table if not exists public.sybano_products (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.sybano_companies(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null check(length(trim(title)) between 3 and 200),
  description text not null default '',
  category text not null,
  country_of_origin text,
  currency text not null default 'USD' check(currency ~ '^[A-Z]{3}$'),
  unit text not null default 'piece',
  min_order_quantity numeric(18,3) not null default 1 check(min_order_quantity > 0),
  unit_price numeric(18,4) check(unit_price >= 0),
  image_paths text[] not null default '{}',
  status text not null default 'draft' check(status in ('draft','submitted','published','rejected','archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists sybano_products_company_idx on public.sybano_products(company_id);
create index if not exists sybano_products_owner_idx on public.sybano_products(owner_id);
create index if not exists sybano_products_published_idx on public.sybano_products(created_at desc) where status='published';

create table if not exists public.sybano_rfqs (
  id uuid primary key default gen_random_uuid(),
  buyer_id uuid not null references auth.users(id) on delete cascade,
  product_id uuid references public.sybano_products(id) on delete set null,
  title text not null check(length(trim(title)) between 3 and 200),
  quantity numeric(18,3) not null check(quantity > 0),
  unit text not null default 'piece',
  destination_country text not null,
  message text not null default '',
  status text not null default 'open' check(status in ('open','closed','cancelled')),
  created_at timestamptz not null default now()
);
create index if not exists sybano_rfqs_buyer_idx on public.sybano_rfqs(buyer_id);

create table if not exists public.sybano_conversations (
  id uuid primary key default gen_random_uuid(),
  buyer_id uuid not null references auth.users(id) on delete cascade,
  seller_id uuid not null references auth.users(id) on delete cascade,
  product_id uuid references public.sybano_products(id) on delete set null,
  created_at timestamptz not null default now(),
  constraint sybano_distinct_participants check (buyer_id <> seller_id)
);
create index if not exists sybano_conversations_buyer_idx on public.sybano_conversations(buyer_id);
create index if not exists sybano_conversations_seller_idx on public.sybano_conversations(seller_id);

create table if not exists public.sybano_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.sybano_conversations(id) on delete cascade,
  sender_id uuid not null references auth.users(id) on delete cascade,
  body text not null check(length(trim(body)) between 1 and 10000),
  created_at timestamptz not null default now()
);
create index if not exists sybano_messages_thread_idx on public.sybano_messages(conversation_id,created_at);

create table if not exists public.sybano_quotations (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.sybano_conversations(id) on delete cascade,
  seller_id uuid not null references auth.users(id),
  buyer_id uuid not null references auth.users(id),
  description text not null,
  currency text not null check(currency ~ '^[A-Z]{3}$'),
  total numeric(18,2) not null check(total >= 0),
  status text not null default 'draft' check(status in ('draft','sent','accepted','declined','expired')),
  created_at timestamptz not null default now()
);
create index if not exists sybano_quotations_buyer_idx on public.sybano_quotations(buyer_id);
create index if not exists sybano_quotations_seller_idx on public.sybano_quotations(seller_id);

create table if not exists public.sybano_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references auth.users(id) on delete cascade,
  category text not null,
  details text not null,
  status text not null default 'submitted'
    check(status in ('submitted','under_review','resolved','closed')),
  created_at timestamptz not null default now()
);
create index if not exists sybano_reports_reporter_idx on public.sybano_reports(reporter_id);

alter table public.sybano_profiles enable row level security;
alter table public.sybano_companies enable row level security;
alter table public.sybano_products enable row level security;
alter table public.sybano_rfqs enable row level security;
alter table public.sybano_conversations enable row level security;
alter table public.sybano_messages enable row level security;
alter table public.sybano_quotations enable row level security;
alter table public.sybano_reports enable row level security;

-- Explicit API grants; RLS is independent of and complementary to grants.
grant select on public.sybano_profiles,public.sybano_companies,public.sybano_products to anon,authenticated;
grant select,insert on public.sybano_rfqs,public.sybano_conversations,public.sybano_messages,public.sybano_quotations,public.sybano_reports to authenticated;
grant insert on public.sybano_profiles,public.sybano_companies,public.sybano_products to authenticated;
grant update (display_name,country,account_type,avatar_path,updated_at) on public.sybano_profiles to authenticated;
grant update (name,country,description,registration_number,updated_at) on public.sybano_companies to authenticated;
grant update (title,description,category,country_of_origin,currency,unit,min_order_quantity,unit_price,image_paths,updated_at) on public.sybano_products to authenticated;
grant delete on public.sybano_products to authenticated;

create policy "sybano_profile_public_read" on public.sybano_profiles for select to anon,authenticated using (true);
create policy "sybano_profile_self_create" on public.sybano_profiles for insert to authenticated
  with check ((select auth.uid()) = id);
create policy "sybano_profile_self_edit" on public.sybano_profiles for update to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

create policy "sybano_companies_public_verified_or_owner" on public.sybano_companies for select to anon,authenticated
  using (verification_status='verified' or owner_id=(select auth.uid()));
create policy "sybano_company_owner_create" on public.sybano_companies for insert to authenticated
  with check(owner_id=(select auth.uid()) and verification_status='unverified');
create policy "sybano_company_owner_edit" on public.sybano_companies for update to authenticated
  using(owner_id=(select auth.uid())) with check(owner_id=(select auth.uid()));
-- Only trusted administrative server operations may change verification_status;
-- the authenticated role has no UPDATE privilege on that column.

create policy "sybano_public_products_and_owner_drafts" on public.sybano_products for select to anon,authenticated
  using (status='published' or owner_id=(select auth.uid()));
create policy "sybano_product_owner_create" on public.sybano_products for insert to authenticated
  with check (owner_id=(select auth.uid()) and status='draft'
    and exists(select 1 from public.sybano_companies c where c.id=company_id and c.owner_id=(select auth.uid())));
create policy "sybano_product_owner_edit" on public.sybano_products for update to authenticated
  using(owner_id=(select auth.uid())) with check(owner_id=(select auth.uid())
    and exists(select 1 from public.sybano_companies c where c.id=company_id and c.owner_id=(select auth.uid())));
create policy "sybano_product_owner_delete" on public.sybano_products for delete to authenticated
  using(owner_id=(select auth.uid()));
-- Product status is staff-controlled, not editable by browser clients.

create policy "sybano_rfq_buyer_read" on public.sybano_rfqs for select to authenticated
  using (buyer_id=(select auth.uid()));
create policy "sybano_rfq_buyer_create" on public.sybano_rfqs for insert to authenticated
  with check (buyer_id=(select auth.uid()) and status='open');

create policy "sybano_conversation_participants_read" on public.sybano_conversations for select to authenticated
  using (buyer_id=(select auth.uid()) or seller_id=(select auth.uid()));
create policy "sybano_conversation_buyer_create" on public.sybano_conversations for insert to authenticated
  with check (buyer_id=(select auth.uid()) and exists(
    select 1 from public.sybano_companies c where c.owner_id=seller_id));

create policy "sybano_message_participants_read" on public.sybano_messages for select to authenticated
  using(exists(select 1 from public.sybano_conversations c where c.id=conversation_id
    and ((select auth.uid())=c.buyer_id or (select auth.uid())=c.seller_id)));
create policy "sybano_message_sender_create" on public.sybano_messages for insert to authenticated
  with check (sender_id=(select auth.uid()) and exists(
    select 1 from public.sybano_conversations c where c.id=conversation_id
    and ((select auth.uid())=c.buyer_id or (select auth.uid())=c.seller_id)));

create policy "sybano_quotation_participants_read" on public.sybano_quotations for select to authenticated
  using(buyer_id=(select auth.uid()) or seller_id=(select auth.uid()));
create policy "sybano_quotation_seller_draft" on public.sybano_quotations for insert to authenticated
  with check(seller_id=(select auth.uid()) and status='draft'
    and exists(select 1 from public.sybano_conversations c
      where c.id=conversation_id and c.seller_id=seller_id and c.buyer_id=buyer_id));

create policy "sybano_report_owner_read" on public.sybano_reports for select to authenticated
  using(reporter_id=(select auth.uid()));
create policy "sybano_report_owner_submit" on public.sybano_reports for insert to authenticated
  with check(reporter_id=(select auth.uid()) and status='submitted');

-- Profiles are created by authenticated application flow, not by a privileged
-- trigger. Never derive authorization from mutable user_metadata.
