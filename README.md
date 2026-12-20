# Tesla Style Energy Flow

A Home Assistant Lovelace card that draws live energy flow on a picture of a house. The background changes with the weather, with day and night, and with whether a car is home and charging. The wires, the labels, and the picture can all be moved to fit your house. It is meant to be used with pictures of your own home, not only the sample that ships with the card. How to generate that set of pictures is in [Generating custom images](#generating-custom-images).

[![Open your Home Assistant instance and open a repository inside the Home Assistant Community Store.](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=stexecute&repository=tesla-style-energy-flow&category=dashboard)

![Tesla Style Energy Flow single EV day](docs/screenshots/house-day-clear-charging.png)

[Features](#features) • [Installation](#installation) • [Usage](#usage) • [House style](#house-style) • [Set the card up for your house](#set-the-card-up-for-your-house) • [Heat pump](#heat-pump) • [Troubleshooting](#troubleshooting) • [Screenshots](#screenshots) • [Generating custom images](#generating-custom-images) • [License](#license)

## Features

- Smooth animated SVG flow lines
- Customisable - One colour per wire, matching the Tesla app by default
- Dynamic background (weather + day/night + EV charging)
- Two built-in houses, picked with `scene_style`: the original `classic` house and the `photoreal` sample house. See [House style](#house-style)
- Adjustable background dimming for custom images (`background_dim`, from `0` to `1`)
- Scene-specific label/guide/wiring positioning for each background
- Optional dual-EV support with separate EV1 / EV2 power, battery and charging switch entities
- Optional water-tank level, drawn on the tank in the picture
- Custom vehicle names, PV array names, heat pump names
- Clickable devices to get more detail
- Optional `ev_presence` / `ev2_presence` to show the EV scene when a vehicle is at home, even if it is not charging
- Configurable thresholds for energy flow visibility.
- Optional `ev_in_load` / `ev2_in_load` for whole-home meters that already include the draw in `load_power` — the card subtracts EV power from load before flow allocation so the value is not double-counted
- Optional heat pump wire and label, hidden until you add its power sensor. The photoreal pictures already include the outdoor unit; the classic house has its own heat-pump renders. See [Heat pump](#heat-pump) 
- Optional `smoothing_seconds` (Tesla-style EWMA, default `0`) — set to e.g. `10` to dampen the cloud-induced jumpiness on Solar, Grid, Battery, Load. EV power stays unsmoothed so start/stop transitions remain instant.
- Optional `battery_invert` if your battery sensor uses the opposite sign convention
- Battery node hidden automatically when no battery entities are configured

## Installation

### HACS (Custom Repository)

1. HACS -> Frontend -> Custom repositories
2. Add this GitHub repo URL: `https://github.com/stexecute/tesla-style-energy-flow`
3. Category: `Dashboard`
4. Install `Tesla Style Energy Flow`
5. Refresh browser cache

### Manual

1. Copy package files to:
   - `dist/tesla-style-energy-flow.js` -> `/config/www/community/tesla-style-energy-flow/tesla-style-energy-flow.js`
   - `dist/backgrounds/*` -> `/config/www/community/tesla-style-energy-flow/backgrounds/*`
   - `dist/overlays/*` -> `/config/www/community/tesla-style-energy-flow/overlays/*` (only if you use the water-tank pictures)
2. Add Lovelace resource:

```yaml
lovelace:
  resources:
    - url: /local/community/tesla-style-energy-flow/tesla-style-energy-flow.js
      type: module
```

3. Reload frontend (or restart Home Assistant)

## Usage

You can set the card up from the visual editor. YAML is only needed if you prefer it. The block below is a full example. The practical order is in [Set the card up for your house](#set-the-card-up-for-your-house): add the card, pick the sensors, then drag the wires onto the house.

### Visual editor

Open the card's editor. The sensor dropdowns are grouped by Solar, Grid, Battery, Home, the cars, and Heat pump. Frame height, wire colours, and the water tank are in the same form.

![Card editor, with wire colours and the Edit visually button](docs/screenshots/ui-card-editor.png)

**Edit visually** is the page where the wires and labels move. It opens with the inverter, the labels, and every wire switched on. Drag the yellow inverter dot, the green label dots, and the red points on each wire. Tick **Guides** if you want the blue guide lines. Choose **Apply layout**, then save the dashboard.

![Edit visually, with the sample house and its wires](docs/screenshots/ui-edit-visually.png)

```yaml
type: custom:tesla-style-energy-flow
title: Tesla Style Energy Flow
show_header: true
language: auto
background: /local/community/tesla-style-energy-flow/backgrounds/scene_day_clear_idle.png
dynamic_background: true
background_asset_base: /local/community/tesla-style-energy-flow/backgrounds
background_dim: 1.0 # set 0 to disable the dark overlays
scene_style: classic # or photoreal, see House style
battery_invert: false
grid_invert: false
font_scale: 1.0
ev_label: Model Y
ev2_label: Model 3
heat_pump_label: Heat Pump
roof_a_label: South
roof_b_label: West
ev_hide_when_idle: false
ev_min_w: 150
# Set true only if load_power already includes the heat pump's draw
heat_pump_in_load: false
thresholds:
  solar_min_w: 50
  grid_min_w: 50
  battery_min_w: 50
  heat_pump_min_w: 50
entities:
  solar_power: sensor.solar_power
  roof_a_power: sensor.roof_array_a_power
  roof_a_voltage: sensor.roof_array_a_voltage
  roof_a_current: sensor.roof_array_a_current
  roof_b_power: sensor.roof_array_b_power
  roof_b_voltage: sensor.roof_array_b_voltage
  roof_b_current: sensor.roof_array_b_current
  grid_power: sensor.grid_power
  battery_power: sensor.battery_power
  load_power: sensor.home_load_power
  battery_level: sensor.battery_level
  # Optional heat pump — omit entirely to hide the Heat Pump node
  heat_pump_power: sensor.heat_pump_power
  ev_power: sensor.ev_charging_power
  ev_battery: sensor.ev_battery_level
  ev_charge_switch: switch.ev_charge
  ev_presence: binary_sensor.ev_presence
  # Optional second EV — leave empty or omit entirely if you only have one car
  # ev2_power: sensor.your_ev2_charging_power
  # ev2_battery: sensor.your_ev2_battery_level
  # ev2_charge_switch: switch.your_ev2_charge
  # ev2_presence: binary_sensor.your_ev2_presence
  weather: weather.home
  sun: sun.sun
```

The card ships with built-in SVG flow paths and scene presets, so no extra `paths:` block is required for a normal install.

## House style

The card ships two houses. `scene_style` picks one, in YAML or under **House style** in the editor's Background section.

| `scene_style` | House | Pictures | Heat pump |
| --- | --- | --- | --- |
| `classic` (default) | The original dark house. Each picture has its own camera, and the wires and labels are placed per picture. | `backgrounds/` | Separate `*_heat_pump.png` renders, and the card draws the outdoor unit sprite |
| `photoreal` | The sample house with a rainwater tank and an outdoor unit, one camera for every picture. | `backgrounds/photoreal/` | Already in every picture, so there are no twins and the sprite is off |

A card without `scene_style` is `classic`, so a dashboard made before the photoreal house existed looks the way it did. The style sets the picture folder, the stock wires, the label positions, the node positions, and the frame height (460 for classic, 450 for photoreal). Anything you placed yourself with **Edit visually** is kept when you switch, so after a switch you may want to clear your own `scene_path_map`, `scene_component_map`, and `scene_node_map`, because they were drawn on the other house.

```yaml
scene_style: photoreal
```

A `background` or `background_map` entry that points at your own file is shown as it is, whatever the style.

## Set the card up for your house

The rest of this guide uses the photoreal sample house (`scene_style: photoreal`). Its pictures in `dist/backgrounds/photoreal/` are one sample house: solar on the roof, a white battery, a grey outdoor heat pump on the right, and a dark green rainwater tank on the left. The wires and labels are already lined up on it, so you can use that set as it is. To show your own house, make a matching set of pictures and then drag the labels and wires onto them.

### 1. Add the card and the sensors

Install the resource, add a card with `type: custom:tesla-style-energy-flow`, and pick the power sensors in the visual editor (or paste them in YAML). Power sensors should use W or kW. The card treats positive grid power as import and positive battery power as charging. If your inverter uses the opposite sign, set `grid_invert` or `battery_invert`.

A `device_tracker` or `person` counts as the car being home only when its state is exactly `home`.

### 2. Pictures

The card swaps whole pictures. It does not move the house between day, night, rain, and cars, so every file has to be the same camera on the same building. How to generate that set, including the file names, is in [Generating custom images](#generating-custom-images). You can skip that and keep the sample house.

### 3. Install the pictures

Skip this step if you are keeping a house that HACS installed. For your own pictures, copy the PNGs to the folder of the style you start from:

- `classic`: `/config/www/community/tesla-style-energy-flow/backgrounds/`
- `photoreal`: `/config/www/community/tesla-style-energy-flow/backgrounds/photoreal/`

`background` and `background_asset_base` stay as below for both; the card adds `photoreal/` itself.

In the card:

```yaml
background: /local/community/tesla-style-energy-flow/backgrounds/scene_day_clear_idle.png
background_asset_base: /local/community/tesla-style-energy-flow/backgrounds
dynamic_background: true
```

Set `dynamic_background: false` if you only made the one idle picture. The card will keep showing `background`.

Hard-refresh the browser after copying files.

### 4. Place the labels and wires

Open the card and choose **Edit visually**. The page is the one shown under [Visual editor](#visual-editor). It starts with the inverter node, the labels, and every wire switched on.

- Drag the yellow inverter dot to the inverter or switchboard on the picture.
- Drag a green dot to move that device's name and kW. Names and plain kW values are centred on the dot. On the battery and the car, the kW ends at the dot and the percent starts just after it.
- Drag the red points to lay the wire. Point 0 sits on the inverter when Hub is ticked. The last point sits on the device.
- Guides are off until you tick **Guides**. The blue dots are the two ends of the guide line.

Choose **Apply layout**, then save the dashboard.

### 5. Fit the frame

On the dashboard, open the section's **Layout** tab and turn on **Fit height to content**.

In the card's **General** section:

- **Frame height** is the window height when the width is 600. The sample pictures are 4:3, and the default of 450 shows the whole house. A wider photo usually wants something nearer 340–400.
- **Top matte / crop** and **Bottom matte / crop**: a positive number adds a solid band, a negative number cuts into the sky or the ground.
- **Matte colour** is the solid band. Leave it blank to use the card background.

The house photo, the labels, and the wires scale together, so cropping does not slide the words off the roof.

### 6. Match a history graph

**General → Wire colours** sets Home, Powerwall, Solar, Vehicle, Grid, and Heat pump. Each wire keeps that colour while power is flowing, in either direction. An idle wire stays faint grey. Copy the same hex values into the history graph beside the card.

### 7. Water tank (optional)

Copy `dist/overlays/water_tank_empty.png`, `water_tank_25.png`, `water_tank_50.png`, and `water_tank_100.png` to `/config/www/community/tesla-style-energy-flow/overlays/`.

In **Water tank overlay**, pick your level sensor and the entity that should open on tap. The level sensor should be a percent, or a ratio from 0 to 1. A reading in metres or litres is not scaled. On the sample house the box already sits on the green tank. For your own photo, move X, Y, width, and height until it covers the tank. The editor does not fill in anyone else's sensor names.

### Second car

Leave the `ev2_*` entities out and the card stays a one-car card. With both cars configured, an empty driveway, one car, and two cars are three different pictures.

A `device_tracker` or `person` counts as home only when its state is exactly `home`. If a presence entity is set, the car picture can stay up while the car is home even if charging power is `0`. One car at home uses the single-car picture. Both cars use the two-car picture.

A lone second car normally takes the first car's spot on the single-car picture. Set `ev2_keep_position: true` to keep it on the right-hand spot from the two-car picture. If that car has its own artwork, set `background_map.day_clear_ev2_only` and `background_map.night_clear_ev2_only`. Weather keys such as `day_rain_ev2_only` work the same way. Without those, the clear picture is used.

### Dark overlays and roof arrays

`background_dim` scales the dark overlays on the photo. `1` is the normal tone. `0` removes them, which helps a picture that is already dark.

Two roof arrays are optional: `roof_a_power`, `roof_a_voltage`, `roof_a_current`, and the same three fields for `roof_b`.

Per-scene wire and label overrides, if you outgrow **Edit visually**, are `scene_path_map` and `scene_component_map`.

## Heat pump

Adding a `heat_pump_power` sensor turns on a heat pump label and an amber feed
from the inverter, plus a live kW readout. On the photoreal house the grey unit
is already painted on the right-hand wall, so the card does not draw a second
unit on top. On the classic house the card switches to the heat-pump renders
and always draws the outdoor unit sprite.

```yaml
entities:
  heat_pump_power: sensor.heat_pump_power   # the only required entity
heat_pump_label: Heat Pump                  # optional custom name
heat_pump_in_load: false                    # see below
show_heat_pump_icon: false                  # photoreal only: true draws the sprite on top
thresholds:
  heat_pump_min_w: 50                       # hide the flow below this
```

The label and the feed are hidden when `heat_pump_power` is not set. When it is
set, the classic style looks for a `*_heat_pump.png` twin of the current scene.
The photoreal style has no twins, because the unit is already in every file.
With `scene_style: photoreal`, set `show_heat_pump_icon: true` when your own
photos have no outdoor unit and you want the card to draw one. A custom `background` or `background_map`
image is left as you set it.

### How the power is allocated

The heat pump shares a power pool with EV charging. Solar covers the base home
load first. Remaining solar, then available battery discharge and grid import,
are split between EV and heat pump in proportion to their demand. Any battery
or grid power left after that covers unmet home load. For example, if 3 kW of
solar remains while the EV draws 6 kW and the heat pump draws 2 kW, solar
supplies 2.25 kW to the EV and 0.75 kW to the heat pump.

Its line keeps the heat-pump colour, amber unless you change it under **Wire colours**. The other wires keep their own colours. Heat pump power is also smoothed along with solar, grid,
battery and load when `smoothing_seconds` is set — a modulating compressor is
closer in character to those than to an EV's abrupt start/stop, and because it
shares a pool with the EV, unsmoothed jitter here would make the EV line flicker
too.

### `heat_pump_in_load`

Leave this `false` if the heat pump is on a **dedicated circuit or sub-meter**
that `load_power` does not see.

Set it `true` if `load_power` is a **whole-home meter that already includes the
heat pump** (common when it sits on the main consumer unit). The card then
subtracts the heat pump from the home load before allocating flows, so the same
watts are not counted twice — exactly like `ev_in_load` does for a wallbox. See
the troubleshooting entry below.

### Artwork

In the photoreal style the sprite is off by default, because those pictures
already show the unit. Turn `show_heat_pump_icon` on for a photo set that has no
outdoor unit of its own. The classic style always draws it.
Three sprites ship in `dist/backgrounds/`, picked from the weather and the sun:

| File | Used for |
| --- | --- |
| `heat_pump_icon_day.png` | clear / cloudy daytime scenes |
| `heat_pump_icon_rain.png` | rain, storm and snow — **and night**, see below |
| `heat_pump_icon_night.png` | shipped but currently unused |

The night render is near-black against an already-dark background and
effectively disappears, so night scenes reuse the rain variant, whose mid-dark
tone stays readable after dark. The night file is kept for anyone who wants to
rework it.

> **Installing manually:** copy the whole `dist/backgrounds/` folder (the 12 scenes, the same 12 again as `*_heat_pump.png`, and the 3 sprites). If the heat pump sensor is set and the `*_heat_pump.png` files are missing, that scene has nothing to show.

The sample scenes share one camera, so one placement fits all of them. If you replace the pictures, move the label and the feed with **Edit visually**.

## Troubleshooting

### Nodes are active but no flow lines appear

Check the raw sensor values and `unit_of_measurement` attributes in Home
Assistant. Power values should be in mW, W, kW or MW; a bare value such as `0.9`
without a unit is read as `0.9 W`, below the default `50 W` flow threshold.
The card expects positive battery power to mean charging and negative power
to mean discharging. If your battery sensor uses the opposite sign, set
`battery_invert: true`. If the values and signs are correct and the lines
remain invisible, include the sensor states, units and card configuration in
the issue report so the missing allocation can be reproduced.

### The grid → battery line disappears while the car is charging

**Symptom:** the grid → battery flow line shows correctly while the car is *not*
charging, but vanishes as soon as the EV starts charging — even though the grid is
still charging the battery.

**Cause:** your `load_power` sensor is a **whole-home / total-consumption meter**
that *already includes the wallbox draw* (common with SolarEdge `power_consumption`,
SMA SHM 2.0, and other house-level meters). When `ev_in_load` is left at its default
(`false`), the EV draw is counted twice in the flow allocation — once inside the
inflated home load and once as the separate EV path. The card allocates grid import
to the home load and the EV *before* the battery, so during charging the grid-import
budget is exhausted and the computed grid → battery flow drops to zero, hiding the line.

**Fix:** tell the card the EV is already included in the load meter:

```yaml
ev_in_load: true        # set ev2_in_load: true as well if you have a second EV
```

The card then subtracts the EV power from `load_power` before allocating flows, so the
grid → battery line stays visible while the car charges. Only set this if your load
meter actually includes the wallbox — if you have a *dedicated* EV circuit that is **not**
part of `load_power`, leave it `false`.

### The heat pump line looks wrong, or the home load seems inflated

**Cause:** the same double-counting issue as above, but for `heat_pump_power`. If your
`load_power` sensor already includes the heat pump's draw (common when the heat pump is
on the main consumer unit rather than a dedicated sub-meter), leaving `heat_pump_in_load`
at its default (`false`) counts that power twice — once inside `load_power` and once as
the separate Heat Pump node.

**Fix:**

```yaml
heat_pump_in_load: true
```

Only set this if your load meter actually includes the heat pump — if it's on a
*dedicated* circuit/sub-meter that is **not** part of `load_power`, leave it `false`.

### Grid / battery flow direction looks inverted

Some inverters (e.g. SolarEdge) report the opposite sign from what the card expects.
The card expects **positive = grid importing** and **positive = battery charging**.
If a flow points the wrong way, add `grid_invert: true` and/or `battery_invert: true`,
or use the separate `grid_import_power` / `grid_export_power` and
`battery_charge_power` / `battery_discharge_power` entities.

## Screenshots

Day clear (idle)

![Day clear idle](docs/screenshots/house-day-clear-idle.png)

Day clear (two cars)

![Day clear two cars](docs/screenshots/house-day-clear-dual.png)

Day rain (EV charging)

![Day rain charging](docs/screenshots/house-day-rain-charging.png)

Night clear (EV charging)

![Night clear charging](docs/screenshots/house-night-clear-charging.png)

Night rain (idle)

![Night rain idle](docs/screenshots/house-night-rain-idle.png)

Night rain (grid + home + EV)

![Night rain grid home ev](docs/screenshots/house-night-rain-charging.png)

## Files

- `dist/tesla-style-energy-flow.js`: hand-maintained card source used by HACS; it is not generated by a build step
- `dist/backgrounds/`: the classic house used by HACS (12 scenes, 12 `*_heat_pump.png` renders, 3 sprites)
- `dist/backgrounds/photoreal/`: the photoreal sample house (12 scenes)
- `examples/photoreal-house/`: a copy of the photoreal sample house
- `dist/overlays/`: optional water-tank frames (`water_tank_empty.png`, `water_tank_25.png`, `water_tank_50.png`, `water_tank_100.png`)
- `hacs.json`: HACS metadata
- `examples/lovelace-card.yaml`: config example
- `docs/screenshots/`: preview images for README
- `dev/`: local preview harness (not shipped by HACS) — see below
- `tests/visual-polish.test.mjs`: regex regression checks over the packaged bundle

## Local preview

A standalone harness for working on the card without a running Home Assistant:

```bash
node dev/serve.js
```

Then open <http://localhost:8080/dev/preview.html>. It needs no dependencies —
just Node. (A plain `python -m http.server` will *not* work: it serves `.js` as
`text/plain`, which browsers refuse to load as an ES module.)

It provides:

- all 12 scenes, weather/sun state, and the dynamic-background toggle
- sliders for solar, grid, battery, home load, heat pump, EV1/EV2 and SoC
- toggles for which entities are "configured", plus `heat_pump_in_load` / `ev_in_load`
- presets for common states (sunny export, night import, rain, EV charging, dual EV)
- geometry debug: freeze the dash animation to see each path's full extent,
  reveal inactive paths, a 25-unit viewBox grid, and artwork dimming
- **hover the scene for live viewBox coordinates, click to copy** — useful when
  re-tuning `scene_path_map` / `scene_component_map` against new artwork

Run the tests with:

```bash
node tests/visual-polish.test.mjs
```

## License

MIT

## Trademark notice

This project is an independent, community-built Home Assistant Lovelace
card. It is **not affiliated with, endorsed by, sponsored by, or in any
way officially connected to Tesla, Inc.**

"Tesla" and any related marks are trademarks of Tesla, Inc., used here
in a purely descriptive sense to indicate the visual style this card
takes inspiration from. The card does not redistribute Tesla artwork,
logos, screenshots, or any other Tesla-owned material. All graphics
shipped in `dist/backgrounds/` are original work intended to evoke a
similar aesthetic.

If you are a Tesla representative and have concerns about this project,
please open an issue and the maintainers will respond promptly.

## Generating custom images

The house in `dist/backgrounds/photoreal/` is what `scene_style: photoreal` shows. It is one invented house, same camera, across clear day, rain, night, one car, and two cars, with a grey outdoor heat pump on the right and a dark green rainwater tank on the left. The wires and labels are already placed on it. The same pictures are in `examples/photoreal-house/`. It is not a real address. Pictures of your own house are what make the card personal, and those need **Edit visually**, because the default wires follow this sample. The method that worked in practice was Nano Banana (Google's Gemini image model, in the Gemini app or Google AI Studio): give it photos of the real house, give it pictures of the style you want, and only then give it the written instructions. With both references attached, it follows the framing much more reliably than a text prompt on its own.

### What you attach

Attach two kinds of image in every request.

1. **Photos of the real house.** Several are better than one. Include a front three-quarter view that shows the roof, the driveway, and a bit of both side walls. Add a straight-on front photo and a closer photo of anything that has to stay recognisable (garage, porch, fence, the heat pump if you have one). These photos are the building. The generator should not redesign it.
2. **A style reference.** Attach one or two pictures of the look you want the card to end up with. The shipped scenes in `dist/backgrounds/` work well for this, or a still from the Tesla energy screen. Say that this reference is only the rendering style: the lighting treatment, how clean the scene is, how much sky to leave. It is not the house to copy.

Then write the instruction. Do not rely on the text alone to describe the building or the style.

### What every picture must share

Every scene is the same camera pointed at the same house. The card only swaps the file when the weather, the time of day, or the cars change. If the house slides, the camera zooms, or the driveway moves, the wires and labels you place on the first picture will miss on the next one.

Use landscape pictures, about 3:2. 1536×1024 is a good size. Leave spare sky in the top third and spare ground at the bottom, because the card can crop those later. No text, numbers, people, or logos. The card draws the names and the kW.

### The file set

Generate one file at a time so the house stays locked. Start from the clear daytime empty-driveway picture, and use that result plus the original photos as the references for every later file.

| File | Change from the master picture |
| --- | --- |
| `scene_day_clear_idle.png` | Clear day, driveway empty. Make this first. It is the only required file. |
| `scene_day_clear_charging.png` | Same frame, one car in the driveway. |
| `scene_day_clear_dual_charging.png` | Same frame, two cars. Skip if you have one car. |
| `scene_day_rain_idle.png` | Daytime rain, wet surfaces, driveway empty. |
| `scene_day_rain_charging.png` | Daytime rain, one car. |
| `scene_day_rain_dual_charging.png` | Daytime rain, two cars. Optional. |
| `scene_night_clear_idle.png` | Clear night, window lights on, driveway empty. |
| `scene_night_clear_charging.png` | Clear night, one car. |
| `scene_night_clear_dual_charging.png` | Clear night, two cars. Optional. |
| `scene_night_rain_idle.png` | Rainy night, driveway empty. |
| `scene_night_rain_charging.png` | Rainy night, one car. |
| `scene_night_rain_dual_charging.png` | Rainy night, two cars. Optional. |

Cloudy, snow, and storm reuse the clear or rain file unless you add your own path in `background_map`.

A prompt to use after the photos and the style reference are attached:

```text
The attached photos are the real house. Match that building, its materials,
and its surroundings. Do not invent a different house.
The other attached image is only the rendering style. Do not copy that building.
Wide landscape, 3:2. No text, no people, no logos.
Keep the camera, the house position, and the driveway locked.
Leave sky in the top third and ground along the bottom.
Clear sunny day, empty driveway.
```

For the next file, attach the original photos, the style reference, and the master picture you just accepted. Change only the last line, for example "same camera and same house, clear night, warm window lights, empty driveway" or "same camera and same house, daytime rain, wet driveway, one car parked". Reject any result where the house or the camera moved, and generate that file again.

If you have a heat pump, paint the outdoor unit into every picture, as the sample house does, and leave `show_heat_pump_icon` off. Or leave the unit out of the photos, set `show_heat_pump_icon: true`, and let the card draw the sprite. In the classic style, when the sensor is set, the card also looks for a `*_heat_pump.png` twin of each scene (for example `scene_day_clear_idle_heat_pump.png`). If the unit is already in the main picture, those twins can be copies of the same files. The photoreal style needs no twins. You can replace `heat_pump_icon_day.png` and `heat_pump_icon_rain.png` if you want a different sprite.

Copy the finished PNGs to `/config/www/community/tesla-style-energy-flow/backgrounds/`, then follow [Set the card up for your house](#set-the-card-up-for-your-house) from the install step.
