create schema syb_ops;
revoke all on schema syb_ops from public,anon;
grant usage on schema syb_ops to authenticated;
create function syb_ops.company_self() returns setof public.sybano_companies language sql stable security definer set search_path='' as $$select c.* from public.sybano_companies c where c.owner_id=auth.uid() limit 1$$;
create function public.syb_company_self() returns setof public.sybano_companies language sql stable security invoker set search_path='' as $$select * from syb_ops.company_self()$$;
revoke all on function public.syb_company_self(),syb_ops.company_self() from public,anon;
grant execute on function public.syb_company_self(),syb_ops.company_self() to authenticated;
create table public.syb_recent(user_id uuid default auth.uid() references auth.users on delete cascade, product_id uuid references public.sybano_products on delete cascade,visited timestamptz not null default now(),primary key(user_id,product_id));
alter table public.syb_recent enable row level security;
revoke all on public.syb_recent from authenticated,anon,public;
grant select,insert,update,delete on public.syb_recent to authenticated;
create policy own_history on public.syb_recent for all to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()) and exists(select 1 from public.sybano_products p where p.id=product_id and p.status='published'));
create index syb_recent_time on public.syb_recent(user_id,visited desc);
create index syb_recent_product on public.syb_recent(product_id);
create index syb_events_parent on public.syb_events(parent);
create index syb_events_product on public.syb_events(product);
create table public.syb_audit(id bigint generated always as identity primary key,at_time timestamptz default now(),actor uuid,entity text,ref uuid,before_state text,after_state text);
alter table public.syb_audit enable row level security;
revoke all on public.syb_audit from public,anon,authenticated;
grant select on public.syb_audit to authenticated;
create policy staff_audit on public.syb_audit for select to authenticated using((select auth.jwt())->'app_metadata'->>'sybano_staff'='true');
create function syb_ops.audit_change() returns trigger language plpgsql security definer set search_path='' as $$
begin
insert into public.syb_audit(actor,entity,ref,before_state,after_state) values(auth.uid(),tg_table_name,new.id,to_jsonb(old)->>tg_argv[0],to_jsonb(new)->>tg_argv[0]);return new;
end$$;
revoke all on function syb_ops.audit_change() from public,anon,authenticated;
create trigger syb_product_log after update of status on public.sybano_products for each row when(old.status is distinct from new.status) execute function syb_ops.audit_change('status');
create trigger syb_company_log after update of verification_status on public.sybano_companies for each row when(old.verification_status is distinct from new.verification_status) execute function syb_ops.audit_change('verification_status');
create trigger syb_verification_log after update of status on public.sybano_business_verification_requests for each row when(old.status is distinct from new.status) execute function syb_ops.audit_change('status');
create policy staff_reports on public.syb_events for select to authenticated using(kind='report' and (select auth.jwt())->'app_metadata'->>'sybano_staff'='true');
create function public.syb_review_company(request_id uuid,approve boolean) returns void language plpgsql security invoker set search_path='' as $$
declare r public.sybano_business_verification_requests;
begin
if (auth.jwt()->'app_metadata'->>'sybano_staff') is distinct from 'true' or approve is null then raise exception 'Staff required';end if;
update public.sybano_business_verification_requests set status=case when approve then 'approved' else 'rejected' end,reviewed_at=now() where id=request_id and status='pending' and owner_id<>auth.uid() returning * into r;
if not found then raise exception 'No pending request';end if;
if approve then
update public.sybano_companies set verification_status='verified' where id=r.company_id and owner_id=r.owner_id;
if not found then raise exception 'Company missing';end if;
end if;
end$$;
revoke all on function public.syb_review_company(uuid,boolean) from public,anon;
grant execute on function public.syb_review_company(uuid,boolean) to authenticated;
revoke select on public.sybano_companies from public,anon,authenticated;
revoke select(address,phone,registration_number,postal_code) on public.sybano_companies from public,anon,authenticated;
grant select(id,owner_id,name,country,description,verification_status,created_at,updated_at,business_type,website,logo_path,cover_path,year_established,employee_range,annual_revenue_range,categories,city,import_countries,selling_platforms) on public.sybano_companies to authenticated,anon;
revoke truncate,trigger,references on public.sybano_companies,public.sybano_products,public.sybano_profiles,public.sybano_business_verification_requests,public.sybano_saved_products from anon,authenticated;