-- Immediate rollback, with catalog writes paused. Requires owner access.
begin;
set local lock_timeout='5s';
drop trigger if exists guard_bcn_product_deletion on public.products;
drop function if exists public.guard_bcn_product_deletion();
drop function if exists public.inspect_bcn_product_deletion(text);
do $restore$
declare t text; r record;
begin
foreach t in array array['etsy_connections','etsy_inventory_change_items','etsy_inventory_change_sets','etsy_listing_mappings','etsy_one_time_draft_operations','etsy_order_sync_runs','etsy_order_sync_state','etsy_receipts','etsy_transactions','etsy_variation_mappings'] loop
 if to_regclass(format('public.%I',t)) is not null then raise exception 'Rollback would overwrite public.%',t; end if;
 execute format('alter table bcn_etsy_archive.%I set schema public',t);
end loop;
for r in select * from bcn_etsy_backup_20261126_0033.schema_metadata where kind='constraint' and object_name like '%etsy_%' loop
 if not exists(select 1 from pg_constraint where conrelid=to_regclass(r.object_name) and conname=r.name) then
  execute format('alter table %s add constraint %I %s',r.object_name::regclass,r.name,r.definition);
 end if;
end loop;
for r in select * from bcn_etsy_backup_20261126_0033.schema_metadata where kind='function' and name like '%etsy%' loop execute r.definition; end loop;
for r in select * from bcn_etsy_backup_20261126_0033.schema_metadata where kind='trigger' and object_name like '%etsy_%' loop execute r.definition; end loop;
for r in select * from bcn_etsy_backup_20261126_0033.schema_metadata where kind='grant' and object_name like 'public.etsy_%' loop
 execute format('grant %s on table %s to %s',r.definition,r.object_name,case when r.name='PUBLIC' then 'PUBLIC' else quote_ident(r.name) end);
end loop;
for r in select * from bcn_etsy_backup_20261126_0033.schema_metadata where kind='sequence_grant' and object_name like 'public.etsy_%' loop
 execute format('grant %s on sequence %s to %s',split_part(r.definition,' WITH GRANT OPTION',1),r.object_name,case when r.name='PUBLIC' then 'PUBLIC' else quote_ident(r.name) end)
   || case when r.definition like '% WITH GRANT OPTION' then ' WITH GRANT OPTION' else '' end;
end loop;
end $restore$;
-- Original routines were service-only. Reapply that boundary after CREATE FUNCTION.
revoke all on function public.process_etsy_order_receipt(p_run_id uuid, p_lease_token uuid, p_connection_id text, p_shop_id bigint, p_receipt jsonb, p_transactions jsonb) from public,anon,authenticated;
grant execute on function public.process_etsy_order_receipt(p_run_id uuid, p_lease_token uuid, p_connection_id text, p_shop_id bigint, p_receipt jsonb, p_transactions jsonb) to service_role;
revoke all on function public.initialize_etsy_order_sync_baseline(p_connection_id text, p_admin_user_id uuid, p_baseline_at timestamp with time zone) from public,anon,authenticated;
grant execute on function public.initialize_etsy_order_sync_baseline(p_connection_id text, p_admin_user_id uuid, p_baseline_at timestamp with time zone) to service_role;
revoke all on function public.begin_etsy_order_sync(p_connection_id text, p_admin_user_id uuid, p_client_request_id uuid, p_window_ended_at timestamp with time zone) from public,anon,authenticated;
grant execute on function public.begin_etsy_order_sync(p_connection_id text, p_admin_user_id uuid, p_client_request_id uuid, p_window_ended_at timestamp with time zone) to service_role;
revoke all on function public.finish_etsy_order_sync(p_run_id uuid, p_lease_token uuid, p_status text, p_counts jsonb, p_reconciliation_proposal_id uuid, p_error_summary text) from public,anon,authenticated;
grant execute on function public.finish_etsy_order_sync(p_run_id uuid, p_lease_token uuid, p_status text, p_counts jsonb, p_reconciliation_proposal_id uuid, p_error_summary text) to service_role;
revoke all on function public.fail_etsy_order_sync(p_run_id uuid, p_lease_token uuid, p_error_summary text) from public,anon,authenticated;
grant execute on function public.fail_etsy_order_sync(p_run_id uuid, p_lease_token uuid, p_error_summary text) to service_role;
-- Original catalog DELETE privilege; pre-migration role-grant audit is retained in the review bundle.
grant delete on public.products to anon,authenticated;
update public.products set description=replace(description,
'OWNER HOLD: Hidden BCN draft. Verify BCN seed inventory, product photographs and shipping before activation. Seeds for planting only; not for consumption.',
'OWNER HOLD: Hidden BCN draft imported from the existing Etsy listing on 2026-10-18. BCN quantity zero means no BCN stock is allocated; this is not a physical-stock assertion. Verify physical seed count, separate channel reservation, product photographs and shipping before activation. Seeds for planting only; not for consumption.')
where id='prod_spicebush-seeds';
update public.products set
description=replace(description,'Sales are paused pending verification of BCN inventory.','Sales are paused pending verification of shared inventory controls across Etsy and BCN.'),
growing_notes=replace(growing_notes,'Sales are paused pending verified BCN inventory.','Sales are paused pending verified shared inventory controls.')
where id='prod_kentucky-coffeetree-seeds';
commit;
-- This restores dependencies, not stock snapshots. Never reset live stock from a stale backup.
