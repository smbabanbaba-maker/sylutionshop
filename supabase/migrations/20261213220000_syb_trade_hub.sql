-- SYBANO trade hub. Apply only to the Sybano project.
create schema syb_trade;
revoke all on schema syb_trade from public,anon,authenticated;
create table public.syb_events(
 id uuid primary key default gen_random_uuid(),
 actor uuid not null default auth.uid() references auth.users(id) on delete cascade,
 recipient uuid references auth.users(id) on delete cascade,
 kind text not null check(kind in ('rfq','quote','inquiry','chat','review','report','block')),
 product uuid references public.sybano_products(id),
 parent uuid references public.syb_events(id) on delete cascade,
 subject text not null default '' check(length(subject)<=200),
 body text not null check(length(trim(body)) between 1 and 2000),
 stars int check(stars between 1 and 5),
 created_at timestamptz not null default now(),
 seen boolean not null default false,
 closed boolean not null default false,
 check((kind='review')=(stars is not null)),
 check(actor is distinct from recipient)
);
create index syb_inbox on public.syb_events(recipient,created_at desc);
create index syb_outbox on public.syb_events(actor,created_at desc);
create index syb_public_events on public.syb_events(kind,created_at desc);
create unique index syb_one_review on public.syb_events(actor,product) where kind='review';
create unique index syb_one_block on public.syb_events(actor,recipient) where kind='block';
alter table public.syb_events enable row level security;
revoke all on public.syb_events from public,anon,authenticated;
grant select on public.syb_events to anon,authenticated;
grant insert(kind,product,parent,subject,body,stars),update(seen,closed),delete on public.syb_events to authenticated;
create policy trade_public on public.syb_events for select using(kind in ('rfq','review') and not closed);
create policy trade_private on public.syb_events for select to authenticated using(actor=(select auth.uid()) or (recipient=(select auth.uid()) and kind not in ('report','block')));
create policy trade_post on public.syb_events for insert to authenticated with check(actor=(select auth.uid()));
create policy trade_change on public.syb_events for update to authenticated using(actor=(select auth.uid()) or recipient=(select auth.uid()));
create policy trade_unblock on public.syb_events for delete to authenticated using(actor=(select auth.uid()) and kind='block');
create function syb_trade.route() returns trigger language plpgsql security definer set search_path='' as $$
declare p public.syb_events; seller uuid; title text;
begin
 if auth.uid() is null or new.actor<>auth.uid() and tg_op='INSERT' then raise exception 'Sign in required'; end if;
 if tg_op='UPDATE' then
  if new.seen<>old.seen and (old.recipient is distinct from auth.uid() or old.kind in ('report','block')) then raise exception 'Recipient only';end if;
  if new.closed<>old.closed and (old.actor<>auth.uid() or old.kind not in ('rfq','review')) then raise exception 'Author only';end if;
  return new;
 end if;
 perform pg_advisory_xact_lock(hashtext(new.actor::text));
 if (select count(*) from public.syb_events where actor=new.actor and created_at>now()-interval '1 minute')>=20 then raise exception 'Please wait one minute';end if;
 if new.parent is not null then
  select * into p from public.syb_events where id=new.parent;
  if not found or p.kind in ('report','block') or p.closed or (p.kind not in ('rfq','review') and new.actor not in(p.actor,p.recipient)) then raise exception 'Invalid conversation';end if;
  new.recipient:=case when p.actor=new.actor then p.recipient else p.actor end;
  new.subject:=p.subject;new.product:=p.product;
  if new.kind not in ('quote','chat','report','block') or (p.kind='rfq' and new.kind='chat') or (p.kind='review' and new.kind not in ('report','block')) then raise exception 'Invalid reply';end if;
 elsif new.kind='rfq' then
  if length(trim(new.subject))<2 or new.product is not null then raise exception 'Product title required';end if;
 else
  select c.owner_id,t.title into seller,title from public.sybano_products t join public.sybano_companies c on c.id=t.company_id where t.id=new.product and t.status='published' and c.verification_status='verified';
  if seller is null or seller=new.actor or new.kind not in ('inquiry','chat','review','report') then raise exception 'Select another supplier’s public product';end if;
  new.subject:=left(title,200);
  if new.kind<>'review' then new.recipient:=seller;end if;
 end if;
 if new.kind not in ('review','rfq') and new.recipient is null then raise exception 'Recipient missing';end if;
 if new.kind in ('inquiry','chat','quote') and exists(select from public.syb_events where kind='block' and ((actor=new.actor and recipient=new.recipient) or (actor=new.recipient and recipient=new.actor))) then raise exception 'Conversation blocked';end if;
 return new;
end $$;
revoke all on function syb_trade.route() from public,anon,authenticated;
create trigger syb_route before insert or update on public.syb_events for each row execute function syb_trade.route();
do $$begin if exists(select from pg_publication where pubname='supabase_realtime' and not puballtables) then alter publication supabase_realtime add table public.syb_events;end if;end$$;
