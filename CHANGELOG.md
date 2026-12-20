# Changelog

## 0.4.0 - 2026-12-20

- Added `scene_style` to choose the built-in house: `classic` (the original dark house, default) or `photoreal` (the new sample house with heat pump and rainwater tank). Each style has its own pictures, stock wires, label positions, node positions, and frame height. Dashboards without the option stay on the classic house. The editor has a **House style** dropdown in the Background section
- The photoreal pictures live in `dist/backgrounds/photoreal/`; the classic pictures and their `*_heat_pump.png` renders are back in `dist/backgrounds/`. For manual installs, copy the complete `dist/backgrounds/` directory, subfolder included
- One cable per device: solar, grid, battery, home, each car, and the heat pump each have a single wire with its own colour, and the flow reverses on that wire for export and charging. The separate solar-to-grid, solar-to-battery, and grid-to-battery lines are no longer drawn
- **Edit visually** can now drag the inverter and the points of each wire. Added per-wire colours (`wire_colors`), clickable nodes (`node_actions`), scene overlays with an optional water-tank level (`scene_overlays`), and frame size and matte options (`scene_frame_height`, `scene_pad_top`, `scene_pad_bottom`)
- The card also registers as `flexit-tesla-style-energy-flow` and `benjamin-energy-flow`

## 0.3.32 - 2026-10-24

