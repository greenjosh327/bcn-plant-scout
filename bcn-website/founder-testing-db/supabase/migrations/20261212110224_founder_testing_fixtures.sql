-- Fictional catalog only. No Auth users, roles, owner membership, article publication, orders or provider records.
insert into public.products(id,slug,name,category,description,price,inventory,active,product_type,sold_out)
values ('test-product-available','test-product-available','[TEST ONLY] Fictional seed pack','Seeds','Software fixture; not a real product or growing recommendation.',1.00,12,true,'standard',false),
('test-product-unavailable','test-product-unavailable','[TEST ONLY] Unavailable fictional plant','Plants','Software fixture; cannot be purchased or shipped.',2.00,0,true,'standard',true);
insert into public.product_variants(id,product_id,name,price,inventory,active,packs_consumed,sold_out)
values ('92000000-0000-4000-8000-000000000001','test-product-available','[TEST ONLY] One fixture unit',1.00,12,true,1,false);
