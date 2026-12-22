import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = fs.readFileSync(path.join(root, 'dist/tesla-style-energy-flow.js'), 'utf8');

function load(file = path.join(root, 'dist/tesla-style-energy-flow.js')) {
  const elements = new Map();
  class ElementStub {
    attachShadow() {
      this.shadowRoot = { innerHTML: '', querySelector: () => null, querySelectorAll: () => [] };
    }
  }
  vm.runInNewContext(fs.readFileSync(file, 'utf8'), {
    HTMLElement: ElementStub,
    customElements: { get: (name) => elements.get(name), define: (name, ctor) => elements.set(name, ctor) },
    window: { customCards: [] },
    document: { documentElement: { lang: 'en' } },
    navigator: { language: 'en' },
    console
  });
  return elements;
}

const elements = load();
const Card = elements.get('tesla-style-energy-flow');
const Editor = elements.get('tesla-style-energy-flow-editor');
assert.ok(Card, 'card element is registered');
assert.ok(Editor, 'editor element is registered');
assert.ok(elements.get('flexit-tesla-style-energy-flow'), 'flexit alias stays registered');
assert.ok(elements.get('benjamin-energy-flow'), 'benjamin alias stays registered');

const W = (value, unit = 'W') => ({ state: String(value), attributes: { unit_of_measurement: unit } });
const stockEntities = {
  solar_power: 'sensor.solar',
  grid_power: 'sensor.grid',
  battery_power: 'sensor.battery',
  battery_level: 'sensor.soc',
  load_power: 'sensor.home',
  heat_pump_power: 'sensor.heat',
  weather: 'weather.home',
  sun: 'sun.sun'
};

function hass(values = {}) {
  return {
    language: 'en',
    states: {
      'sensor.solar': W(values.solar ?? 0),
      'sensor.grid': W(values.grid ?? 0),
      'sensor.battery': W(values.battery ?? 0),
      'sensor.soc': { state: String(values.soc ?? 62), attributes: { unit_of_measurement: '%' } },
      'sensor.home': W(values.home ?? 0),
      'sensor.heat': W(values.heat ?? 0),
      'sensor.ev': W(values.ev ?? 0),
      'sensor.ev2': W(values.ev2 ?? 0),
      'weather.home': { state: values.weather ?? 'sunny', attributes: {} },
      'sun.sun': { state: values.sun ?? 'above_horizon', attributes: {} }
    }
  };
}

function activePaths(config, values) {
  const card = new Card();
  card.setConfig(config);
  const active = [];
  card._setText = () => {};
  card._activatePath = (id, cls, watts, threshold, reverse) => {
    if (watts >= threshold) active.push({ id, cls, reverse: !!reverse });
  };
  card.hass = hass(values);
  return active;
}

assert.doesNotThrow(() => new Card().setConfig(undefined));
assert.doesNotThrow(() => new Card().setConfig(null));
assert.doesNotThrow(() => new Card().setConfig({}));
assert.doesNotThrow(() => new Card().setConfig({ entities: null }));

const empty = new Card();
empty.setConfig({});
assert.equal(empty._config.scene_style, 'classic');
assert.match(empty.shadowRoot.innerHTML, /viewBox="0 0 600 460"/);
assert.doesNotThrow(() => { empty.hass = { language: 'en', states: {} }; });

const stringExtras = new Card();
stringExtras.setConfig({ language: 'en', layout_extras: 'true', scene_frame_height: 400, entities: stockEntities });
assert.equal(stringExtras._config.layout_extras, false);
assert.match(stringExtras.shadowRoot.innerHTML, /viewBox="0 0 600 460"/);

const leftover = new Card();
leftover.setConfig({
  language: 'en',
  scene_style: 'photoreal',
  layout_extras: false,
  scene_frame_height: 320,
  scene_pad_top: -40,
  wire_colors: { solar: 'not-a-colour' },
  show_heat_pump_icon: false,
  entities: stockEntities
});
assert.equal(leftover._config.scene_style, 'classic');
assert.match(leftover.shadowRoot.innerHTML, /data-layout-extras="off"/);
assert.match(leftover._computeBackground(false, false, 'sunny'), /scene_day_clear_idle_heat_pump\.png$/);
assert.equal(leftover._resolveNodeAction('grid', 'tap').action, 'none');

