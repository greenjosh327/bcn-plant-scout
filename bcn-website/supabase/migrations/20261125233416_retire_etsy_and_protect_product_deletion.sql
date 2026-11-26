-- Approval required: apply only after code deployment with writes paused.
-- No rows are deleted. Historical integration tables are moved out of the Data API.
begin;
set local lock_timeout = '5s';
set local statement_timeout = '60s';
do $backup$
begin
 if to_regclass('bcn_etsy_backup_20261126_0033.schema_metadata') is null then
  raise exception 'Owner-controlled integration backup is required before retirement';
 end if;
end $backup$;
-- Locks serialize this retirement with catalog/order edits; no old catalog data is replayed.
lock table public.products, public.product_variants, public.product_images, public.bundle_components, public.orders, public.order_items, public.inventory_ledger, public.shipping_settings, public.shipping_package_presets, public.etsy_connections, public.etsy_inventory_change_items, public.etsy_inventory_change_sets, public.etsy_listing_mappings, public.etsy_one_time_draft_operations, public.etsy_order_sync_runs, public.etsy_order_sync_state, public.etsy_receipts, public.etsy_transactions, public.etsy_variation_mappings in share row exclusive mode;
create temporary table retirement_row_guard(table_name text primary key,fingerprint text) on commit drop;
do $capture$
declare t text; digest text;
begin
 foreach t in array array['products','product_variants','product_images','bundle_components','orders','order_items','inventory_ledger','shipping_settings','shipping_package_presets','etsy_connections','etsy_inventory_change_items','etsy_inventory_change_sets','etsy_listing_mappings','etsy_one_time_draft_operations','etsy_order_sync_runs','etsy_order_sync_state','etsy_receipts','etsy_transactions','etsy_variation_mappings'] loop
  execute format($q$select md5(coalesce(string_agg((to_jsonb(r) - case when %L='products' then array['description','growing_notes','updated_at'] else array[]::text[] end)::text,'' order by (to_jsonb(r) - case when %L='products' then array['description','growing_notes','updated_at'] else array[]::text[] end)::text),'')) from public.%I r$q$,t,t,t) into digest;
  insert into retirement_row_guard values(t,digest);
 end loop;
end $capture$;
create schema if not exists bcn_etsy_archive authorization postgres;
revoke all on schema bcn_etsy_archive from public, anon, authenticated, service_role;
do $preflight$
declare unexpected text;
begin
  select string_agg(c.conname, ', ') into unexpected
  from pg_constraint c join pg_class child on child.oid=c.conrelid
  join pg_namespace n on n.oid=child.relnamespace
  where c.contype='f' and c.confrelid in (select oid from pg_class where relnamespace='public'::regnamespace and relname like 'etsy_%')
    and not (n.nspname='public' and child.relname like 'etsy_%');
  if unexpected is not null then raise exception 'Unreviewed dependencies on retired tables: %',unexpected; end if;
end $preflight$;
drop function if exists public.process_etsy_order_receipt(p_run_id uuid, p_lease_token uuid, p_connection_id text, p_shop_id bigint, p_receipt jsonb, p_transactions jsonb);
drop function if exists public.initialize_etsy_order_sync_baseline(p_connection_id text, p_admin_user_id uuid, p_baseline_at timestamp with time zone);
drop function if exists public.begin_etsy_order_sync(p_connection_id text, p_admin_user_id uuid, p_client_request_id uuid, p_window_ended_at timestamp with time zone);
drop function if exists public.finish_etsy_order_sync(p_run_id uuid, p_lease_token uuid, p_status text, p_counts jsonb, p_reconciliation_proposal_id uuid, p_error_summary text);
drop function if exists public.fail_etsy_order_sync(p_run_id uuid, p_lease_token uuid, p_error_summary text);
do $retire$
declare table_name text; tr record;
begin
foreach table_name in array array['etsy_connections','etsy_inventory_change_items','etsy_inventory_change_sets','etsy_listing_mappings','etsy_one_time_draft_operations','etsy_order_sync_runs','etsy_order_sync_state','etsy_receipts','etsy_transactions','etsy_variation_mappings'] loop
 if to_regclass(format('public.%I',table_name)) is not null then
  for tr in select tgname from pg_trigger where tgrelid=to_regclass(format('public.%I',table_name)) and not tgisinternal loop
    execute format('drop trigger %I on public.%I',tr.tgname,table_name);
  end loop;
  execute format('alter table public.%I set schema bcn_etsy_archive',table_name);
 elsif to_regclass(format('bcn_etsy_archive.%I',table_name)) is null then
  raise exception 'Expected integration table is missing: %',table_name;
 end if;
