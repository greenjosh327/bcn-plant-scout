import {buildShippingQuoteDraft} from "../lib/shipping/quote-builder";
import {autoSeedLabel} from "../lib/shipping/label-recovery";
import {planSeeds} from "../lib/shipping/seed-v2";
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { DEFAULT_SHIPPING_SETTINGS } from "../lib/shipping/config";
import { getShipFromAddress, getShippoQuoteRates, findShippoOrderTransactions } from "../lib/shipping/shippo-provider";
import { getLabelRetryEligibility, hasPurchasedShippingLabels } from "../lib/shipping/label-purchase";
import { prepareLabelRecovery, purchaseLabelRecovery } from "../lib/shipping/label-recovery";
import { handleLabelRecovery } from "../lib/shipping/label-recovery-api";

const id = "00000000-0000-4000-8000-000000000001";
const sender = { name: "BCN Fixture", street1: "501 Fixture Lane", city: "Effort", state: "PA", zip: "18330", country: "US" };
const destination = { name: "Synthetic Recipient", street1: "1 Fixture Way", city: "Boston", state: "MA", zip: "02110", country: "US" };
const settings = { ...DEFAULT_SHIPPING_SETTINGS, shipFromAddress: sender };
const pkg = { packageKey: "packet", packageIndex: 0, lengthIn: 9, widthIn: 6, heightIn: 0.75, weightOz: 1.5 };
function environment(t: any) {
  const old = { ...process.env };
  process.env.SHIPPO_API_TOKEN = "shippo_test_fixture";
  process.env.SHIP_FROM_PHONE = "202-555-0147";
  delete process.env.SHIP_FROM_EMAIL; delete process.env.BCN_SHIP_FROM_EMAIL; delete process.env.BCN_SHIP_FROM_PHONE;
  t.after(() => { for (const k of Object.keys(process.env)) if (!(k in old)) delete process.env[k]; Object.assign(process.env, old); });
}
function fakeDB() {
  const order: any = { id, created_at: "2020-01-01T00:00:00Z", order_status: "new", payment_status: "paid", fulfillment_type: "shipping",
    shipping_provider: "shippo", shipping_method_code: "usps_ground_advantage", label_purchase_status: "failed",
    label_transaction_ids: ["failed-old"], label_urls: [], tracking_numbers: [], label_metadata: { purchases: [{ transactionId: "failed-old", status: "ERROR" }], keep: "history" },
    shippo_rate_ids: ["old-rate"], shippo_shipment_ids: ["old-shipment"], shipping_address: destination,
    package_plan: [pkg], total: 10.63, subtotal: 5, shipping_cost: 5.63, tax: 0, currency: "usd", stripe_payment_intent: "pi_preserved", inventory_deducted_at: "previous" };
  const attempts: any[] = []; const writes: any[] = [];
  const tables: any = { orders: [order], shipping_label_attempts: attempts };
  const db: any = { from(table: string) {
    let mode = "select", patch: any; const filters: Array<(r: any) => boolean> = [];
    const query: any = {
      select() { return query; }, eq(k: string, v: any) { filters.push(r => r[k] === v); return query; },
      in(k: string, v: any[]) { filters.push(r => v.includes(r[k])); return query; },
      lt(k: string, v: string) { filters.push(r => r[k] < v); return query; }, gt(k: string, v: string) { filters.push(r => r[k] > v); return query; },
      update(value: any) { mode = "update"; patch = value; return query; }, insert(value: any) { mode = "insert"; patch = value; return query; },
      maybeSingle() { return Promise.resolve(execute(true)); }, single() { return Promise.resolve(execute(true)); },
      then(resolve: any, reject: any) { return Promise.resolve(execute(false)).then(resolve, reject); }
    };
    function execute(single: boolean) {
      if (mode === "insert") {
        if (attempts.some(r => r.order_id === patch.order_id && ["preparing", "ready", "purchasing", "unknown"].includes(r.status))) return { data: null, error: { code: "23505" } };
        const row = { id: `attempt-${attempts.length}`, expires_at: new Date(Date.now()+900000).toISOString(), ...patch }; tables[table].push(row); return { data: structuredClone(row), error: null };
      }
      const rows = tables[table].filter((r: any) => filters.every(f => f(r)));
      if (mode === "update") { for (const row of rows) Object.assign(row, structuredClone(patch)); writes.push({ table, patch }); }
      return { data: structuredClone(single ? rows[0] ?? null : rows), error: null };
    }
    return query;
  }};
  return { db, order, attempts, writes };
}
function dependencies(overrides: any = {}) {
  return { config: async () => ({ settings, packagePresets: [] }), transactions: async () => [], inspect: async () => [{ shipmentId: "old-shipment", hasEmail: false, hasPhone: false }],
    quote: async () => ({ providerAvailable: true, validationStatus: "validated", validatedAddress: destination, messages: [],
      packageRates: [{ packageKey: "packet", shipmentId: "fresh-shipment", rates: [{ packageKey: "packet", shipmentId: "fresh-shipment", rateId: "fresh-rate", methodCode: "usps_ground_advantage", amountCents: 570, currency: "usd", carrier: "USPS", serviceName: "Ground Advantage", serviceToken: "usps_ground_advantage", estimatedDays: 3 }] }] }),
    purchase: async () => ({ transactionId: "successful-new", rateId: "fresh-rate", status: "SUCCESS", labelUrl: "https://example.test/label.pdf", trackingNumber: "fixture-track", trackingUrl: "https://example.test/tracking", test: true, messages: [] }), ...overrides } as any;
}

