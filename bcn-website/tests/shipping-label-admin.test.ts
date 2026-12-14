import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import vm from "node:vm";
import ts from "typescript";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

test("actual Orders UI offers retry for an ERROR transaction and print only for a successful label", () => {
  const actual = createRequire(import.meta.url);
  const requireLocal = (name: string) => actual(name.startsWith("@/") ? path.resolve(name.slice(2)) : name);
  const source = ts.transpileModule(readFileSync("components/admin-catalog-editor.tsx", "utf8"), { compilerOptions: {
    module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true
  }}).outputText;
  const sandboxModule = { exports: {} };
  vm.runInNewContext(source + "\nexports.OrderDetailForTest=OrderDetail;", { module: sandboxModule, exports: sandboxModule.exports, require: requireLocal, process: { env: {} }, console, URL, Date });
  const order: any = { id: "fixture", created_at: "2026-11-27T12:00:00Z", currency: "usd", order_status: "new", payment_status: "paid", subtotal: 5, shipping_cost: 5.63, tax: 0, total: 10.63,
    fulfillment_type: "shipping", shipping_provider: "shippo", shipping_method_code: "usps_ground_advantage", shipping_address: {}, order_items: [], label_purchase_status: "failed", label_transaction_ids: ["failed-id"],
    label_metadata: { purchases: [{ status: "ERROR" }] }, label_urls: [], tracking_numbers: [] };
  const component = (sandboxModule.exports as any).OrderDetailForTest;
  const render = (o: any) => renderToStaticMarkup(React.createElement(component, { order: o, labelPurchasing: false, labelVoiding: false, trackingRefreshing: false, inventoryReturning: false }));
  const seed = { ...order, label_purchase_status:"not_started", label_transaction_ids:[],label_metadata:{},
    package_plan:[{packagePresetCode:"seed_v2_B",seedV2:{postageCents:801}}],shipping_amount_cents:801 };
  assert.match(render(seed), /Review and approve postage/);
  assert.match(render(seed), /Postage exceeds/);
  const economy = render({...seed,shipping_method_code:"economy_seed_untracked",shipping_amount_cents:299});
  assert.match(economy,/Mark Mailed/); assert.match(economy,/Print mailing address|Print Packing Slip/);
  assert.doesNotMatch(economy,/Review and approve postage|Retry Shipping Label/);
  const failed = render(order); assert.match(failed, /Retry Shipping Label/); assert.doesNotMatch(failed, /Print Shipping Label/);
  const purchased = render({ ...order, label_purchase_status: "purchased", label_urls: ["https://example.test/label.pdf"], tracking_numbers: ["fixture"] });
  assert.match(purchased, /Print Shipping Label/); assert.doesNotMatch(purchased, /Retry Shipping Label/);
});
