import assert from "node:assert/strict";
import test from "node:test";
import {buildCanonicalUrl} from "../lib/seo";

test("SEO release uses Shop commerce canonicals while preserving main-site information URLs",()=>{
  for(const path of ["/shipping","/returns","/privacy-policy","/terms","/contact"]){
    assert.equal(buildCanonicalUrl(path),`https://shop.basecampnorthpa.com${path}`);
  }
  assert.equal(buildCanonicalUrl("/shop/product/example"),"https://shop.basecampnorthpa.com/shop/product/example");
  assert.equal(buildCanonicalUrl("/articles/example"),"https://basecampnorthpa.com/articles/example");
});
