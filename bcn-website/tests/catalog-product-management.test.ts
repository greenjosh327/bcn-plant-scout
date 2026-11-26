import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile, readdir } from 'node:fs/promises';
import { manageCatalogProduct } from '../lib/catalog-product-management';
import { requireAdmin, type SupabaseServiceClient } from '../lib/admin-api';
import { openSecret, sealSecret } from '../lib/security/sealed-secrets';
import { createCipheriv } from 'node:crypto';

function fixture(options: {blocked?: boolean; rpcError?: boolean; deleteError?: string; admin?: boolean} = {}) {
  const writes: unknown[] = [];
  const client = {
    auth: {getUser: async () => ({data:{user:{id:'admin'}},error:null})},
    rpc: async () => ({data:{productId:'p',name:'Product',active:true,canDelete:!options.blocked,blockers:options.blocked?[{code:'orders',count:1,message:'Customer orders reference this product.'}]:[]},error:options.rpcError?{message:'missing function'}:null}),
    from(table: string) {
      let action = 'read';
      const chain = {
        update(value:unknown) {action='update';writes.push({table,value});return chain;},
        delete() {action='delete';writes.push({table,action});return chain;},
        eq() {return chain;}, select() {return chain;},
        async maybeSingle() {return table==='bcn_admins'?{data:options.admin===false?null:{user_id:'admin'},error:null}:{data:{id:'p',active:false},error:action==='delete'&&options.deleteError?{code:options.deleteError}:null};}
      };return chain;
    }
  } as unknown as SupabaseServiceClient;
  return {writes, dependencies:{getClient:()=>client,authorize:requireAdmin}};
}
function request(method:string, body?:unknown, authenticated=true) {return new Request('https://example.test/api/admin/products/p',{method,headers:authenticated?{Authorization:'Bearer test'}:{},body:body===undefined?undefined:JSON.stringify(body)});}

test('product management rejects missing sessions and non-admin accounts before writes', async()=>{
  for(const admin of [true,false]) {
    const f=fixture({admin});const result=await manageCatalogProduct(request('DELETE',{confirmation:'p'},!admin), 'p',f.dependencies);
    assert.equal(result.status,admin?401:403);assert.deepEqual(f.writes,[]);
  }
});
test('deletion fails closed when migration is absent or dependencies protect history',async()=>{
  for(const options of [{rpcError:true},{blocked:true}]) {
    const f=fixture(options);const response=await manageCatalogProduct(request('DELETE',{confirmation:'p'}),'p',f.dependencies);
    assert.equal(response.status,options.rpcError?503:409);assert.deepEqual(f.writes,[]);
  }
});
test('eligible deletion requires exact confirmation and handles concurrent dependencies',async()=>{
  const f=fixture();assert.equal((await manageCatalogProduct(request('DELETE',{confirmation:'wrong'}),'p',f.dependencies)).status,400);assert.deepEqual(f.writes,[]);
  const success=await manageCatalogProduct(request('DELETE',{confirmation:'p'}),'p',f.dependencies);
  assert.equal(success.status,200);assert.deepEqual(await success.json(),{deletedProductId:'p',photoFilesRetained:true});
  const raced=fixture({deleteError:'23503'});assert.equal((await manageCatalogProduct(request('DELETE',{confirmation:'p'}),'p',raced.dependencies)).status,409);
});
test('archive only changes active state and remains available when history blocks deletion',async()=>{
  const f=fixture({blocked:true,rpcError:true});const response=await manageCatalogProduct(request('PATCH',{action:'archive'}),'p',f.dependencies);
  assert.equal(response.status,200);assert.deepEqual(f.writes,[{table:'products',value:{active:false}}]);
});
test('retired routes, navigation, configuration and runtime network clients cannot reach Etsy',async()=>{
  for(const dir of ['../app/api/admin/etsy','../app/admin/etsy','../lib/etsy']) await assert.rejects(readdir(new URL(dir,import.meta.url)),/ENOENT/);
  for(const file of ['../components/admin-catalog-editor.tsx','../../App.tsx','../../web-dashboard/src/main.js','../../web-dashboard/public/support/index.html','../.env.example']) assert.doesNotMatch(await readFile(new URL(file,import.meta.url),'utf8'),/etsy/i,file);
  async function scan(dir:URL):Promise<void> {for(const entry of await readdir(dir,{withFileTypes:true})) {const next=new URL(entry.name+(entry.isDirectory()?'/':''),dir);if(entry.isDirectory()) await scan(next);else if(/\.(?:ts|tsx)$/.test(entry.name)) assert.doesNotMatch(await readFile(next,'utf8'),/api\.etsy\.com|openapi\.etsy\.com|ETSY_|["'].*\/etsy(?:\/|["'])/i,next.pathname);}}
  await scan(new URL('../app/',import.meta.url));await scan(new URL('../lib/',import.meta.url));
});
test('independent Google credential encryption opens the preexisting v1 format',()=>{
  const key=Buffer.alloc(32,7),iv=Buffer.alloc(12,3);const cipher=createCipheriv('aes-256-gcm',key,iv);
  const encrypted=Buffer.concat([cipher.update('existing-google-token','utf8'),cipher.final()]);
  const legacy=['v1',iv.toString('base64url'),cipher.getAuthTag().toString('base64url'),encrypted.toString('base64url')].join('.');
  assert.equal(openSecret(legacy,key.toString('base64')),'existing-google-token');
  const sealed=sealSecret('new-token',key.toString('base64'));assert.equal(openSecret(sealed,key.toString('base64')),'new-token');
  assert.throws(()=>openSecret(sealed,Buffer.alloc(32,8).toString('base64')));
});