- The EV line stays yellow when the car charges from solar alone; green now requires the battery to contribute. Solar with a small grid contribution and no battery stays yellow instead of turning green (#45)
- Added `ev2_keep_position`: when EV 2 is the only active vehicle, it keeps its position in the dual scene with its label and line, using the `ev2_only` image or the dual scene as background (#47)

## 0.3.31 - 2026-09-29

- Added optional heat-pump scenes: with `heat_pump_power` configured the card uses dedicated artwork and shows a heat pump node; `heat_pump_in_load` avoids counting that consumption twice. Dashboards without the sensor keep the original backgrounds. For manual installs, copy the complete `dist/backgrounds/` directory alongside the card script
- Replaced the moving dashes with a bright leading edge and fading tail on a shared two-second cycle; reverse flows mirror the tail, and reduced-motion and offscreen behavior are kept
- Added background dimming and EV-2-only image overrides
- The visual position editor shows the heat pump artwork and keeps the heat pump's sideways guide intact when you drag or edit it
- Home, battery, grid, EV 1 and EV 2 guides now drop vertically onto their object in every scene: home onto the window block (or the distribution box with a heat pump), battery into the battery, grid onto the ground cable, EVs onto each car's plug
- Restored the grid guide line, and moved solar and home text closer to the house
- EV 1 and EV 2 text is stacked so the two never share a row or cover the lit gable window
- The heat pump label sits beside the unit, or above it in the dual-charging scenes, and stays clear of the roof eave, the card edge and the artwork for long translations
- Added Brazilian Portuguese (`pt-BR`) and European Portuguese (`pt-PT`) translations for the card and the config editor, with a bare `pt` profile mapping to `pt-PT`
- Fixed the solar-to-grid export line rendering in the battery color
- Fixed the afternoon scene rendering darker than the evening and night scenes
- Fixed editor entity selection, stale flow elements and mW/MW power conversion
- Added `tests/i18n.test.mjs` to keep every translation bundle in key parity with `en`

## 0.3.30 - 2026-06-28

- Fixed battery node visibility when only separate `battery_charge_power` and `battery_discharge_power` sensors are configured
- Fixed EV charging detection in mixed setups so switch-only vehicles are still considered correctly
- Fixed bogus EV `100%` battery readings when only power, presence, or switch entities are configured
- Fixed stale dynamic backgrounds by including period and time-slot changes in the background cache key
- Improved render hot-path performance with memoized scene maps, cached tracked entity IDs, and cached shadow DOM lookups

## 0.3.29 - 2026-06-23

- Fixed a stutter on the grid → home flow line: the red grid/import dash pattern (40 + 96 = 136) did not match the 144-unit animation scroll, causing the dashes to jump back once per cycle (#27)

## 0.3.28 - 2026-06-05

- Fixed `grid -> battery` flow geometry so the charging line reaches the battery in all shipped scenes
- Realigned `solar -> battery` paths so solar and grid converge cleanly onto the battery segment
- Added a visual editor diagnostic overlay to show all scene flow paths with color-coded lines for geometry checks

## 0.3.27 - 2026-05-30

- Added support for separate battery charge/discharge power entities and separate grid import/export entities
- Added `ev_in_load` / `ev2_in_load` flags for whole-home meters so EV charging can be modeled correctly inside home load
- Added `smoothing_seconds` with Tesla-style EWMA smoothing plus hysteresis to reduce flow color flicker and noisy power transitions
- Improved performance by skipping unnecessary re-renders, pausing CSS animations when the card is off-screen, and memoizing background work
- Upgraded the position editor to open on the active scene and added a `copy from scene` workflow
- Fixed battery-to-grid plus battery-to-home simultaneous flow rendering and always show grid-to-battery charging flow when applicable
- Improved EV line visibility and renewable charging styling on darker or busier backgrounds

## 0.3.26 - 2026-05-26

- Added a visual scene-position editor with modal preview, drag handles, and compact X/Y controls
- Improved editor stability with debounced config updates and focus-aware rendering to avoid cursor jumps while editing
- Refined the Tesla-style UI with smaller grey labels, larger white values, and dedicated battery/EV charge-direction arrows
- Enhanced scene readability with updated label alignment, guide spacing, time-of-day tone gradients, and refreshed background assets
- Added visual polish regression coverage for the packaged `dist/tesla-style-energy-flow.js` bundle

## 0.3.25 - 2026-03-28

- Added optional `roof_a_label` and `roof_b_label` so PV array names can be customized

## 0.3.19 - 2026-03-27

- Fixed EV scene selection so presence-aware backgrounds do not override the classic scene logic when no presence entities are configured
- Added EV label fallback from the configured entity friendly name when no custom `ev_label` / `ev2_label` is set

## 0.3.17 - 2026-03-26

- Added optional `ev_label` and `ev2_label` for custom vehicle names
- Added optional `ev_presence` and `ev2_presence` entities to show EV scenes based on vehicle presence, not only charging
- When only one EV is present/active, the card reuses the single-car scene and maps the visible label/data to that vehicle

## 0.3.16 - 2026-03-26

- Added optional `battery_invert` to flip the battery power sign without creating a template sensor
- Added optional `font_scale` to make labels and values easier to read on smaller cards or tablet layouts
- Added default section grid row hints to reduce overlap in Home Assistant sections layout

## 0.3.15 - 2026-03-25

- Added optional roof array overlays for two arrays with power, voltage and current values
- Added roof array entity fields to the editor and example config

## 0.3.14 - 2026-03-24

- Changed the default grid sign handling to follow the sensor sign directly (`grid_invert: false`)
- Improved grid export visibility by using the grid threshold for solar-to-grid export flow activation

## 0.3.13 - 2026-03-24

- Added a `power_unit_mode` option (`auto`, `w`, `kw`)
- Improved visibility of battery export towards grid on the shared grid/home branch

## 0.3.9 - 2026-03-24

- Improved editor stability by stopping full re-renders while editing normal fields
- Added `scene_component_map` editing directly in the UI for label, percentage and guide positions

## 0.3.8 - 2026-03-24

- The card title/header is now always rendered exactly as configured and is no longer auto-translated

## 0.3.7 - 2026-03-24

- Added a `show_header` option to hide the card title
- Added EV power threshold control in the editor
- Hide the battery node entirely when no battery entities are configured

## 0.3.6 - 2026-03-24

- Fixed dual-EV charging scene flow paths to match the packaged dual background assets
- Fixed dual-EV charging label and value positions for day/night and clear/rain variants

## 0.3.5 - 2026-03-24

- Added packaged dual-EV charging background assets
- Dynamic background selection now automatically uses dual-EV charging scenes when EV2 is configured and charging

## 0.3.4 - 2026-03-24

- Improved the Lovelace entity picker UX with searchable inputs backed by suggestions
- Entity selection fields now commit on change instead of re-rendering on every keystroke, preventing the picker from closing while you are selecting an entity

## 0.3.3 - 2026-03-24

- Fixed automatic dynamic background resolution when `background_map` keys are left empty in the config editor
- Empty background overrides no longer replace the built-in default scene mappings

## 0.3.2 - 2026-03-23

- Improved text readability on top of bright and dark backgrounds with a subtle dark glow
- Hide node guide lines when the corresponding node is inactive, so idle solar/grid/EV labels do not leave detached guide markers

## 0.3.1 - 2026-03-23

- Show values below 1 kW in watts instead of rounding them down to `0.0 kW`
- Animate the existing grid-home branch in reverse when battery discharge is exported to the grid

## 0.3.0 - 2026-03-23

- Added optional dual-EV support with separate `ev2_power`, `ev2_battery`, and `ev2_charge_switch` entities
- Kept the single-EV behavior unchanged when EV2 is not configured
- Added a second EV flow branch and node rendering logic
- Added support for `scene_path_map` and `scene_component_map` overrides for custom dual-EV backgrounds
- Extended the Lovelace editor with EV2 entity selectors
- Updated README usage and feature documentation for 2 EV setups

## 0.2.1 - 2026-03-21

- HACS packaging refresh release
- Verified root package structure with bundled `backgrounds/` assets
- Renamed package/public card identity to `Tesla Style Energy Flow`

## 0.2.0 - 2026-03-21

- Synced package code with the latest Home Assistant production version
- Updated scene component coordinates for all major day/night and rain charging/idle backgrounds
- Improved battery percentage positioning and readability across scenes
- Kept battery percentage visible when battery flow is idle
- Simplified status copy to focus on battery charging/discharging state
- Removed unused node dots from the flow scene for a cleaner presentation

## 0.1.2 - 2026-02-14

- Moved battery text block slightly lower (label, power, status)
- Reduced status label font size for all entities
- Added `ev_hide_when_idle` option in editor/config to hide EV node details when EV is not charging
- Improved EV charging detection: when EV power sensor is present, charging is based on EV power > 0

## 0.1.1 - 2026-02-14

- Renamed day clear backgrounds for clarity:
  - `scene_day_clear_charging.png`
  - `scene_day_clear_idle.png`
- Updated default background mapping to use the renamed files
- Aligned day/night fallback mappings to coherent day/night scenes

## 0.1.0 - 2026-02-14

- Initial public package
- Dynamic energy flow logic (solar, grid, battery, home, EV)
- Multilanguage support (`auto`, `it`, `en`, `es`, `fr`, `de`)
- Dynamic background mapping
- Configurable thresholds for solar/grid/battery
- EV charging flow without threshold