test("saved sender address receives configured contacts; invalid contacts fail before provider requests", async t => {
  environment(t);
  assert.equal(getShipFromAddress(settings).email, "orders@basecampnorthpa.com");
  assert.equal(getShipFromAddress(settings).phone, "202-555-0147");
  delete process.env.SHIP_FROM_PHONE;
  let calls = 0; const oldFetch = global.fetch; global.fetch = (async () => { calls++; throw Error("unexpected"); }) as any; t.after(() => { global.fetch = oldFetch; });
  const quote = await getShippoQuoteRates({ settings, destinationAddress: destination, packages: [pkg as any] });
  assert.equal(quote.providerAvailable, false); assert.match(quote.messages.join(), /sender contact/); assert.equal(calls, 0);
  assert.throws(() => getShipFromAddress({ ...settings, shipFromAddress: { ...sender, email: "bad", phone: "12" } }), /valid email.*valid phone/);
});

test("actual shipment request includes sender email and phone and rejects foreign-currency rates", async t => {
  environment(t); const requests: any[] = []; const oldFetch = global.fetch; t.after(() => { global.fetch = oldFetch; });
  global.fetch = (async (url: string, init: any) => {
    requests.push({ url, body: JSON.parse(init.body) });
    return new Response(JSON.stringify(url.endsWith("addresses/") ? { ...destination, object_id: "dest", validation_results: { is_valid: true, is_complete: true } } :
      { object_id: "shipment", rates: [{ object_id: "usd", provider: "USPS", amount: "5.70", currency: "USD", servicelevel: { token: "usps_ground_advantage" } },
        { object_id: "eur", provider: "USPS", amount: "1.00", currency: "EUR", servicelevel: { token: "usps_ground_advantage" } }] }), { status: 200 });
  }) as any;
  const quote = await getShippoQuoteRates({ settings, destinationAddress: destination, packages: [pkg as any] });
  assert.equal(requests[1].body.address_from.email, "orders@basecampnorthpa.com"); assert.equal(requests[1].body.address_from.phone, "202-555-0147");
  assert.equal(quote.packageRates[0].rates.length, 1); assert.equal(quote.packageRates[0].rates[0].rateId, "usd");
});

