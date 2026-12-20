import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';

export const root = dirname(fileURLToPath(import.meta.url));
export const session = JSON.parse(await readFile(join(root,'session.json'),'utf8'));
export const origin = session.hassUrl;
assert.match(origin, /^http:\/\/127\.0\.0\.1:[0-9]+$/);
const socket = new WebSocket(origin.replace(/^http:/,'ws:') + '/api/websocket');
let serial = 0;
const pending = new Map();
const connected = new Promise((resolve,reject) => {
  const timer = setTimeout(() => reject(new Error('Local registry connection timeout')),15000);
  socket.addEventListener('error', () => reject(new Error('Local registry connection failed')), {once:true});
  socket.addEventListener('message', event => {
    const message = JSON.parse(event.data);
    if(message.type === 'auth_required') socket.send(JSON.stringify({type:'auth',access_token:session.access_token}));
    if(message.type === 'auth_invalid') reject(new Error('Local registry rejected the disposable session'));
    if(message.type === 'auth_ok'){clearTimeout(timer);resolve();}
    if(message.type === 'result') pending.get(message.id)?.(message);
  });
});
await connected;
export function call(type, fields={}) {
  return new Promise((resolve,reject) => {
    const id = ++serial;
    const timeout = setTimeout(() => reject(new Error(type+' timeout')),15000);
    pending.set(id,message => {
      clearTimeout(timeout);
      pending.delete(id);
      if(message.success) resolve(message.result);
      else reject(new Error(type+' '+message.error?.code));
    });
    socket.send(JSON.stringify({id,type,...fields}));
  });
}
export function closeLab(){socket.close();}
export async function setLocale(language,saved) {
  await call('frontend/set_user_data',{key:'language',value:{...saved.value,language}});
  assert.equal((await call('frontend/get_user_data',{key:'language'})).value.language,language);
}
export function initPage(page,theme) {
  return page.addInitScript(({origin,session,theme}) => {
    if(window !== window.top || location.origin !== origin) return;
    localStorage.setItem('hassTokens',JSON.stringify(session));
    localStorage.setItem('selectedTheme',JSON.stringify({theme:'default',dark:theme==='dark'}));
  },{origin,session,theme});
}
