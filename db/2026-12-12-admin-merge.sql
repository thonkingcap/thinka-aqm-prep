-- Dec 12 2026: AQM Prep's admin moves into thonkingcap.dev/admin.
-- aqm.stats_data() holds what admin_stats returned; aqm_admin_stats(p_key) hands it to
-- thonkingcap.dev's server, which holds the SAT admin key (sat.keys role 'admin').
create or replace function aqm.stats_data()
 returns json
 language sql
 stable security definer
 set search_path to 'public', 'extensions'
as $function$
  with latest as (
    select distinct on (visitor, ref) visitor, ref, rating, detail, at, page
    from public.events where kind = 'rate' order by visitor, ref, at desc, id desc
  ), r as (select * from latest where rating <> 0)
  select json_build_object(
    'generated_at', now(),
    'totals', (select json_build_object(
        'people', count(distinct visitor),
        'named', count(distinct visitor) filter (where name is not null),
        'minutes', round(coalesce(sum(seconds), 0) / 60.0, 1),
        'claude_requests', count(*) filter (where kind = 'claude'),
        'unique_keys', count(distinct key_tag) filter (where key_tag is not null and key_tag not in ('code', 'email', 'shared')),
        'code_users', count(distinct visitor) filter (where key_tag = 'code'),
        'spend', round(coalesce(sum(cost), 0), 4),
        'tokens_in', coalesce(sum(tokens_in), 0),
        'tokens_out', coalesce(sum(tokens_out), 0),
        'spend_since', min(at) filter (where kind = 'cost'),
        'shared_spend', (select round(coalesce(sum(spent), 0), 4) from public.shared_spend),
        'shared_users', (select count(*) from public.shared_spend))
      from public.events),
    'people', (select coalesce(json_agg(p order by p.last_seen desc), '[]'::json) from (
        select e.visitor,
          (array_agg(name order by at desc) filter (where name is not null))[1] as name,
          (array_agg(email order by at desc) filter (where email is not null))[1] as email,
          bool_or(key_tag = 'shared') as used_shared,
          min(at) as first_seen, max(at) as last_seen,
          round(coalesce(sum(seconds), 0) / 60.0, 1) as minutes,
          count(*) filter (where kind = 'claude') as requests,
          round(coalesce(sum(cost), 0), 4) as spend,
          count(distinct key_tag) filter (where key_tag is not null and key_tag not in ('code', 'email', 'shared')) as keys,
          bool_or(key_tag = 'code') as used_code,
          count(distinct date(at at time zone 'America/New_York')) as days,
          (select count(*) from r where r.visitor = e.visitor and r.rating = 1) as up,
          (select count(*) from r where r.visitor = e.visitor and r.rating = -1) as down
        from public.events e group by e.visitor) p),
    'shared', (select coalesce(json_agg(s order by s.spent desc), '[]'::json) from (
        select ss.email,
          case when ss.email like 'v:%' then (select e.name from public.events e where e.visitor::text = substr(ss.email, 3) and e.name is not null order by e.at desc limit 1) end as name,
          round(ss.spent, 4) as spent, ss.requests, ss.first_at, ss.last_at from public.shared_spend ss) s),
    'days', (select coalesce(json_agg(d order by d.day desc), '[]'::json) from (
        select date(at at time zone 'America/New_York') as day,
          count(distinct visitor) as people,
          round(coalesce(sum(seconds), 0) / 60.0, 1) as minutes,
          count(*) filter (where kind = 'claude') as requests,
          round(coalesce(sum(cost), 0), 4) as spend
        from public.events group by 1) d),
    'features', (select coalesce(json_object_agg(f, n), '{}'::json) from (
        select feature as f, count(*) as n from public.events where kind = 'claude' and feature is not null group by feature) x),
    'ratings', (select json_build_object(
        'up', count(*) filter (where rating = 1),
        'down', count(*) filter (where rating = -1),
        'raters', count(distinct visitor),
        'reasons', (select coalesce(json_object_agg(detail, n), '{}'::json) from (select detail, count(*) n from r where rating = -1 and detail is not null group by detail) y),
        'recent_down', (select coalesce(json_agg(z order by z.at desc), '[]'::json) from (
            select r.at, r.detail,
              (select e.name from public.events e where e.visitor = r.visitor and e.name is not null order by e.at desc limit 1) as name
            from r where rating = -1 order by r.at desc limit 50) z))
      from r),
    'ideas', (select coalesce(json_agg(i order by i.at desc), '[]'::json) from (
        select at, name, body, page, source from public.ideas order by at desc limit 300) i)
  );
$function$;
revoke all on function aqm.stats_data() from public, anon, authenticated;

create or replace function public.aqm_admin_stats(p_key text)
 returns json
 language plpgsql
 stable security definer
 set search_path to 'aqm', 'extensions'
as $function$
begin
  perform sat.check_key('admin', p_key);
  return aqm.stats_data();
end $function$;
