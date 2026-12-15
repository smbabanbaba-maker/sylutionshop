create function public.syb_open_quote_counts()
returns table(request_id uuid,offers bigint)
language sql stable security definer set search_path='' as $$
 select r.id,count(q.id) from
 (select id from public.syb_events where kind='rfq' and not closed order by created_at desc limit 100) r
 left join public.syb_events q on q.parent=r.id and q.kind='quote'
 group by r.id
$$;
revoke all on function public.syb_open_quote_counts() from public;
grant execute on function public.syb_open_quote_counts() to anon,authenticated;