test("failed transaction IDs allow retry, but partial success and pending purchases remain blocked", () => {
  const { order } = fakeDB(); assert.equal(hasPurchasedShippingLabels(order), false); assert.equal(getLabelRetryEligibility(order).eligible, true);
  assert.equal(getLabelRetryEligibility({ ...order, label_urls: ["existing"] }).eligible, false);
  assert.equal(getLabelRetryEligibility({ ...order, label_metadata: { purchases: [{ status: "SUCCESS" }] } }).eligible, false);
  assert.equal(getLabelRetryEligibility({ ...order, label_purchase_status: "purchasing" }).eligible, false);
  assert.equal(getLabelRetryEligibility({ ...order, payment_status: "unpaid" }).eligible, false);
});

test("preparation creates fresh same-service rates and reuses an unexpired approval without purchasing", async t => {
  environment(t); const { db, attempts, order, writes } = fakeDB(); let quotes = 0;
  const deps = dependencies({ quote: async () => { quotes++; return dependencies().quote(); }, purchase: async () => { throw Error("must not buy"); } });
  const first = await prepareLabelRecovery(db, id, deps); assert.equal(first.existing, false);
  assert.equal((first as any).amountCents, 570); assert.deepEqual((first as any).rateIds, ["fresh-rate"]);
  const again = await prepareLabelRecovery(db, id, deps); assert.equal((again as any).proposalId, (first as any).proposalId); assert.equal(quotes, 1);
  assert.equal(attempts.length, 1); assert.equal(order.label_purchase_status, "failed"); assert.equal(writes.filter(w => w.table === "orders").length, 0);
});

test("provider success is reconciled without a duplicate purchase or financial/inventory changes", async t => {
  environment(t); const { db, order } = fakeDB();
  const result = await prepareLabelRecovery(db, id, dependencies({ transactions: async () => [await dependencies().purchase()], quote: async () => { throw Error("must not quote"); } }));
  assert.equal(result.existing, true); assert.equal(order.label_purchase_status, "purchased"); assert.deepEqual(order.label_urls, ["https://example.test/label.pdf"]);
  assert.equal(order.total, 10.63); assert.equal(order.stripe_payment_intent, "pi_preserved"); assert.equal(order.inventory_deducted_at, "previous");
});

test("exact-price approval and atomic locks prevent duplicate purchases and preserve the old attempt", async t => {
  environment(t); const { db, order, writes } = fakeDB(); let purchases = 0;
  const deps = dependencies({ purchase: async () => { purchases++; await new Promise(resolve => setTimeout(resolve, 5)); return dependencies().purchase(); } });
  const proposal: any = await prepareLabelRecovery(db, id, deps);
  await assert.rejects(purchaseLabelRecovery(db, id, { proposalId: proposal.proposalId, approvedAmountCents: 569 }, deps), /approved cost/);
  const approval = { proposalId: proposal.proposalId, approvedAmountCents: 570 };
  const results = await Promise.allSettled([purchaseLabelRecovery(db, id, approval, deps), purchaseLabelRecovery(db, id, approval, deps)]);
  assert.equal(results.filter(r => r.status === "fulfilled").length, 1); assert.equal(purchases, 1);
  assert.deepEqual(order.label_transaction_ids, ["failed-old", "successful-new"]); assert.equal(order.label_metadata.keep, "history"); assert.equal(order.label_metadata.purchases.length, 2);
  assert.equal(order.total, 10.63); assert.equal(order.shipping_cost, 5.63); assert.equal(order.inventory_deducted_at, "previous");
  assert.ok(writes.every(w => w.table !== "orders" || Object.keys(w.patch).every(k => k.startsWith("label_") || k.startsWith("tracking_"))));
});

test("timeouts quarantine a purchase and never issue an automatic second provider POST", async t => {
  environment(t); const { db, order, attempts } = fakeDB(); let calls = 0;
  const deps = dependencies({ purchase: async () => { calls++; throw Error("timeout with unknown outcome"); } });
  const p: any = await prepareLabelRecovery(db, id, deps);
  await assert.rejects(purchaseLabelRecovery(db, id, { proposalId: p.proposalId, approvedAmountCents: 570 }, deps), /uncertain/);
  assert.equal(attempts[0].status, "unknown"); assert.equal(order.label_purchase_status, "purchasing");
  await assert.rejects(prepareLabelRecovery(db, id, deps), /uncertain|pending/); assert.equal(calls, 1);
});

