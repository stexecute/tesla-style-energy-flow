import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = fs.readFileSync(path.join(root, 'dist/tesla-style-energy-flow.js'), 'utf8');
const elements = new Map();
class ElementStub {
  attachShadow() {
    this.shadowRoot = { innerHTML: '', querySelector: () => null, querySelectorAll: () => [] };
  }
  dispatchEvent() {}
}
vm.runInNewContext(source, {
  HTMLElement: ElementStub,
  CustomEvent: class { constructor(type, init) { this.type = type; Object.assign(this, init); } },
  customElements: { get: (name) => elements.get(name), define: (name, ctor) => elements.set(name, ctor) },
  window: {}, document: { documentElement: { lang: 'en' } }, navigator: { language: 'en' }, console
});
const Card = elements.get('tesla-style-energy-flow');
const Editor = elements.get('tesla-style-energy-flow-editor');
const base = '/local/community/tesla-style-energy-flow/backgrounds';
const make = (config) => { const card = new Card(); card.setConfig({ language: 'en', ...config }); return card; };

// A config without scene_style is an existing dashboard: it keeps the
// original house, its wires, its node spots, and the 600×460 frame.
const classic = make({});
assert.equal(classic._config.scene_style, 'classic');
assert.equal(classic._config.scene_frame_height, 460);
assert.equal(classic._defaultBackgroundMap().day_clear_idle, `${base}/scene_day_clear_idle.png`);
assert.equal(classic._sceneFlowPathMap()['scene_day_clear_idle.png']['line-battery-load'],
  'M 310 348 Q 353 339 352 338');
assert.match(classic.shadowRoot.innerHTML, /id="solar-node-group"[^>]*transform="translate\(286, 155\)"/);
assert.match(classic.shadowRoot.innerHTML, /id="battery-node-group"[^>]*transform="translate\(314, 330\)"/);
// Stock wires are stored device → junction and turned so point 0 is the junction.
const idle = classic._resolveScenePathProfile('scene_day_clear_idle.png');
assert.equal(idle['line-solar-load'], 'M 352 338 L 352 338 L 351 292');
assert.equal(idle['line-junction-home-load'], 'M 354 338 Q 386 330 408 324');
// Each classic picture has its own camera.
const dual = classic._resolveScenePathProfile('scene_day_clear_dual_charging.png');
assert.equal(dual['line-junction-home-load'], 'M 401 338 Q 428 332 456 325');
assert.match(dual['line-solar-load'], /^M 401 337 /);
// The solar wire always stops at the junction.
for (const scene of ['scene_day_rain_charging.png', 'scene_night_clear_charging.png']) {
  const profile = classic._resolveScenePathProfile(scene);
  const home = profile['line-junction-home-load'].match(/^M (\d+) (\d+)/);
  const solar = profile['line-solar-load'].match(/^M (\d+) (\d+)/);
  assert.ok(Math.hypot(home[1] - solar[1], home[2] - solar[2]) < 6, `${scene} solar wire starts at the junction`);
}
// One dragged wire must not throw away the scene's other stock wires.
const edited = make({ scene_path_map: { 'scene_day_clear_dual_charging.png': { 'line-wallbox-ev': 'M 1 2 L 3 4' } } });
const editedDual = edited._resolveScenePathProfile('scene_day_clear_dual_charging.png');
assert.equal(editedDual['line-wallbox-ev'], 'M 1 2 L 3 4');
assert.equal(editedDual['line-junction-home-load'], 'M 401 338 Q 428 332 456 325');
// A hand-written solar wire from an older config (panel → junction) is turned round.
const legacy = make({ scene_path_map: { 'scene_day_clear_idle.png': { 'line-solar-load': 'M 300 250 L 352 338' } } });
assert.equal(legacy._resolveScenePathProfile('scene_day_clear_idle.png')['line-solar-load'], 'M 352 338 L 300 250');

// Classic ships separate heat-pump renders and draws the outdoor unit sprite.
const classicHp = make({ entities: { heat_pump_power: 'sensor.hp' } });
assert.equal(classicHp._defaultBackgroundMap().night_rain_idle, `${base}/scene_night_rain_idle_heat_pump.png`);
assert.deepEqual({ ...classicHp._sceneFlowComponentMap()['scene_day_clear_idle.png']['heat-pump-label'] }, { x: 80, y: -38 });
assert.match(classicHp._resolveScenePathProfile('scene_day_clear_idle.png')['line-heat-pump'], /^M 352 345 /);

// scene_style: photoreal switches artwork folder, wires, node spots, and frame.
const photo = make({ scene_style: 'photoreal' });
assert.equal(photo._config.scene_frame_height, 450);
assert.equal(photo._defaultBackgroundMap().day_clear_idle, `${base}/photoreal/scene_day_clear_idle.png`);
assert.equal(photo._resolveScenePathProfile('scene_day_clear_idle.png')['line-solar-load'], 'M 426 322 L 392 200');
assert.match(photo.shadowRoot.innerHTML, /id="solar-node-group"[^>]*transform="translate\(392, 200\)"/);
const photoHp = make({ scene_style: 'photoreal', entities: { heat_pump_power: 'sensor.hp' } });
assert.equal(photoHp._defaultBackgroundMap().day_clear_idle, `${base}/photoreal/scene_day_clear_idle.png`,
  'the photoreal pictures already show the heat pump');
// A stock `background:` URL follows the style; a custom one is left alone.
const fixed = make({ scene_style: 'photoreal', dynamic_background: false, background: `${base}/scene_day_rain_idle.png` });
assert.equal(fixed._resolveBackground(false), `${base}/photoreal/scene_day_rain_idle.png`);
const custom = make({ scene_style: 'photoreal', dynamic_background: false, background: '/local/my-house.png' });
assert.equal(custom._resolveBackground(false), '/local/my-house.png');
assert.equal(make({ scene_style: 'nonsense' })._defaultBackgroundMap().day_clear_idle, `${base}/scene_day_clear_idle.png`,
  'unknown values fall back to classic');

// The editor saves every default into the YAML, so the other style's stock
// wires and frame height must not stick after a switch.
const saved = JSON.parse(JSON.stringify(classic._config));
const switched = make({ ...saved, scene_style: 'photoreal' });
assert.equal(switched._resolveScenePathProfile('scene_day_clear_idle.png')['line-battery-load'], 'M 426 322 L 390 328');
const editor = new Editor();
editor.setConfig({ language: 'en' });
assert.equal(editor._config.scene_style, 'classic');
editor._applyEditorValue('scene_style', 'photoreal');
assert.equal(editor._config.scene_frame_height, 450);
assert.equal(editor._config.paths.line_solar_load, 'M 392 200 L 426 322');
assert.match(editor._positionPreviewBackground('scene_day_clear_idle.png'), /photoreal\/scene_day_clear_idle\.png$/);
editor._applyEditorValue('scene_style', 'classic');
assert.equal(editor._config.scene_frame_height, 460);
assert.equal(editor._config.paths.line_solar_load, 'M 351 292 L 352 338 L 352 338');
assert.match(editor._positionPreviewBackground('scene_day_clear_idle.png'), /backgrounds\/scene_day_clear_idle\.png$/);

// Both artwork sets ship with the card.
for (const file of fs.readdirSync(path.join(root, 'dist/backgrounds/photoreal'))) {
  assert.ok(fs.existsSync(path.join(root, 'dist/backgrounds', file)), `${file} exists in both styles`);
}
console.log('# scene style tests passed');
