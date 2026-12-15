alter table public.syb_events add column rfq_spec jsonb;
grant insert(rfq_spec) on public.syb_events to authenticated;
grant select(rfq_spec) on public.syb_events to authenticated,anon;
create function syb_trade.check_rfq_terms() returns trigger language plpgsql security definer set search_path='' as $$
declare spec jsonb;
begin
if new.rfq_spec is not null then
 spec:=new.rfq_spec;
 if new.kind<>'rfq' or jsonb_typeof(spec)<>'object' or octet_length(spec::text)>3000 or (spec->>'until') is null or (spec->>'until')::date not between current_date and current_date+180 or (spec->>'until') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' or coalesce(spec->>'verified','') not in ('true','false') or (spec ? 'file' and (spec->>'file') !~ ('^'||auth.uid()::text||'/[a-f0-9-]{36}[.](jpg|png|pdf)$')) then raise exception 'Invalid request options'; end if;
end if;
if new.kind='quote' and new.parent is not null then
 select rfq_spec into spec from public.syb_events where id=new.parent and kind='rfq';
 if (spec->>'until')::date<current_date then raise exception 'Request expired';end if;
 if spec->>'verified'='true' and not exists(select 1 from public.sybano_companies where owner_id=auth.uid() and verification_status='verified') then raise exception 'Verified suppliers only';end if;
end if;
return new;
end $$;
revoke all on function syb_trade.check_rfq_terms() from public,anon,authenticated;
create trigger syb_rfq_options before insert on public.syb_events for each row execute function syb_trade.check_rfq_terms();
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('syb-rfq-files','syb-rfq-files',false,5242880,array['image/jpeg','image/png','application/pdf']);
create policy rfq_upload on storage.objects for insert to authenticated with check(bucket_id='syb-rfq-files' and (storage.foldername(name))[1]=auth.uid()::text);
create policy rfq_download on storage.objects for select to authenticated using(bucket_id='syb-rfq-files' and (owner_id=auth.uid()::text or exists(select 1 from public.syb_events e where e.kind='rfq' and not e.closed and e.rfq_spec->>'file'=storage.objects.name and (e.rfq_spec->>'until')::date>=current_date)));
create policy rfq_cleanup on storage.objects for delete to authenticated using(bucket_id='syb-rfq-files' and owner_id=auth.uid()::text);