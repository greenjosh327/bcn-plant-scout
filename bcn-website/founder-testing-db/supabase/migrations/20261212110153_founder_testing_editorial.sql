-- Reuses the exact retained private editorial SQL; standalone test project only.
-- Proposal only. Locally tested; requires separate founder approval before any hosted application.
-- Depends only on the existing canonical bcn_admins membership table; no commerce table is changed.
create table public.shop_editorial_records (
 stable_key text primary key check(length(stable_key) between 1 and 200),
 kind text not null check(kind in('article','advertising')),
 payload jsonb not null check(jsonb_typeof(payload)='object' and octet_length(payload::text)<=180000),
 status text not null default 'draft' check(status in('draft','archived')),
 version integer not null default 1 check(version>0),
 modified_at timestamptz not null default now(),
 modified_by uuid not null references auth.users(id)
);
create table public.shop_editorial_history (
 id bigint generated always as identity primary key,
 record_key text not null references public.shop_editorial_records(stable_key),
 version integer not null,
 action text not null,
 reason text not null,
 at timestamptz not null default now(),
 actor uuid not null references auth.users(id),
 previous jsonb,
 current jsonb not null
);
alter table public.shop_editorial_records enable row level security;
alter table public.shop_editorial_history enable row level security;
revoke all on public.shop_editorial_records,public.shop_editorial_history from public,anon,authenticated;
grant select on public.shop_editorial_records,public.shop_editorial_history to authenticated;
create policy shop_editorial_admin_read on public.shop_editorial_records for select to authenticated using(exists(select 1 from public.bcn_admins a where a.user_id=(select auth.uid())));
create policy shop_editorial_history_admin_read on public.shop_editorial_history for select to authenticated using(exists(select 1 from public.bcn_admins a where a.user_id=(select auth.uid())));
create function public.shop_editorial_change(record_key text,record_kind text,record_payload jsonb,expected_version integer,operation text,change_reason text) returns jsonb
language plpgsql security definer set search_path='' as $$
#variable_conflict use_variable
declare actor_id uuid:=(select auth.uid());old_row public.shop_editorial_records;new_row public.shop_editorial_records;
begin
 if actor_id is null or not exists(select 1 from public.bcn_admins a where a.user_id=actor_id) then raise exception 'Shop admin required' using errcode='42501';end if;
 if record_key is null or record_kind is null or record_kind not in('article','advertising') or operation is null or operation not in('save','archive','restore') or expected_version is null or expected_version<0 or length(trim(coalesce(change_reason,''))) not between 8 and 1000 or length(record_key)>200 then raise exception 'Invalid private change' using errcode='22023';end if;
 if record_kind='article' and record_key !~ '^article:[a-z0-9-]+$' or record_kind='advertising' and record_key<>'advertising:shop' then raise exception 'Invalid stable key' using errcode='22023';end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(record_key,0));
 select * into old_row from public.shop_editorial_records where stable_key=record_key for update;
 if expected_version<>coalesce(old_row.version,0) or old_row.kind is not null and old_row.kind<>record_kind then raise exception 'Revision changed; reload' using errcode='22023';end if;
 if operation='save' then
  if old_row.status='archived' then raise exception 'Restore draft before editing' using errcode='22023';end if;
  if record_payload is null or jsonb_typeof(record_payload)<>'object' or octet_length(record_payload::text)>180000 then raise exception 'Invalid payload' using errcode='22023';end if;
  if record_kind='article' and (length(trim(coalesce(record_payload->>'title','')))<3 or length(trim(coalesce(record_payload->>'body','')))<1 or coalesce(record_payload->>'slug','') !~ '^[a-z0-9]+(-[a-z0-9]+)*$' or coalesce(record_payload->>'adEligibility','') not in('excluded','review-requested')) then raise exception 'Invalid article working draft' using errcode='22023';end if;
  if record_kind='advertising' and (jsonb_typeof(record_payload->'requested') is distinct from 'boolean' or jsonb_typeof(record_payload->'placements') is distinct from 'object') then raise exception 'Invalid advertising request' using errcode='22023';end if;
  insert into public.shop_editorial_records(stable_key,kind,payload,version,modified_by)values(record_key,record_kind,record_payload,1,actor_id)
  on conflict(stable_key)do update set payload=record_payload,version=public.shop_editorial_records.version+1,modified_at=now(),modified_by=actor_id returning * into new_row;
 else
  if old_row.stable_key is null or operation='archive' and old_row.status<>'draft' or operation='restore' and old_row.status<>'archived' then raise exception 'Invalid lifecycle transition' using errcode='22023';end if;
  update public.shop_editorial_records set status=case when operation='archive' then 'archived' else 'draft' end,version=version+1,modified_at=now(),modified_by=actor_id where stable_key=record_key returning * into new_row;
 end if;
 insert into public.shop_editorial_history(record_key,version,action,reason,actor,previous,current)values(record_key,new_row.version,operation,trim(change_reason),actor_id,case when old_row.stable_key is null then null else to_jsonb(old_row)end,to_jsonb(new_row));
 return to_jsonb(new_row);
end$$;
revoke all on function public.shop_editorial_change(text,text,jsonb,integer,text,text) from public,anon,authenticated;
grant execute on function public.shop_editorial_change(text,text,jsonb,integer,text,text) to authenticated;
comment on table public.shop_editorial_records is 'Private working versions only; no public reader or publication operation. Advertising release lock is unconditional in the application.';
