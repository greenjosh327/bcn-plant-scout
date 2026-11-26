import assert from "node:assert/strict";
import test from "node:test";
import {buildRootMetadata, siteConfig} from "../lib/seo";

test("root metadata publishes the owner-provided Google verification token and retains existing SEO",()=>{
  const metadata=buildRootMetadata();
  assert.equal(metadata.verification?.google,"NJW4KYwF6Rx2nWt9Ji1q9VYbJvIvzlbgaLABSjkdjqg");
  assert.equal(metadata.metadataBase?.href,siteConfig.url+"/");
  assert.deepEqual(metadata.title,{default:siteConfig.defaultTitle,template:siteConfig.titleTemplate});
  assert.equal(metadata.description,siteConfig.defaultDescription);
  assert.equal(metadata.openGraph?.siteName,siteConfig.name);
  assert.ok(metadata.icons);
});
