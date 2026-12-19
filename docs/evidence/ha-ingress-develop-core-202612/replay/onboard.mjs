import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {writeFile} from 'node:fs/promises';
const port = process.env.HA_UI_LAB_PORT ?? '';
assert.match(port, /^127\.0\.0\.1:[1-9][0-9]{3,4}$/u);
const origin = 'http://' + port;
const clientId = origin + '/';
const login = {username: 'reference', password: randomBytes(24).toString('hex')};
async function request(path, {body, token} = {}) {
  const headers = token ? {authorization: 'Bearer '+token} : {};
  if (body && !(body instanceof URLSearchParams)) {
    headers['content-type'] = 'application/json';
    body = JSON.stringify(body);
  }
  const response = await fetch(origin+path, {headers, body, method: body === undefined ? 'GET' : 'POST', redirect:'error', signal:AbortSignal.timeout(90000)});
  assert.equal(response.status, 200, path);
  return response.json();
}
const started = await request('/api/onboarding');
assert.ok(started.every(step => !step.done), 'only onboard the fresh disposable VM');
assert.equal((await request('/api/onboarding/installation_type')).installation_type, 'Home Assistant OS');
await writeFile(new URL('../native-login.json', import.meta.url), JSON.stringify(login), {mode:0o600,flag:'wx'});
const {auth_code:code} = await request('/api/onboarding/users', {body:{name:'HA UI Lab Reference', ...login, client_id:clientId, language:'en'}});
const exchange = code => request('/auth/token', {body:new URLSearchParams({grant_type:'authorization_code',code,client_id:clientId})});
const initial = await exchange(code);
assert.ok(initial.access_token);
const token = initial.access_token;
await request('/api/onboarding/core_config', {token,body:{}});
await request('/api/onboarding/analytics', {token,body:{}});
const integration = await request('/api/onboarding/integration', {token,body:{client_id:clientId,redirect_uri:clientId}});
const session = await exchange(integration.auth_code);
assert.ok(session.refresh_token);
const config = await request('/api/config',{token:session.access_token});
assert.ok(config.components.includes('hassio'), 'Core has a Supervisor connection');
await writeFile(new URL('../native-auth.json', import.meta.url), JSON.stringify({...session,clientId,hassUrl:origin,expires:Date.now()+session.expires_in*1000}), {mode:0o600,flag:'wx'});
console.log(JSON.stringify({core:config.version,platform:'Home Assistant OS',supervisorConnected:true,steps:(await request('/api/onboarding')).filter(step=>step.done).map(step=>step.step)}));
