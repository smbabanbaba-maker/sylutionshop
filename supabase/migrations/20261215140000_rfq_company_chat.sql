CREATE OR REPLACE FUNCTION syb_trade.route()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
  if new.kind not in ('quote','chat','report','block') or (p.kind='rfq' and new.kind='chat' and (coalesce(p.rfq_spec->>'allow_chat','')<>'true' or (p.rfq_spec->>'until')::date<current_date or (p.rfq_spec->>'verified'='true' and not exists(select from public.sybano_companies where owner_id=auth.uid() and verification_status='verified')))) or (p.kind='review' and new.kind not in ('report','block')) then raise exception 'Invalid reply';end if;
 elsif new.kind='rfq' then
  if new.rfq_spec is not null then
   new.rfq_spec:=new.rfq_spec-'buyer';
   if new.rfq_spec->>'show_company'='true' then
    new.rfq_spec:=new.rfq_spec||jsonb_build_object('buyer',(select jsonb_build_object('name',c.name,'country',c.country,'logo_path',c.logo_path,'business_type',c.business_type,'year_established',c.year_established,'employee_range',c.employee_range) from public.sybano_companies c where c.owner_id=auth.uid() and c.verification_status='verified' limit 1));
   end if;
  end if;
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
end $function$
;