begin;
set local lock_timeout='5s';
create table public.shipping_label_attempts (
 id uuid primary key default gen_random_uuid(),
 order_id uuid not null references public.orders(id),
 status text not null check(status in ('preparing','ready','purchasing','purchased','failed','unknown','expired')),
 proposal jsonb,
 purchases jsonb not null default '[]'::jsonb,
 created_at timestamptz not null default now(),
 expires_at timestamptz not null default (now()+interval '15 minutes'),
 updated_at timestamptz not null default now()
);
create unique index shipping_label_one_active_attempt on public.shipping_label_attempts(order_id)
 where status in ('preparing','ready','purchasing','unknown');
alter table public.shipping_label_attempts enable row level security;
revoke all on public.shipping_label_attempts from public,anon,authenticated;
grant select,insert,update on public.shipping_label_attempts to service_role;
comment on table public.shipping_label_attempts is 'Durable label approvals and purchase locks. Unknown outcomes never auto-retry. No payment or inventory side effects.';
commit;
