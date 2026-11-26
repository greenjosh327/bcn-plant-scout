begin;
set local lock_timeout='5s';
set local statement_timeout='60s';
set transaction isolation level repeatable read;
create schema bcn_etsy_backup_20261126_0033 authorization postgres;
revoke all on schema bcn_etsy_backup_20261126_0033 from public,anon,authenticated,service_role;
do $snapshot$ declare t text; begin foreach t in array array['observation_photos','shipping_package_presets','shipping_settings','bcn_admins','product_images','orders','shipping_quotes','shop_analytics_events','products','product_variants','inventory_ledger','bundle_components','etsy_listing_mappings','etsy_connections','order_items','etsy_variation_mappings','etsy_inventory_change_sets','observations','profiles','etsy_order_sync_state','etsy_order_sync_runs','etsy_receipts','etsy_inventory_change_items','etsy_transactions','etsy_one_time_draft_operations','article_viewers','scout_preview_config','scout_preview_submissions','scout_preview_limits','scout_preview_used_proofs'] loop execute format('create table bcn_etsy_backup_20261126_0033.%I as table public.%I',t,t); execute format('alter table bcn_etsy_backup_20261126_0033.%I enable row level security',t); end loop; end $snapshot$;
create table bcn_etsy_backup_20261126_0033.schema_metadata as select 'constraint'::text kind,c.conrelid::regclass::text object_name,c.conname name,pg_get_constraintdef(c.oid) definition from pg_constraint c where c.conrelid in(select oid from pg_class where relnamespace='public'::regnamespace)
union all select 'function',p.oid::regprocedure::text,p.proname,pg_get_functiondef(p.oid) from pg_proc p where p.pronamespace='public'::regnamespace and p.prokind='f'
union all select 'trigger',t.tgrelid::regclass::text,t.tgname,pg_get_triggerdef(t.oid) from pg_trigger t where not t.tgisinternal and t.tgrelid in(select oid from pg_class where relnamespace='public'::regnamespace)
union all select 'grant',table_schema||'.'||table_name,grantee,privilege_type from information_schema.role_table_grants where table_schema='public'
union all select 'sequence_grant',format('%I.%I',n.nspname,c.relname),case when a.grantee=0 then 'PUBLIC' else a.grantee::regrole::text end,a.privilege_type from pg_class c join pg_namespace n on n.oid=c.relnamespace cross join lateral aclexplode(coalesce(c.relacl,acldefault('S',c.relowner))) a where n.nspname='public' and c.relkind='S';
alter table bcn_etsy_backup_20261126_0033.schema_metadata enable row level security;
create table bcn_etsy_backup_20261126_0033.row_manifest as select c.relname table_name,0::bigint row_count,''::text fingerprint from pg_class c where false;
do $manifest$ declare t text; begin foreach t in array array['observation_photos','shipping_package_presets','shipping_settings','bcn_admins','product_images','orders','shipping_quotes','shop_analytics_events','products','product_variants','inventory_ledger','bundle_components','etsy_listing_mappings','etsy_connections','order_items','etsy_variation_mappings','etsy_inventory_change_sets','observations','profiles','etsy_order_sync_state','etsy_order_sync_runs','etsy_receipts','etsy_inventory_change_items','etsy_transactions','etsy_one_time_draft_operations','article_viewers','scout_preview_config','scout_preview_submissions','scout_preview_limits','scout_preview_used_proofs'] loop execute format($fingerprint$insert into bcn_etsy_backup_20261126_0033.row_manifest select %L,count(*),md5(coalesce(string_agg(row_to_json(t)::text,'' order by row_to_json(t)::text),'')) from bcn_etsy_backup_20261126_0033.%I t$fingerprint$,t,t); end loop; end $manifest$;
alter table bcn_etsy_backup_20261126_0033.row_manifest enable row level security;
create table bcn_etsy_backup_20261126_0033.column_metadata as select * from information_schema.columns where table_schema='public';
alter table bcn_etsy_backup_20261126_0033.column_metadata enable row level security;
create table bcn_etsy_backup_20261126_0033.policy_metadata as select * from pg_policies where schemaname='public';
alter table bcn_etsy_backup_20261126_0033.policy_metadata enable row level security;
revoke all on all tables in schema bcn_etsy_backup_20261126_0033 from public,anon,authenticated,service_role;
commit;