end loop;
end $retire$;
-- Detach archived identifiers from live catalog, ledger, and auth users.
-- Internal historical relationships remain intact; original ID values are retained.
alter table bcn_etsy_archive.etsy_connections drop constraint if exists etsy_connections_admin_user_id_fkey;
alter table bcn_etsy_archive.etsy_listing_mappings drop constraint if exists etsy_listing_mappings_bcn_product_id_fkey;
alter table bcn_etsy_archive.etsy_listing_mappings drop constraint if exists etsy_listing_mappings_confirmed_by_fkey;
alter table bcn_etsy_archive.etsy_variation_mappings drop constraint if exists etsy_variation_mappings_bcn_variant_id_fkey;
alter table bcn_etsy_archive.etsy_variation_mappings drop constraint if exists etsy_variation_mappings_confirmed_by_fkey;
alter table bcn_etsy_archive.etsy_inventory_change_sets drop constraint if exists etsy_inventory_change_sets_admin_user_id_fkey;
alter table bcn_etsy_archive.etsy_inventory_change_sets drop constraint if exists etsy_inventory_change_sets_approved_by_fkey;
alter table bcn_etsy_archive.etsy_inventory_change_items drop constraint if exists etsy_inventory_change_items_bcn_product_id_fkey;
alter table bcn_etsy_archive.etsy_transactions drop constraint if exists etsy_transactions_bcn_product_id_fkey;
alter table bcn_etsy_archive.etsy_order_sync_state drop constraint if exists etsy_order_sync_state_baseline_initialized_by_fkey;
alter table bcn_etsy_archive.etsy_order_sync_runs drop constraint if exists etsy_order_sync_runs_requested_by_fkey;
alter table bcn_etsy_archive.etsy_transactions drop constraint if exists etsy_transactions_bcn_variant_id_fkey;
alter table bcn_etsy_archive.etsy_transactions drop constraint if exists etsy_transactions_ledger_id_fkey;
revoke all on all tables in schema bcn_etsy_archive from public, anon, authenticated, service_role;
revoke all on all sequences in schema bcn_etsy_archive from public, anon, authenticated, service_role;
do $rls$
declare t record;
begin for t in select c.relname from pg_class c where c.relnamespace='bcn_etsy_archive'::regnamespace and c.relkind='r' loop
 execute format('alter table bcn_etsy_archive.%I enable row level security',t.relname);
end loop; end $rls$;
-- Remove only two audited obsolete operational notes. Do not change stock or product facts.
update public.products set description=replace(description,
'OWNER HOLD: Hidden BCN draft imported from the existing Etsy listing on 2026-10-18. BCN quantity zero means no BCN stock is allocated; this is not a physical-stock assertion. Verify physical seed count, separate channel reservation, product photographs and shipping before activation. Seeds for planting only; not for consumption.',
'OWNER HOLD: Hidden BCN draft. Verify BCN seed inventory, product photographs and shipping before activation. Seeds for planting only; not for consumption.')
where id='prod_spicebush-seeds';
update public.products set
 description=replace(description,'Sales are paused pending verification of shared inventory controls across Etsy and BCN.','Sales are paused pending verification of BCN inventory.'),
 growing_notes=replace(growing_notes,'Sales are paused pending verified shared inventory controls.','Sales are paused pending verified BCN inventory.')
