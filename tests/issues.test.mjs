import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = fs.readFileSync(path.join(root, 'dist/tesla-style-energy-flow.js'), 'utf8');

function load() {
  const elements = new Map();
  class ElementStub {
    attachShadow() {
      this.shadowRoot = { innerHTML: '', querySelector: () => null, querySelectorAll: () => [] };
    }
  }
  vm.runInNewContext(source, {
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
      'sensor.evbatt': { state: String(values.evbatt ?? 71), attributes: { unit_of_measurement: '%' } },
      'sensor.ev2': W(values.ev2 ?? 0),
      'sensor.ev2batt': { state: String(values.ev2batt ?? 44), attributes: { unit_of_measurement: '%' } },
      'binary_sensor.ev': { state: values.evPresent ?? 'off', attributes: {} },
      'binary_sensor.ev2': { state: values.ev2Present ?? 'off', attributes: {} },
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
  card._activatePath = (id, cls, watts, threshold) => {
    if (watts >= threshold) active.push(id);
  };
  card.hass = hass(values);
  return active;
}

function fakeNode() {
  const classes = new Set();
  const attrs = new Map();
  return {
    getAttribute(name) {
      return attrs.has(name) ? attrs.get(name) : null;
    },
    setAttribute(name, value) {
      attrs.set(name, String(value));
    },
    classList: {
      toggle(name, on) {
        if (on) classes.add(name);
        else classes.delete(name);
      },
      contains(name) {
        return classes.has(name);
      }
    }
  };
}

function cardWithEvNodes(config) {
  const card = new Card();
  card.setConfig(config);
  const nodes = {
    '#ev-node-group': fakeNode(),
    '#ev2-node-group': fakeNode()
  };
  const labels = new Map();
  card._elCache = new Map();
  card.shadowRoot.querySelector = (selector) => nodes[selector] || null;
  card._setText = (id, value) => labels.set(id, value);
  card._activatePath = () => {};
  return { card, nodes, labels };
}

// #57: an upgraded card keeps the moving trail. Idle wires stay hidden.
assert.match(source, /\.flow-line \{[\s\S]*?opacity:\s*0/);
assert.doesNotMatch(source, /\.flow-line \{\s*stroke:\s*var\(--wire-/);

const stockFlow = activePaths({ language: 'en', entities: stockEntities }, {
  solar: 0, grid: 0, battery: -900, home: 900, heat: 0
});
assert.ok(stockFlow.includes('line-battery-load'), 'negative discharge still lights the battery-to-home line');

// #50: battery discharge that only feeds the heat pump still lights the battery cable.
const heatOnly = activePaths({ language: 'en', entities: stockEntities }, {
  solar: 1900, grid: 0, battery: -730, home: 700, heat: 2000
});
assert.ok(heatOnly.includes('line-battery-load'), 'battery line lights when the battery only feeds the heat pump');
assert.ok(heatOnly.includes('line-heat-pump'), 'heat pump line stays lit while the battery feeds it');

const evOnly = activePaths({
  language: 'en',
  entities: { ...stockEntities, ev_power: 'sensor.ev' }
}, { solar: 0, grid: 0, battery: -1800, home: 0, heat: 0, ev: 1800 });
assert.ok(evOnly.includes('line-battery-load'), 'battery line lights when the battery only feeds the car');

// #36: positive discharge with no invert leaves the lines dark, and the card warns.
const warnings = [];
const originalWarn = console.warn;
console.warn = (message) => warnings.push(String(message));
try {
  const inverted = activePaths({ language: 'en', entities: stockEntities }, {
    solar: 0, grid: 0, battery: 900, home: 900, heat: 0
  });
  assert.deepEqual(inverted, [], 'positive battery power is still treated as charging');
  assert.ok(warnings.some((message) => message.includes('battery_invert')), 'positive discharge with no source warns about battery_invert');
} finally {
  console.warn = originalWarn;
}
const corrected = activePaths({ language: 'en', battery_invert: true, entities: stockEntities }, {
  solar: 0, grid: 0, battery: 900, home: 900, heat: 0
});
assert.ok(corrected.includes('line-battery-load'), 'battery_invert restores the battery-to-home line');

// #51: battery label is optional and defaults to the translated name.
const defaultLabel = new Card();
defaultLabel.setConfig({ language: 'en', entities: stockEntities });
assert.match(defaultLabel.shadowRoot.innerHTML, /id="flow-battery-label"[^>]*>Battery</);
const named = new Card();
named.setConfig({ language: 'en', battery_label: 'Powerwall', entities: stockEntities });
assert.match(named.shadowRoot.innerHTML, /id="flow-battery-label"[^>]*>Powerwall</);
const namedLabels = new Map();
named._setText = (id, value) => namedLabels.set(id, value);
named._activatePath = () => {};
named.hass = hass({ solar: 0, grid: 0, battery: 0, home: 0, heat: 0 });
assert.equal(namedLabels.get('#flow-battery-label'), 'Powerwall');

const leftoverTaps = new Card();
leftoverTaps.setConfig({
  language: 'en',
  entities: stockEntities,
  node_actions: { solar: { action: 'more-info', entity: 'sensor.solar' } }
});
assert.equal(leftoverTaps._resolveNodeAction('solar', 'tap').action, 'none', 'tap actions stay off until the layout options are on');
leftoverTaps.setConfig({
  language: 'en',
  layout_extras: true,
  entities: stockEntities,
  node_actions: { solar: { action: 'more-info', entity: 'sensor.solar' } }
});
assert.equal(leftoverTaps._resolveNodeAction('solar', 'tap').action, 'more-info');

const editor = new Editor();
editor.setConfig({ language: 'en' });
assert.match(editor.shadowRoot.innerHTML, /data-path="battery_label"/);
assert.match(editor.shadowRoot.innerHTML, /data-path="inactive_label_opacity"/);
assert.match(editor.shadowRoot.innerHTML, /data-path="node_actions\.solar\.action"/);
assert.match(editor.shadowRoot.innerHTML, /data-path="ev_show_when_away"/);
editor._applyEditorValue('node_actions.battery.action', 'navigate');
assert.equal(editor._config.layout_extras, true, 'choosing a tap action turns the layout options on');
assert.equal(editor._config.node_actions.battery.action, 'navigate');

// #49: away cars hide or stay according to the option. Default stays unchanged.
const dualEntities = {
  ...stockEntities,
  ev_power: 'sensor.ev',
  ev_battery: 'sensor.evbatt',
  ev_presence: 'binary_sensor.ev',
  ev2_power: 'sensor.ev2',
  ev2_battery: 'sensor.ev2batt',
  ev2_presence: 'binary_sensor.ev2'
};
const awayDefault = cardWithEvNodes({ language: 'en', entities: dualEntities });
awayDefault.card.hass = hass({ evPresent: 'on', ev2Present: 'off', evbatt: 71, ev2batt: 44 });
assert.equal(awayDefault.nodes['#ev2-node-group'].classList.contains('ev-hidden'), true, 'an away second car stays hidden by default when the other car is home');

const awayShown = cardWithEvNodes({ language: 'en', ev_show_when_away: true, entities: dualEntities });
awayShown.card.hass = hass({ evPresent: 'on', ev2Present: 'off', evbatt: 71, ev2batt: 44 });
assert.equal(awayShown.nodes['#ev-node-group'].classList.contains('ev-hidden'), false);
assert.equal(awayShown.nodes['#ev2-node-group'].classList.contains('ev-hidden'), false, 'ev_show_when_away keeps the away car visible');
assert.equal(awayShown.labels.get('#flow-ev2-pct'), '44%');
assert.equal(awayShown.labels.get('#flow-ev-pct'), '71%');

const hiddenIdle = cardWithEvNodes({
  language: 'en',
  ev_hide_when_idle: true,
  entities: { ...stockEntities, ev_power: 'sensor.ev', ev_battery: 'sensor.evbatt', ev_presence: 'binary_sensor.ev' }
});
hiddenIdle.card.hass = hass({ evPresent: 'off', evbatt: 55 });
assert.equal(hiddenIdle.nodes['#ev-node-group'].classList.contains('ev-hidden'), true, 'hide-when-idle still hides an away car when the new option is off');

const shownDespiteIdle = cardWithEvNodes({
  language: 'en',
  ev_hide_when_idle: true,
  ev_show_when_away: true,
  entities: { ...stockEntities, ev_power: 'sensor.ev', ev_battery: 'sensor.evbatt', ev_presence: 'binary_sensor.ev' }
});
shownDespiteIdle.card.hass = hass({ evPresent: 'off', evbatt: 55 });
assert.equal(shownDespiteIdle.nodes['#ev-node-group'].classList.contains('ev-hidden'), false);
assert.equal(shownDespiteIdle.labels.get('#flow-ev-pct'), '55%');

console.log('issue tests passed');
