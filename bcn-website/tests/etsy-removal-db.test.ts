import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";

const migrationUrl = new URL("../supabase/migrations/20261125233416_retire_etsy_and_protect_product_deletion.sql", import.meta.url);
const retiredTables = ["etsy_connections", "etsy_inventory_change_items", "etsy_inventory_change_sets", "etsy_listing_mappings", "etsy_one_time_draft_operations", "etsy_order_sync_runs", "etsy_order_sync_state", "etsy_receipts", "etsy_transactions", "etsy_variation_mappings"];

test("PostgreSQL retirement preserves history and stock, removes mapping conflicts, guards deletion, and rolls back", async () => {
  const db = new PGlite();
  try {
    await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
      create table products(id text primary key,name text,active boolean,inventory integer,description text,growing_notes text);
      create table product_variants(id text primary key,product_id text references products on delete cascade,price numeric,sku text,inventory int,packs_consumed int);
      create table product_images(id text primary key,product_id text references products on delete cascade,public_url text);
      create table orders(id text primary key,total numeric);
      create table order_items(id text primary key,order_id text references orders,product_id text references products on delete set null,variant_id text references product_variants on delete set null);
      create table inventory_ledger(id text primary key,product_id text references products,variant_id text references product_variants on delete set null,bundle_product_id text references products on delete set null,quantity_change int);
      create table bundle_components(id text primary key,bundle_product_id text references products on delete cascade,component_product_id text references products,component_variant_id text references product_variants,packs_consumed int);
      create table shipping_settings(id text primary key);create table shipping_package_presets(id text primary key);create table etsy_connections(id text primary key);
      create table etsy_listing_mappings(id serial primary key,bcn_product_id text constraint etsy_listing_mappings_bcn_product_id_fkey references products);
      grant usage,select on sequence etsy_listing_mappings_id_seq to service_role;
      grant select,insert,update,delete on all tables in schema public to service_role;
      grant delete on products to authenticated;
    `);
    for (const table of retiredTables.filter(t => !["etsy_connections", "etsy_listing_mappings"].includes(t))) await db.exec(`create table ${table}(id text primary key);`);
    await db.exec(`insert into products values ('prod_moonseed-duo-seed-bundle','Moonseed Duo',false,0,'bundle description',null),('component','Seeds',true,9,'legitimate facts',null),('eligible','Unused product',false,3,'unused',null),('ordered','Order product',true,4,'facts',null),('ledger','Stock history',false,2,'facts',null),('variant-only','Variant order',false,4,'facts',null);
      insert into product_variants values ('vcomponent','component',5.99,'COMP-25',0,1),('veligible','eligible',5.99,'FREE-25',0,1),('vordered','ordered',5.99,'ORDER-25',0,1),('vonly','variant-only',5.99,'ONLY-25',0,1);
      insert into bundle_components values ('b','prod_moonseed-duo-seed-bundle','component','vcomponent',1);
      insert into product_images values ('img','component','https://example.test/photo.png'),('unused-img','eligible','https://example.test/photo.png');
      insert into orders values ('o',5.99);insert into order_items values('oi','o','ordered','vordered'),('variant-oi','o',null,'vonly');
      insert into inventory_ledger values ('history','ledger',null,null,-1);
      insert into etsy_connections values('encrypted-connection-placeholder');
      insert into etsy_listing_mappings values (1,'prod_moonseed-duo-seed-bundle');
      create schema bcn_etsy_backup_20261126_0033;
      create table bcn_etsy_backup_20261126_0033.schema_metadata(kind text,object_name text,name text,definition text);
      insert into bcn_etsy_backup_20261126_0033.schema_metadata select 'constraint',conrelid::regclass::text,conname,pg_get_constraintdef(oid) from pg_constraint where conrelid='etsy_listing_mappings'::regclass;
      insert into bcn_etsy_backup_20261126_0033.schema_metadata values ('sequence_grant','public.etsy_listing_mappings_id_seq','service_role','USAGE'),('sequence_grant','public.etsy_listing_mappings_id_seq','service_role','SELECT');
    `);
    const snapshot = async () => (await db.query("select id,inventory from products order by id")).rows;
    const before = await snapshot();
    await assert.rejects(db.exec("delete from products where id='prod_moonseed-duo-seed-bundle'"), /foreign key/);
    const sql = await readFile(migrationUrl, "utf8");
    await db.exec(sql);
    assert.deepEqual(await snapshot(), before);
    assert.equal((await db.query("select * from orders")).rows.length, 1);
    assert.equal((await db.query("select * from order_items")).rows.length, 2);
    assert.equal((await db.query("select * from bcn_etsy_archive.etsy_listing_mappings")).rows.length, 1);
    assert.equal((await db.query("select * from information_schema.tables where table_schema='public' and table_name like 'etsy_%'")).rows.length, 0);
    await db.exec("begin; insert into products values('new-independent','Independent',false,0,'Plant facts',null); update products set name='Edited independently' where id='new-independent'; insert into product_variants values('new-v','new-independent',4.99,'NEW-25',0,1);");
    assert.equal((await db.query<{name:string}>("select name from products where id='new-independent'")).rows[0].name,'Edited independently');
    await db.exec("rollback;");
    for (const id of ["ordered", "ledger", "component", "variant-only"]) {
      await assert.rejects(db.query("delete from products where id=$1", [id]), /protected dependencies/);
    }
    const moon = (await db.query<{ info: {canDelete:boolean} }>("select inspect_bcn_product_deletion('prod_moonseed-duo-seed-bundle') info")).rows[0].info;
    assert.equal(moon.canDelete, true);
    // Delete and undo only in this isolated database, never the production bundle.
    await db.exec("begin; delete from products where id='prod_moonseed-duo-seed-bundle';");
    assert.equal((await db.query("select * from products where id='component'")).rows.length, 1);
    assert.equal((await db.query("select * from bundle_components")).rows.length, 0);
    await db.exec("rollback;");
    await db.exec("begin; delete from products where id='eligible';");
    assert.equal((await db.query("select * from product_variants where id='veligible'")).rows.length, 0);
    assert.equal((await db.query("select * from orders")).rows.length, 1);
    assert.equal((await db.query("select * from product_images where id='img'")).rows.length, 1);
    await db.exec("rollback; set role anon;");
    await assert.rejects(db.exec("select * from bcn_etsy_archive.etsy_connections"), /permission denied/);
    await assert.rejects(db.exec("select inspect_bcn_product_deletion('eligible')"), /permission denied/);
    await db.exec("reset role;set role authenticated;");
    await assert.rejects(db.exec("delete from products where id='eligible'"), /permission denied/);
    await db.exec("reset role;set role service_role;");
    await assert.rejects(db.exec("select * from bcn_etsy_archive.etsy_connections"), /permission denied/);
    await db.exec("reset role;");
    await db.exec("update products set active=false where id='ordered'");
    assert.equal((await db.query("select * from order_items where product_id='ordered'")).rows.length, 1);
    assert.deepEqual(await snapshot(), before);
    // Rollback statements for original sync routines are harmless if absent in the fixture.
    const rollback = await readFile(new URL("../supabase/rollback/retire_etsy_and_protect_product_deletion.sql",import.meta.url),"utf8");
    const noFixtureRoutineGrants = rollback.replace(/^(?:revoke all|grant execute).*public\.(?:process_etsy_order_receipt|initialize_etsy_order_sync_baseline|begin_etsy_order_sync|finish_etsy_order_sync|fail_etsy_order_sync).*;\r?\n/gm, "");
    await db.exec(noFixtureRoutineGrants);
    assert.equal((await db.query<{allowed:boolean}>("select has_sequence_privilege('service_role','public.etsy_listing_mappings_id_seq','USAGE') allowed")).rows[0].allowed,true);
    assert.deepEqual(await snapshot(), before);
    await assert.rejects(db.exec("delete from products where id='prod_moonseed-duo-seed-bundle'"), /foreign key/);
  } finally { await db.close(); }
});