test("explicit provider ERROR remains retryable with fresh rates, without losing failed receipt history", async t => {
  environment(t); const { db, order, attempts } = fakeDB();
  const deps = dependencies({ purchase: async () => ({ ...await dependencies().purchase(), status: "ERROR", transactionId: "new-error", labelUrl: "", trackingNumber: "" }) });
  const p: any = await prepareLabelRecovery(db, id, deps);
  await assert.rejects(purchaseLabelRecovery(db, id, { proposalId: p.proposalId, approvedAmountCents: 570 }, deps), /not completed/);
  assert.equal(order.label_purchase_status, "failed"); assert.equal(attempts[0].status, "failed");
  assert.equal(order.label_metadata.purchases.length, 2); assert.deepEqual(order.label_transaction_ids, ["failed-old", "new-error"]);
  await prepareLabelRecovery(db, id, deps); assert.equal(attempts.length, 2);
});

test("a sender or order change invalidates an approval before postage can be purchased", async t => {
  environment(t); const { db, order } = fakeDB(); let calls = 0;
  const deps = dependencies({ purchase: async () => { calls++; return dependencies().purchase(); } });
  const p: any = await prepareLabelRecovery(db, id, deps);
  order.shipping_address = { ...destination, zip: "02111" };
  await assert.rejects(purchaseLabelRecovery(db, id, { proposalId: p.proposalId, approvedAmountCents: 570 }, deps), /configuration changed/);
  assert.equal(calls, 0);
});

test("provider history checks include later pages and saved failed transaction IDs", async t => {
  environment(t); const oldFetch = global.fetch; t.after(() => { global.fetch = oldFetch; }); const paths: string[] = [];
  global.fetch = (async (url: string) => {
    paths.push(url);
    const value = url.includes("/transactions/old/") ? { object_id: "old", status: "ERROR", rate: "old-rate" } :
      url.includes("page=1") ? { results: [{ object_id: "other", status: "SUCCESS", metadata: "another-order" }], next: "page2" } :
        { results: [{ object_id: "recovered", status: "SUCCESS", metadata: `bcn_order:${id}`, label_url: "https://example.test/label" }], next: null };
    return new Response(JSON.stringify(value), { status: 200 });
  }) as any;
  const transactions = await findShippoOrderTransactions({ orderId: id, transactionIds: ["old"], rateIds: ["old-rate"] });
  assert.deepEqual(transactions.map(t => t.transactionId), ["old", "recovered"]); assert.equal(paths.length, 3);
});

test("label API requires existing BCN admin authorization before provider or order operations", async () => {
  const response = await handleLabelRecovery(new Request("https://example.test", { method: "POST" }), id, "prepare", {
    client: () => ({}) as any, authorize: async () => ({ error: "Admin session is missing.", status: 401 } as const)
  }); assert.equal(response.status, 401);
});

