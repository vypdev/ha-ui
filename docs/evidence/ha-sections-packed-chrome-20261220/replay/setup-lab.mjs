import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {readFile, writeFile} from 'node:fs/promises';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const port = (await readFile(join(root,'port'),'utf8')).trim();
assert.match(port,/^[0-9]+$/);
const origin = 'http://127.0.0.1:' + port;
const clientId = origin + '/';
const post = (path, body, bearer) => fetch(origin + path, {method:'POST',
  headers:{'content-type': 'application/json', ...(bearer ? {authorization:'Bearer '+bearer} : {})}, body:JSON.stringify(body)});
const sessionPath = join(root,'session.json');
async function checked(response, step) {
  assert.ok(response.ok, `${step} HTTP ${response.status}`);
  return response.json();
}
async function status() {
  const response = await fetch(origin + '/api/onboarding').catch(() => null);
  if (!response?.ok) return null;
  return response.json();
}
const steps = await status();
assert.ok(steps, 'The disposable Core server has not reached onboarding.');
let session;
if (steps.find(step => step.step === 'user')?.done) {
  session = JSON.parse(await readFile(sessionPath,'utf8'));
  if (Date.now() >= session.expires - 60_000) {
    const refreshed = await checked(await fetch(origin + '/auth/token', {method:'POST',
      body:new URLSearchParams({grant_type:'refresh_token',refresh_token:session.refresh_token,client_id:clientId})}), 'refresh');
    session = {...session,...refreshed,expires:Date.now()+1000*refreshed.expires_in};
    await writeFile(sessionPath,JSON.stringify(session),{mode:0o600});
  }
} else {
  const user = await checked(await post('/api/onboarding/users',{
    name:'Reference Operator',username:'rtl_fixture_operator',
    password:randomBytes(24).toString('base64url'),client_id:clientId,language:'en',
  }), 'user onboarding');
  const response = await fetch(origin + '/auth/token',{method:'POST',
    body:new URLSearchParams({grant_type:'authorization_code',code:user.auth_code,client_id:clientId})});
  const data = await checked(response,'onboarding token');
  session = {...data,hassUrl:origin,clientId,expires:Date.now()+1000*data.expires_in};
  await writeFile(sessionPath,JSON.stringify(session),{mode:0o600});
}
for(const step of ['core_config','integration','analytics']){
  const current=await status();
  if(current?.find(record=>record.step===step)?.done) continue;
  const body=step==='integration' ? {client_id:clientId,redirect_uri:origin+'/'} : {};
  await checked(await post('/api/onboarding/'+step,body,session.access_token),step);
}
const response=await fetch(origin+'/api/config',{headers:{authorization:'Bearer '+session.access_token}});
const configuration=await checked(response,'Core config');
assert.equal(configuration.version,'2026.12.2');
console.log(JSON.stringify({version:configuration.version,onboarded:true}));
