import assert from 'node:assert/strict';
import {call, origin, setLocale} from './lab.mjs';

export const dashboard = 'editor-probe';
const config = {
  views: [{type: 'sections', max_columns: 4, title: 'Board', path: 'board', sections: [{
    type: 'grid', column_span: 4, cards: [{type: 'tile', entity: 'light.reading'}],
  }]}],
};

export async function initializeNative() {
  const http = await call('http/config');
  const active = http[http.active_config_type];
  assert.ok([8123, Number(new URL(origin).port)].includes(active?.server_port ?? active?.config?.server_port));
  if (http.revert_at) await call('http/config/promote');
  let states = await call('get_states');
  for (let attempt = 0; attempt < 30 && !states.some(state => state.entity_id === 'light.reading'); attempt++) {
    await new Promise(resolve => setTimeout(resolve, 150));
    states = await call('get_states');
  }
  const light = states.find(state => state.entity_id === 'light.reading');
  assert.equal(light?.state, 'on');
  assert.equal(light.attributes.brightness, 140);
  assert.equal(states.find(state => state.entity_id === 'sensor.power')?.state, '21.5');

  const dashboards = await call('lovelace/dashboards/list');
  if (!dashboards.some(item => item.url_path === dashboard)) {
    await call('lovelace/dashboards/create', {url_path: dashboard, title: 'Editor Probe', show_in_sidebar: false});
  }
  await resetBoard();
}

export async function resetBoard() {
  await call('lovelace/config/save', {url_path: dashboard, config});
}

async function setArea(entityId, name) {
  const areas = await call('config/area_registry/list');
  const area = areas.find(item => item.name === name) ?? await call('config/area_registry/create', {name});
  await call('config/entity_registry/update', {entity_id: entityId, area_id: area.area_id});
}

export async function nativeLocale(locale) {
  const copy = locale === 'es' ? ['Luz de lectura', 'Despacho', 'Medidor de potencia', 'Cocina'] :
    ['Reading light', 'Study', 'Power meter', 'Kitchen'];
  await setLocale(locale, await call('frontend/get_user_data', {key: 'language'}));
  await setArea('light.reading', copy[1]);
  await setArea('sensor.power', copy[3]);
  for (const [id, name] of [['light.reading', copy[0]], ['sensor.power', copy[2]]]) {
    await call('config/entity_registry/update', {entity_id: id, name});
    const changed = await call('config/entity_registry/get', {entity_id: id});
    assert.equal(changed.name, name);
  }
}
