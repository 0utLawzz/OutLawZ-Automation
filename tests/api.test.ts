import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { createApiApp } from '../src/server/app.ts';
import adapter from '../api/router.ts';

let root = '', base = '', adapterBase = '';
const app = createServer(createApiApp());
const routed = createServer(adapter);
before(async () => {
  root = await mkdtemp(path.join(os.tmpdir(), 'outlawz-api-test-'));
  Object.assign(process.env, { VERCEL: '0', UPLOAD_STORAGE: 'local', UPLOAD_DIR: root,
    SMTP_HOST: '', SMTP_USER: '', SMTP_PASS: '', GITHUB_WEBHOOK_SECRET: '' });
  app.listen(0, '127.0.0.1'); await once(app, 'listening');
  routed.listen(0, '127.0.0.1'); await once(routed,'listening');
  base = 'http://127.0.0.1:' + (app.address() as any).port;
  adapterBase = 'http://127.0.0.1:' + (routed.address() as any).port;
});
after(async () => {
  await Promise.all([new Promise<void>(r=>app.close(()=>r())), new Promise<void>(r=>routed.close(()=>r()))]);
  if (root) await rm(root, { recursive: true, force: true });
});
test('health endpoint returns JSON', async () => {
  const r=await fetch(base+'/api/health');
  assert.equal(r.status,200); assert.equal((await r.json()).status,'ok');
});
test('unknown API route never returns SPA HTML', async () => {
  const r=await fetch(base+'/api/not-a-real-route');
  assert.equal(r.status,404); assert.match(r.headers.get('content-type')||'',/application\/json/);
});
test('admin and media mutations require authentication', async () => {
  for(const [method,endpoint] of [['GET','/api/admin/me'],['GET','/api/admin/github/status'],['POST','/api/admin/media/upload'],['DELETE','/api/admin/media/file/media_00000000-0000-0000-0000-000000000000.jpg']] as const) {
    assert.equal((await fetch(base+endpoint,{method})).status,401);
  }
});
test('unconfigured webhook refuses events', async () => {
  const r=await fetch(base+'/api/github/webhook',{method:'POST',headers:{'content-type':'application/json'},body:'{}'});
  assert.equal(r.status,503);
});
test('GitHub webhook verifies exact raw bytes not reserialized JSON', async () => {
  process.env.GITHUB_WEBHOOK_SECRET='test-only-secret';
  const body='{ "repository": { "full_name": "fixture/test" } }\n';
  const sig='sha256='+crypto.createHmac('sha256',process.env.GITHUB_WEBHOOK_SECRET).update(body).digest('hex');
  const r=await fetch(base+'/api/github/webhook',{method:'POST',headers:{'content-type':'application/json','x-hub-signature-256':sig},body});
  assert.equal(r.status,200);
  const bad=await fetch(base+'/api/github/webhook',{method:'POST',headers:{'content-type':'application/json','x-hub-signature-256':sig},body:'{}'});
  assert.equal(bad.status,401);
  process.env.GITHUB_WEBHOOK_SECRET='';
});
test('inquiry validation is honest and does not send email without SMTP', async () => {
  const data={fullName:'Fixture Test',email:'fixture@example.invalid',description:'A test description only.'};
  const r=await fetch(base+'/api/inquiries/notify',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(data)});
  assert.equal(r.status,200); assert.equal((await r.json()).delivered,false);
  const spam=await fetch(base+'/api/inquiries/notify',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({...data,websiteHoneypot:'spam'})});
  assert.equal(spam.status,400);
});
test('inquiry file is stored privately and cannot be downloaded anonymously', async () => {
  const form=new FormData(); form.append('attachment',new Blob(['private fixture'],{type:'text/plain'}),'fixture.txt');
  const r=await fetch(base+'/api/uploads/inquiry',{method:'POST',body:form});
  assert.equal(r.status,201);const info=await r.json();
  assert.match(info.url,/^\/api\/admin\/inquiries\/file\//);
  assert.equal((await fetch(base+info.url)).status,401);
  assert.equal((await fetch(base+'/uploads/'+info.filename)).status,404);
});
test('Vercel routing adapter preserves real API paths and validation', async () => {
  const health=await fetch(adapterBase+'/api/router?__outlawz_route=%2Fapi%2Fhealth');
  assert.equal(health.status,200);assert.equal((await health.json()).status,'ok');
  assert.equal((await fetch(adapterBase+'/api/router?__outlawz_route=%2Fapi%2Fadmin%2Fme')).status,401);
  assert.equal((await fetch(adapterBase+'/api/router?__outlawz_route=%2Fadmin')).status,404);
});
test('SEO routes accessible through hosted adapter', async () => {
  const r=await fetch(adapterBase+'/api/router?__outlawz_route=%2Frobots.txt');
  assert.equal(r.status,200);assert.match(await r.text(),/Disallow: \/admin/);
});