where id='prod_kentucky-coffeetree-seeds';

create or replace function public.inspect_bcn_product_deletion(p_product_id text)
returns jsonb language sql stable security invoker set search_path=public,pg_temp as $inspect$
with target as (select id,name,active from public.products where id=p_product_id),
counts as (
 select
 (select count(*) from public.order_items o where o.product_id=p_product_id or o.variant_id in (select id from public.product_variants where product_id=p_product_id)) orders,
 (select count(*) from public.inventory_ledger l where l.product_id=p_product_id or l.bundle_product_id=p_product_id or l.variant_id in (select id from public.product_variants where product_id=p_product_id)) ledger,
 (select count(*) from public.bundle_components b where (b.component_product_id=p_product_id or b.component_variant_id in (select id from public.product_variants where product_id=p_product_id)) and b.bundle_product_id<>p_product_id) bundles
), blockers as (
 select coalesce(jsonb_agg(item),'[]'::jsonb) items from counts,
 lateral (values
 (case when orders>0 then jsonb_build_object('code','orders','count',orders,'message','Customer orders reference this product or its variants.') end),
 (case when ledger>0 then jsonb_build_object('code','inventory_history','count',ledger,'message','Inventory history references this product or bundle.') end),
 (case when bundles>0 then jsonb_build_object('code','bundle_component','count',bundles,'message','Other bundles use this product or its variants.') end)
 ) entries(item) where item is not null
)
select jsonb_build_object('productId',target.id,'name',target.name,'active',target.active,'canDelete',jsonb_array_length(blockers.items)=0,'blockers',blockers.items)
from target cross join blockers;
$inspect$;
revoke all on function public.inspect_bcn_product_deletion(text) from public,anon,authenticated;
grant execute on function public.inspect_bcn_product_deletion(text) to service_role;

create or replace function public.guard_bcn_product_deletion()
returns trigger language plpgsql security invoker set search_path=public,pg_temp as $guard$
declare inspection jsonb;
begin
 -- Parent DELETE owns a row lock; locking variants also serializes variant-only history inserts.
 perform 1 from public.product_variants where product_id=old.id for update;
 inspection:=public.inspect_bcn_product_deletion(old.id);
 if not coalesce((inspection->>'canDelete')::boolean,false) then
  raise exception using errcode='23503',message='Product has protected dependencies. Archive or hide it instead.',detail=(inspection->'blockers')::text;
 end if;
 return old;
end $guard$;
revoke all on function public.guard_bcn_product_deletion() from public,anon,authenticated;
grant execute on function public.guard_bcn_product_deletion() to service_role;
drop trigger if exists guard_bcn_product_deletion on public.products;
create trigger guard_bcn_product_deletion before delete on public.products for each row execute function public.guard_bcn_product_deletion();
-- All permanent deletion now goes through an authenticated admin API and database guard.
revoke delete on public.products from anon,authenticated;
comment on schema bcn_etsy_archive is 'Retired integration history; owner-only, not an application dependency. Do not grant API roles access.';
-- Abort the whole transaction if protected row content changed.
do $preserved$
declare r record; actual text; target_schema text;
begin
 for r in select * from retirement_row_guard loop
  target_schema:=case when r.table_name like 'etsy_%' then 'bcn_etsy_archive' else 'public' end;
  execute format($q$select md5(coalesce(string_agg((to_jsonb(t) - case when %L='products' then array['description','growing_notes','updated_at'] else array[]::text[] end)::text,'' order by (to_jsonb(t) - case when %L='products' then array['description','growing_notes','updated_at'] else array[]::text[] end)::text),'')) from %I.%I t$q$,r.table_name,r.table_name,target_schema,r.table_name) into actual;
  if actual is distinct from r.fingerprint then raise exception 'Protected records changed during retirement: %',r.table_name; end if;
 end loop;
end $preserved$;
commit;
