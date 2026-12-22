import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const source = fs.readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../dist/tesla-style-energy-flow.js'), 'utf8');
const elements = new Map();
class ElementStub {
  attachShadow() {
    this.shadowRoot = { innerHTML: '', querySelector: () => null, querySelectorAll: () => [] };
  }
}
vm.runInNewContext(source, {
  HTMLElement: ElementStub,
  customElements: { get: (name) => elements.get(name), define: (name, ctor) => elements.set(name, ctor) },
  window: {}, document: { documentElement: { lang: 'en' } }, navigator: { language: 'en' }, console
});

const Card = elements.get('tesla-style-energy-flow');
const stock = {
  language: 'en',
  entities: {
    solar_power: 'sensor.solar',
    grid_power: 'sensor.grid',
    battery_power: 'sensor.battery',
    load_power: 'sensor.home',
    heat_pump_power: 'sensor.heat',
    weather: 'weather.home',
    sun: 'sun.sun'
  }
};

const card = new Card();
card.setConfig(stock);
assert.equal(card._config.scene_style, 'classic');
assert.equal(card._config.background_asset_base, '/local/community/tesla-style-energy-flow/backgrounds');
assert.match(card.shadowRoot.innerHTML, /viewBox="0 0 600 460"/);
assert.match(card.shadowRoot.innerHTML, /scene_day_clear_idle_heat_pump\.png/);
assert.doesNotMatch(card.shadowRoot.innerHTML, /\/photoreal\//);
assert.equal(card._initialPathProfile()['line-solar-load'], 'M 346 287 Q 349 289 351 295 L 352 338');
assert.match(card.shadowRoot.innerHTML, /id="line-solar-grid"/);
assert.match(card.shadowRoot.innerHTML, /id="line-wallbox-ev2"/);
assert.match(card.shadowRoot.innerHTML, /id="line-heat-pump"/);
assert.match(card.shadowRoot.innerHTML, /data-layout-extras="off"/);
assert.match(card.shadowRoot.innerHTML, /\.flow-line \{[\s\S]*opacity: 0;/);
assert.match(card.shadowRoot.innerHTML, /\.flow-trail-group\.active\.flow-solar \{ color: #ffe066; \}/);
assert.match(card.shadowRoot.innerHTML, /\.flow-node\.inactive \.flow-label,[\s\S]*opacity: 0\.45;/);
assert.equal(card._resolveNodeAction('solar', 'tap').action, 'none');
assert.doesNotMatch(card.shadowRoot.innerHTML, /id="scene-overlay-/);

// v0.40 saved these keys. v0.40.1 ignores them, so an upgrade must keep the
// original house, the 460 window, and the classic solar wire.
const leftover = new Card();
leftover.setConfig({
  ...stock,
  scene_style: 'photoreal',
  scene_frame_height: 450,
  scene_pad_top: 20,
  wire_colors: { solar: '#333333', battery: '#222222', grid: '#555555', home: '#111111', vehicle: '#444444', heat_pump: '#666666' },
  show_heat_pump_icon: false,
  inactive_label_opacity: 0.9,
  node_actions: { solar: { tap_action: { action: 'more-info', entity: 'sensor.solar' } } },
  scene_overlays: [{ id: 'water-tank', entity: 'sensor.tank', x: 10, y: 10, width: 20, height: 20 }],
  background: '/local/community/tesla-style-energy-flow/backgrounds/scene_day_clear_idle.png',
  background_asset_base: '/local/community/tesla-style-energy-flow/backgrounds',
  paths: {
    line_solar_load: 'M 392 200 L 426 322',
    line_grid_load: 'M 530 362 Q 480 348 426 322',
    line_battery_load: 'M 390 328 L 426 322'
  }
});
assert.equal(leftover._config.scene_style, 'classic');
assert.match(leftover._computeBackground(false, false, 'sunny'), /\/backgrounds\/scene_day_clear_idle_heat_pump\.png$/);
assert.doesNotMatch(leftover._computeBackground(false, false, 'sunny'), /photoreal/);
assert.match(leftover.shadowRoot.innerHTML, /viewBox="0 0 600 460"/);
assert.equal(leftover._initialPathProfile()['line-solar-load'], 'M 346 287 Q 349 289 351 295 L 352 338');
assert.match(leftover.shadowRoot.innerHTML, /data-layout-extras="off"/);
assert.doesNotMatch(leftover.shadowRoot.innerHTML, /scene-overlay-water-tank/);
assert.equal(leftover._resolveNodeAction('solar', 'tap').action, 'none');
assert.match(leftover.shadowRoot.innerHTML, /--wire-solar:#/);
assert.doesNotMatch(leftover.shadowRoot.innerHTML, /--wire-solar:#333333/);

const extras = new Card();
extras.setConfig({
  ...stock,
  layout_extras: true,
  scene_frame_height: 400,
  scene_pad_top: 12,
  wire_colors: { solar: '#123456' },
  node_actions: { solar: { tap_action: { action: 'more-info', entity: 'sensor.solar' } } },
  scene_overlays: [{ id: 'water-tank', entity: 'sensor.tank', x: 10, y: 10, width: 20, height: 20, image: '/local/tank.png' }]
});
assert.match(extras.shadowRoot.innerHTML, /viewBox="0 0 600 400"/);
assert.match(extras.shadowRoot.innerHTML, /data-layout-extras="on"/);
assert.match(extras.shadowRoot.innerHTML, /--wire-solar:#123456/);
assert.match(extras.shadowRoot.innerHTML, /scene-overlay-water-tank/);
assert.equal(extras._resolveNodeAction('solar', 'tap').action, 'more-info');

const sample = new Card();
sample.setConfig({
  language: 'en',
  background_asset_base: '/local/community/tesla-style-energy-flow/backgrounds/photoreal',
  background: '/local/community/tesla-style-energy-flow/backgrounds/photoreal/scene_day_clear_idle.png'
});
assert.equal(sample._config.scene_style, 'photoreal');
assert.match(sample._defaultBackgroundMap().day_clear_idle, /\/backgrounds\/photoreal\/scene_day_clear_idle\.png$/);
assert.equal(sample._initialPathProfile()['line-solar-load'], 'M 426 322 L 392 200');
assert.match(sample.shadowRoot.innerHTML, /viewBox="0 0 600 450"/);
assert.match(sample.shadowRoot.innerHTML, /data-layout-extras="off"/);
assert.match(sample.shadowRoot.innerHTML, /\.flow-line \{[\s\S]*opacity: 0;/);
assert.match(sample.shadowRoot.innerHTML, /\.flow-trail-group\.active\.flow-solar \{ color: #ffe066; \}/);
assert.doesNotMatch(sample.shadowRoot.innerHTML, /\n\s*\.flow-line\.active\.flow-solar \{ stroke: var\(--wire-solar\); \}/);
assert.match(sample.shadowRoot.innerHTML, /\.wrap\[data-layout-extras="on"\] \.flow-trail-group\.active\.flow-solar \{ color: var\(--wire-solar\); \}/);

const custom = new Card();
custom.setConfig({
  language: 'en',
  dynamic_background: false,
  background: '/local/my-house/day.png',
  background_asset_base: '/local/my-house',
  background_map: { day_clear_idle: '/local/my-house/idle.png' }
});
assert.equal(custom._resolveBackground(false), '/local/my-house/day.png');
custom.setConfig({
  language: 'en',
  background_map: { day_clear_idle: '/local/my-house/idle.png' },
  entities: { weather: 'weather.home', sun: 'sun.sun' }
});
custom._hass = { states: { 'sun.sun': { state: 'above_horizon' }, 'weather.home': { state: 'sunny' } } };
assert.equal(custom._computeBackground(false, false, 'sunny'), '/local/my-house/idle.png');