test("durable recovery ledger has RLS, restricted grants and one active attempt per order", async () => {
  const db = new PGlite();
  await db.exec("create role anon; create role authenticated; create role service_role; create table orders(id uuid primary key); insert into orders values ('00000000-0000-4000-8000-000000000001');");
  await db.exec(readFileSync("supabase/migrations/20261128093000_shipping_label_recovery.sql", "utf8"));
  await db.exec(`insert into shipping_label_attempts(order_id,status) values ('${id}','ready')`);
  await assert.rejects(db.exec(`insert into shipping_label_attempts(order_id,status) values ('${id}','purchasing')`), /unique/);
  const result: any = await db.query("select relrowsecurity from pg_class where oid='shipping_label_attempts'::regclass"); assert.equal(result.rows[0].relrowsecurity, true);
  await db.exec("set role authenticated"); await assert.rejects(db.query("select * from shipping_label_attempts"), /permission denied/); await db.close();
});
test("paid seed webhook replays, competing requests, failed responses, voids and cost holds",async t=>{
  environment(t);
  for (const mode of ["success","failed","uncertain","refunded","economy","expensive","freshHigh","legacy","unpaid"]) {
    const {db,order}=fakeDB();
    const profile={code:"C",approved:true,capacity:2,flatCapacity:2,length:9,width:7,thickness:1,limit:10,tare:1,measuredOz:5,
      packets:[{id:"p",variant:"100",count:2,depth:0.4,economy:false}]};
    const inputs=[{productId:"p",variantKey:"100",shippingEnabled:true,shippingClass:"seed_package",quantity:2,name:"American Persimmon",packedWeightOz:2}];
    if(mode!=="legacy"){
      order.package_plan=planSeeds(inputs as any,[profile as any]).packages;
      order.package_plan[0].seedV2.postageCents=mode==="expensive"?801:570;
    }
    Object.assign(order,{label_metadata:{},label_transaction_ids:[],label_purchase_status:mode==="refunded"?"refunded":"not_started"});
    if(mode==="economy") order.shipping_method_code="economy_seed_untracked";
    if(mode==="unpaid") order.payment_status="unpaid";
    let calls=0;
    const deps=dependencies({config:async()=>({settings:{...settings,shippoMode:"test",automaticLabelPurchase:true,seedProfiles:[profile]}}),
      quote:async()=>{const result=await dependencies().quote();if(mode==="freshHigh") result.packageRates[0].rates[0].amountCents=801;return result;},
      purchase:async()=>{calls++;if(mode==="uncertain") throw Error("timeout");
        const receipt=await dependencies().purchase();return mode==="failed"?{...receipt,status:"ERROR",labelUrl:"",trackingNumber:""}:receipt;}});
    await Promise.allSettled([autoSeedLabel(db,id,deps),autoSeedLabel(db,id,deps)]);
    await autoSeedLabel(db,id,deps);
    assert.equal(calls,["success","failed","uncertain"].includes(mode)?1:0,mode);
    if(mode==="success"){assert.deepEqual(order.tracking_numbers,["fixture-track"]);assert.equal(order.label_metadata.postageCents,570);}
    if(mode==="freshHigh") assert.match(order.label_purchase_error,/8.01/);
  }
});
test("checkout uses one mock USPS quote for the full cart, with no fallback on missing rate",async t=>{
  environment(t);
  const old=global.fetch; t.after(()=>{global.fetch=old;});
  let amount="5.70";
  global.fetch=async url=>new Response(JSON.stringify(String(url).endsWith("addresses/")?
    {...destination,object_id:"dest",validation_results:{is_valid:true,is_complete:true}}:
    {object_id:"s",rates:amount?[{object_id:"r",provider:"USPS",amount,currency:"USD",servicelevel:{token:"usps_ground_advantage"}}]:[]}));
  const input:any={fulfillment:"shipping",destinationAddress:destination,packagePresets:[],
    cart:{subtotalCents:1000,shippingItems:[{shippingClass:"seed_envelope",shippingEnabled:true,productId:"milk",
      quantity:5,packedWeightOz:0.1,name:"Milkweed",allowGroundAdvantage:true,shippingSurchargeCents:100}]},
    settings:{...settings,seedProfiles:[{code:"A",approved:true,capacity:5,flatCapacity:5,length:7,width:4,
      thickness:0.25,limit:3,tare:0.3,flexible:true,uniform:true,mailClass:"letter",
      packets:[{id:"milk",variant:"",depth:0.04,economy:true}]}]}};
  for(const price of ["5.70","8.01"]){
    amount=price;
    const result=await buildShippingQuoteDraft(input);
    assert.deepEqual(result.availableOptions.map(o=>o.amountCents),[price==="5.70"?699:801,299]);
    assert.deepEqual(result.availableOptions[0].shippoRateIds,["r"]);
  }
  amount="";
  await assert.rejects(buildShippingQuoteDraft(input),/review required/);
});