const extrasClamp = new Card();
extrasClamp.setConfig({
  language: 'en',
  layout_extras: true,
  scene_frame_height: 900,
  scene_pad_top: 400,
  wire_colors: { solar: 'nope', battery: '#112233' },
  entities: stockEntities
});
assert.match(extrasClamp.shadowRoot.innerHTML, /viewBox="0 0 600 640"/);
assert.match(extrasClamp.shadowRoot.innerHTML, /--wire-battery:#112233/);
assert.match(extrasClamp.shadowRoot.innerHTML, /--wire-solar:#f6c445/);

const sample = new Card();
sample.setConfig({
  language: 'en',
  background_asset_base: '/local/community/tesla-style-energy-flow/backgrounds/photoreal',
  entities: stockEntities
});
assert.equal(sample._config.scene_style, 'photoreal');
assert.match(sample.shadowRoot.innerHTML, /viewBox="0 0 600 450"/);
assert.doesNotMatch(sample.shadowRoot.innerHTML, /id="line-solar-grid"/);

const custom = new Card();
custom.setConfig({
  language: 'en',
  dynamic_background: false,
  background: '/local/my-house/day.png',
  background_asset_base: '/local/my-house',
  scene_path_map: { '*': { 'line-solar-load': 'M 1 2 L 3 4' } },
  entities: stockEntities
});
assert.equal(custom._resolveBackground(false), '/local/my-house/day.png');
assert.equal(custom._initialPathProfile()['line-solar-load'], 'M 1 2 L 3 4');

const exportFlow = activePaths({ language: 'en', entities: stockEntities }, { solar: 5000, grid: -2500, battery: 0, home: 1500, heat: 0 });
assert.ok(exportFlow.some((row) => row.id === 'line-solar-grid'), 'classic solar export uses the separate solar-to-grid route');
assert.ok(exportFlow.some((row) => row.id === 'line-solar-load'), 'classic solar still feeds the house on its own route');

const chargeFlow = activePaths({ language: 'en', entities: stockEntities }, { solar: 4000, grid: 0, battery: 1800, home: 1200, heat: 0 });
assert.ok(chargeFlow.some((row) => row.id === 'line-solar-battery'), 'classic solar charging uses the separate solar-to-battery route');

const gridCharge = activePaths({ language: 'en', entities: stockEntities }, { solar: 0, grid: 2200, battery: 1500, home: 700, heat: 0 });
assert.ok(gridCharge.some((row) => row.id === 'line-grid-battery'), 'classic grid charging uses the separate grid-to-battery route');

const evClassic = activePaths({
  language: 'en',
  entities: { ...stockEntities, ev_power: 'sensor.ev' }
}, { solar: 4500, grid: 0, battery: 0, home: 500, heat: 0, ev: 4000 });
const evClassicRow = evClassic.find((row) => row.id === 'line-wallbox-ev');
assert.ok(evClassicRow, 'classic EV charging lights the car wire');
assert.notEqual(evClassicRow.cls, 'flow-vehicle', 'classic EV colour still follows the power source');

const evSample = activePaths({
  language: 'en',
  background_asset_base: '/local/community/tesla-style-energy-flow/backgrounds/photoreal',
  entities: { ...stockEntities, ev_power: 'sensor.ev' }
}, { solar: 4500, grid: 0, battery: 0, home: 500, heat: 0, ev: 4000 });
assert.equal(evSample.find((row) => row.id === 'line-wallbox-ev')?.cls, 'flow-vehicle');

const kwCard = new Card();
kwCard.setConfig({ language: 'en', entities: stockEntities });
const labels = new Map();
kwCard._setText = (id, value) => labels.set(id, value);
kwCard._activatePath = () => {};
kwCard.hass = {
  language: 'en',
  states: {
    'sensor.solar': W(4.2, 'kW'),
    'sensor.grid': W(0),
    'sensor.battery': W(0),
    'sensor.soc': { state: '55', attributes: { unit_of_measurement: '%' } },
    'sensor.home': W(1.1, 'kW'),
    'sensor.heat': W(0),
    'weather.home': { state: 'sunny', attributes: {} },
    'sun.sun': { state: 'above_horizon', attributes: {} }
  }
};
assert.equal(labels.get('#flow-solar-power'), '4.2 kW');

const badSensors = new Card();
badSensors.setConfig({ language: 'en', entities: stockEntities });
assert.doesNotThrow(() => {
  badSensors.hass = {
    language: 'en',
    states: {
      'sensor.solar': { state: 'unavailable', attributes: {} },
      'sensor.grid': { state: 'unknown', attributes: {} },
      'sensor.battery': { state: 'NaN', attributes: { unit_of_measurement: 'W' } },
      'sensor.home': { state: '', attributes: {} },
      'sensor.heat': { state: 'abc', attributes: { unit_of_measurement: 'W' } },
      'weather.home': { state: 'sunny', attributes: {} },
      'sun.sun': { state: 'above_horizon', attributes: {} }
    }
  };
});

const night = new Card();
night.setConfig({ language: 'en', entities: { ...stockEntities, ev_power: 'sensor.ev', ev_battery: 'sensor.evbatt' } });
night.hass = hass({ solar: 0, grid: 800, battery: 0, home: 800, heat: 0, ev: 3500, weather: 'rainy', sun: 'below_horizon' });
assert.match(night._computeBackground(true, false, 'rainy'), /night_rain_charging/);

const editor = new Editor();
editor.setConfig({ language: 'en', scene_frame_height: 450, scene_pad_top: 18, wire_colors: { solar: '#333333' } });
editor._applyEditorValue('wire_colors.solar', '#38bdf8');
assert.equal(editor._config.layout_extras, true);
assert.equal(editor._config.wire_colors.solar, '#38bdf8');
assert.equal(editor._config.scene_frame_height, 460);
assert.equal(editor._config.scene_pad_top, 0);

const houseEditor = new Editor();
houseEditor.setConfig({
  language: 'en',
  background: '/local/community/tesla-style-energy-flow/backgrounds/scene_day_clear_idle.png',
  background_asset_base: '/local/community/tesla-style-energy-flow/backgrounds'
});
houseEditor._applyEditorValue('scene_style', 'photoreal');
assert.equal(houseEditor._config.background_asset_base, '/local/community/tesla-style-energy-flow/backgrounds/photoreal');
assert.equal(houseEditor._config.scene_style, 'photoreal');
houseEditor._applyEditorValue('scene_style', 'classic');
assert.equal(houseEditor._config.background_asset_base, '/local/community/tesla-style-energy-flow/backgrounds');
assert.equal(houseEditor._config.scene_style, 'classic');

const customEditor = new Editor();
customEditor.setConfig({
  language: 'en',
  background: '/local/my-house/day.png',
  background_asset_base: '/local/my-house'
});
customEditor._applyEditorValue('scene_style', 'photoreal');
assert.equal(customEditor._config.background, '/local/my-house/day.png');
assert.equal(customEditor._config.background_asset_base, '/local/my-house');

if (fs.existsSync(path.join(root, '_upstream_card.js'))) {
  const Upstream = load(path.join(root, '_upstream_card.js')).get('tesla-style-energy-flow');
  const cases = [
    { solar: 4000, grid: 1000, battery: -500, home: 1500, heat: 1200 },
    { solar: 5000, grid: -2500, battery: 0, home: 1500, heat: 0 },
    { solar: 4000, grid: 0, battery: 1800, home: 1200, heat: 0 },
    { solar: 0, grid: 2200, battery: 1500, home: 700, heat: 0 },
    { solar: 0, grid: 1800, battery: -900, home: 900, heat: 0 }
  ];
  for (const values of cases) {
    const local = activePaths({ language: 'en', entities: stockEntities }, values).map((row) => row.id + ':' + row.cls).sort();
    const upstreamCard = new Upstream();
    upstreamCard.setConfig({ language: 'en', entities: stockEntities });
    const upstream = [];
    upstreamCard._setText = () => {};
    upstreamCard._activatePath = (id, cls, watts, threshold) => {
      if (watts >= threshold) upstream.push(id + ':' + cls);
    };
    upstreamCard.hass = hass(values);
    assert.deepEqual(local, upstream.sort(), 'classic flow activation matches v0.40.1 for ' + JSON.stringify(values));
  }
}

console.log('robustness tests passed');
