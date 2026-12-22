/* Tesla Style Energy Flow
 * Public Home Assistant custom card with configurable sensors, background, and flow paths.
 */
(function () {
  const CARD_TYPE = 'tesla-style-energy-flow';
  // Extra element names so older dashboards keep working.
  const CARD_ALIASES = Object.freeze(['flexit-tesla-style-energy-flow', 'benjamin-energy-flow']);
  const FLOW_MIN_W = 50;
  const EDITOR_UPDATE_DEBOUNCE_MS = 500;
  const EDITOR_ENTITY_DOMAINS = new Set(['sensor', 'switch', 'binary_sensor', 'device_tracker', 'person', 'input_boolean', 'weather', 'sun']);
  const SUPPORTED_LANGS = ['it', 'en', 'es', 'fr', 'de', 'pt-br', 'pt-pt'];
  const DEFAULT_LANG = 'it';
  // Region-less tags that must resolve to a specific regional bundle.
  const LANGUAGE_ALIASES = new Map([['pt', 'pt-pt']]);
  const LANGUAGE_OPTIONS = Object.freeze([
    { value: 'auto', labelKey: 'editor.lang_auto' },
    { value: 'it', labelKey: 'editor.lang_it' },
    { value: 'en', labelKey: 'editor.lang_en' },
    { value: 'es', labelKey: 'editor.lang_es' },
    { value: 'fr', labelKey: 'editor.lang_fr' },
    { value: 'de', labelKey: 'editor.lang_de' },
    { value: 'pt-br', labelKey: 'editor.lang_pt_br' },
    { value: 'pt-pt', labelKey: 'editor.lang_pt_pt' }
  ]);
  const COMPACT_VALUE_ROW = Object.freeze({
    arrowOffsetX: 8,
    percentOffsetX: 16
  });
  const GUIDE_ALIGNED_TEXT_PAIRS = Object.freeze([
    ['#flow-solar-label', '#flow-solar-power', '#flow-solar-guide'],
    ['#flow-grid-label', '#flow-grid-power', '#flow-grid-guide'],
    ['#flow-load-label', '#flow-load-power', '#flow-load-guide'],
    ['#flow-ev-label', '#flow-ev-power', '#flow-ev-guide'],
    ['#flow-ev2-label', '#flow-ev2-power', '#flow-ev2-guide']
  ]);
  const GUIDE_CLEARANCE_TEXT_PAIRS = Object.freeze([
    ...GUIDE_ALIGNED_TEXT_PAIRS,
    ['#flow-battery-label', '#flow-battery-power', '#flow-battery-guide']
  ]);
  const GUIDE_TEXT_CLEARANCE = Object.freeze({
    base: 8,
    scaleExtra: 6
  });
  const VIEWBOX_TEXT_FIT = Object.freeze({
    margin: 18,
    labelPowerGap: 22
  });
  const I18N = Object.freeze({
    it: {
      card: {
        default_title: 'Flusso Energia',
        node: {
          solar: 'Solare',
          grid: 'Rete',
          home: 'Casa',
          battery: 'Batteria',
          ev: 'EV',
          heat_pump: 'Pompa di Calore'
        },
        status: {
          inactive: 'INATTIVO',
          connected: 'CONNESSA',
          consuming: 'IN CONSUMO',
          waiting: 'IN ATTESA',
          off: 'OFF',
          producing: 'IN PRODUZIONE',
          charging: 'IN CARICA',
          discharging: 'IN SCARICA'
        }
      },
      editor: {
        section_general: 'Generale',
        field_title: 'Titolo',
        field_language: 'Lingua',
        field_scene_style: 'House pictures',
        scene_style_classic: 'Original house',
        scene_style_photoreal: 'Sample house (optional)',
        field_background: 'Background URL',
        field_background_base: 'Background Assets Base (auto)',
        field_background_dim: 'Intensità oscuramento sfondo (0–1)',
        field_grid_invert: 'Inverti segno rete',
        field_ev_in_load: 'Potenza EV gia inclusa nel consumo casa',
        field_ev2_in_load: 'Potenza EV 2 gia inclusa nel consumo casa',
        field_ev2_keep_position: 'Mantieni EV 2 nella sua posizione quando e da solo',
        field_heat_pump_in_load: 'Potenza pompa di calore gia inclusa nel consumo casa',
        field_smoothing: 'Attenuazione (sec, 0 = off)',
        field_show_labels: 'Mostra etichette',
        field_hide_ev_idle: 'Nascondi EV se non in carica',
        field_scene_scale: 'Scene Scale',
        field_solar_threshold: 'Soglia Solar (W)',
        field_grid_threshold: 'Soglia Grid (W)',
        field_battery_threshold: 'Soglia Battery (W)',
        field_heat_pump_threshold: 'Soglia Pompa di Calore (W)',
        field_heat_pump_label: 'Etichetta Pompa di Calore',
        section_sensors: 'Sensori',
        sensor_solar: 'Solar Power',
        sensor_grid: 'Grid Power',
        sensor_grid_import: 'Potenza Importazione Rete',
        sensor_grid_export: 'Potenza Esportazione Rete',
        sensor_battery: 'Battery Power',
        sensor_battery_charge: 'Potenza Carica Batteria',
        sensor_battery_discharge: 'Potenza Scarica Batteria',
        sensor_load: 'Load Power',
        sensor_battery_level: 'Battery Level %',
        sensor_ev_power: 'EV Power',
        sensor_ev_battery: 'EV Battery %',
        sensor_ev_switch: 'EV Charge Switch',
        sensor_ev2_power: 'EV 2 Power',
        sensor_ev2_battery: 'EV 2 Battery %',
        sensor_ev2_switch: 'EV 2 Charge Switch',
        sensor_heat_pump: 'Potenza Pompa di Calore',
        sensor_weather: 'Weather Entity',
        sensor_sun: 'Sun Entity',
        hint_entities: 'Menu pulito con entita filtrate per dominio.',
        section_dynamic_bg: 'Background Dinamico',
        field_dynamic_bg: 'Abilita dinamico',
        hint_bg_lookup: 'Priorita lookup: period+meteo+charging -> period+meteo -> period_default -> default -> background.',
        placeholder_select: '-- seleziona --',
        placeholder_sensor: '-- seleziona sensore --',
        placeholder_switch: '-- seleziona switch --',
        placeholder_weather: '-- seleziona weather --',
        placeholder_sun: '-- seleziona sun --',
        lang_auto: 'Automatico (Home Assistant)',
        lang_it: 'Italiano',
        lang_en: 'Inglese',
        lang_es: 'Spagnolo',
        lang_fr: 'Francese',
        lang_de: 'Tedesco',
        lang_pt_br: 'Portoghese (Brasile)',
        lang_pt_pt: 'Portoghese (Portogallo)',
        position_open_button: 'Modifica visiva',
        position_modal_title: 'Modifica visiva',
        position_modal_kicker: 'Posizioni scena',
        position_close_button: 'Chiudi',
        position_field_scene: 'Scena',
        position_copy_from: 'Copia posizioni da',
        position_copy_button: 'Applica',
        position_show_paths: 'Mostra tutte le linee',
        position_hide_paths: 'Nascondi le linee',
        position_paths_hint: 'Overlay statico di ogni linea di flusso per questa scena — verifica che ogni linea raggiunga i suoi nodi.',
        position_field_label: 'Etichetta',
        position_field_value: 'Valore',
        position_field_guide_a: 'Linea A',
        position_field_guide_b: 'Linea B',
        section_scene_positions: 'Posizioni scena',
        position_hint: 'La percentuale della batteria segue automaticamente il valore in kW. La geometria dei percorsi resta in YAML/JSON.'
      }
    },
    en: {
      card: {
        default_title: 'Tesla Style Energy Flow',
        node: {
          solar: 'Solar',
          grid: 'Grid',
          home: 'Home',
          battery: 'Battery',
          ev: 'EV',
          heat_pump: 'Heat Pump'
        },
        status: {
          inactive: 'IDLE',
          connected: 'CONNECTED',
          consuming: 'CONSUMING',
          waiting: 'STANDBY',
          off: 'OFF',
          producing: 'PRODUCING',
          charging: 'CHARGING',
          discharging: 'DISCHARGING'
        }
      },
      editor: {
        section_general: 'General',
        field_title: 'Title',
        field_language: 'Language',
        field_scene_style: 'House pictures',
        scene_style_classic: 'Original house',
        scene_style_photoreal: 'Sample house (optional)',
        field_background: 'Background URL',
        field_background_base: 'Background Assets Base (auto)',
        field_background_dim: 'Background dimming (0–1)',
        field_grid_invert: 'Invert grid sign',
        field_ev_in_load: 'EV power already included in home load',
        field_ev2_in_load: 'EV 2 power already included in home load',
        field_ev2_keep_position: 'Keep EV 2 in its own position when alone',
        field_heat_pump_in_load: 'Heat pump power already included in home load',
        field_smoothing: 'Smoothing (sec, 0 = off)',
        field_show_labels: 'Show labels',
        field_hide_ev_idle: 'Hide EV when idle',
        field_scene_scale: 'Scene Scale',
        field_solar_threshold: 'Solar threshold (W)',
        field_grid_threshold: 'Grid threshold (W)',
        field_battery_threshold: 'Battery threshold (W)',
        field_heat_pump_threshold: 'Heat pump threshold (W)',
        field_heat_pump_label: 'Heat pump label',
        section_sensors: 'Sensors',
        sensor_solar: 'Solar Power',
        sensor_grid: 'Grid Power',
        sensor_grid_import: 'Grid Import Power',
        sensor_grid_export: 'Grid Export Power',
        sensor_battery: 'Battery Power',
        sensor_battery_charge: 'Battery Charge Power',
        sensor_battery_discharge: 'Battery Discharge Power',
        sensor_load: 'Load Power',
        sensor_battery_level: 'Battery Level %',
        sensor_ev_power: 'EV Power',
        sensor_ev_battery: 'EV Battery %',
        sensor_ev_switch: 'EV Charge Switch',
        sensor_ev2_power: 'EV 2 Power',
        sensor_ev2_battery: 'EV 2 Battery %',
        sensor_ev2_switch: 'EV 2 Charge Switch',
        sensor_heat_pump: 'Heat Pump Power',
        sensor_weather: 'Weather Entity',
        sensor_sun: 'Sun Entity',
        hint_entities: 'Clean menu with domain-filtered entities.',
        section_dynamic_bg: 'Dynamic Background',
        field_dynamic_bg: 'Enable dynamic',
        hint_bg_lookup: 'Lookup priority: period+weather+charging -> period+weather -> period_default -> default -> background.',
        placeholder_select: '-- select --',
        placeholder_sensor: '-- select sensor --',
        placeholder_switch: '-- select switch --',
        placeholder_weather: '-- select weather --',
        placeholder_sun: '-- select sun --',
        lang_auto: 'Automatic (Home Assistant)',
        lang_it: 'Italian',
        lang_en: 'English',
        lang_es: 'Spanish',
        lang_fr: 'French',
        lang_de: 'German',
        lang_pt_br: 'Portuguese (Brazil)',
        lang_pt_pt: 'Portuguese (Portugal)',
        position_open_button: 'Edit visually',
        position_modal_title: 'Edit visually',
        position_modal_kicker: 'Scene positions',
        position_close_button: 'Close',
        position_field_scene: 'Scene',
        position_copy_from: 'Copy positions from',
        position_copy_button: 'Apply',
        position_show_paths: 'Show all flow paths',
        position_hide_paths: 'Hide flow paths',
        position_paths_hint: 'Static overlay of every flow line for this scene — check each line reaches its nodes.',
        position_field_label: 'Label',
        position_field_value: 'Value',
        position_field_guide_a: 'Guide A',
        position_field_guide_b: 'Guide B',
        section_scene_positions: 'Scene positions',
        position_hint: 'Battery percent follows the battery kW value automatically. Path geometry stays in YAML/JSON.'
      }
    },
    es: {
      card: {
        default_title: 'Flujo de Energia',
        node: {
          solar: 'Solar',
          grid: 'Red',
          home: 'Casa',
          battery: 'Bateria',
          ev: 'EV',
          heat_pump: 'Bomba de Calor'
        },
        status: {
          inactive: 'INACTIVO',
          connected: 'CONECTADA',
          consuming: 'CONSUMIENDO',
          waiting: 'EN ESPERA',
          off: 'OFF',
          producing: 'PRODUCIENDO',
          charging: 'CARGANDO',
          discharging: 'DESCARGANDO'
        }
      },
      editor: {
        section_general: 'General',
        field_title: 'Titulo',
        field_language: 'Idioma',
        field_scene_style: 'House pictures',
        scene_style_classic: 'Original house',
        scene_style_photoreal: 'Sample house (optional)',
        field_background: 'URL de fondo',
        field_background_base: 'Base de assets de fondo (auto)',
        field_background_dim: 'Oscurecimiento del fondo (0–1)',
        field_grid_invert: 'Invertir signo de red',
        field_ev_in_load: 'Potencia EV ya incluida en consumo casa',
        field_ev2_in_load: 'Potencia EV 2 ya incluida en consumo casa',
        field_ev2_keep_position: 'Mantener EV 2 en su posicion cuando esta solo',
        field_heat_pump_in_load: 'Potencia bomba de calor ya incluida en consumo casa',
        field_smoothing: 'Suavizado (seg, 0 = off)',
        field_show_labels: 'Mostrar etiquetas',
        field_hide_ev_idle: 'Ocultar EV si no carga',
        field_scene_scale: 'Escala de escena',
        field_solar_threshold: 'Umbral Solar (W)',
        field_grid_threshold: 'Umbral Red (W)',
        field_battery_threshold: 'Umbral Bateria (W)',
        field_heat_pump_threshold: 'Umbral Bomba de Calor (W)',
        field_heat_pump_label: 'Etiqueta Bomba de Calor',
        section_sensors: 'Sensores',
        sensor_solar: 'Potencia Solar',
        sensor_grid: 'Potencia Red',
        sensor_grid_import: 'Potencia Importacion Red',
        sensor_grid_export: 'Potencia Exportacion Red',
        sensor_battery: 'Potencia Bateria',
        sensor_battery_charge: 'Potencia Carga Bateria',
        sensor_battery_discharge: 'Potencia Descarga Bateria',
        sensor_load: 'Potencia Casa',
        sensor_battery_level: 'Nivel Bateria %',
        sensor_ev_power: 'Potencia EV',
        sensor_ev_battery: 'Bateria EV %',
        sensor_ev_switch: 'Switch carga EV',
        sensor_ev2_power: 'Potencia EV 2',
        sensor_ev2_battery: 'Bateria EV 2 %',
        sensor_ev2_switch: 'Switch carga EV 2',
        sensor_heat_pump: 'Potencia Bomba de Calor',
        sensor_weather: 'Entidad clima',
        sensor_sun: 'Entidad sol',
        hint_entities: 'Menu limpio con entidades filtradas por dominio.',
        section_dynamic_bg: 'Fondo Dinamico',
        field_dynamic_bg: 'Activar dinamico',
        hint_bg_lookup: 'Prioridad: periodo+clima+cargando -> periodo+clima -> period_default -> default -> background.',
        placeholder_select: '-- seleccionar --',
        placeholder_sensor: '-- seleccionar sensor --',
        placeholder_switch: '-- seleccionar switch --',
        placeholder_weather: '-- seleccionar weather --',
        placeholder_sun: '-- seleccionar sun --',
        lang_auto: 'Automatico (Home Assistant)',
        lang_it: 'Italiano',
        lang_en: 'Ingles',
        lang_es: 'Espanol',
        lang_fr: 'Frances',
        lang_de: 'Aleman',
        lang_pt_br: 'Portugues (Brasil)',
        lang_pt_pt: 'Portugues (Portugal)',
        position_open_button: 'Edicion visual',
        position_modal_title: 'Edicion visual',
        position_modal_kicker: 'Posiciones de escena',
        position_close_button: 'Cerrar',
        position_field_scene: 'Escena',
        position_copy_from: 'Copiar posiciones de',
        position_copy_button: 'Aplicar',
        position_show_paths: 'Mostrar todas las líneas',
        position_hide_paths: 'Ocultar líneas',
        position_paths_hint: 'Superposición estática de cada línea de flujo de esta escena — comprueba que cada línea llega a sus nodos.',
        position_field_label: 'Etiqueta',
        position_field_value: 'Valor',
        position_field_guide_a: 'Linea A',
        position_field_guide_b: 'Linea B',
        section_scene_positions: 'Posiciones de escena',
        position_hint: 'El porcentaje de la bateria sigue automaticamente al valor en kW. La geometria de las rutas permanece en YAML/JSON.'
      }
    },
    fr: {
      card: {
        default_title: 'Flux Energie',
        node: {
          solar: 'Solaire',
          grid: 'Reseau',
          home: 'Maison',
          battery: 'Batterie',
          ev: 'EV',
          heat_pump: 'Pompe a chaleur'
        },
        status: {
          inactive: 'INACTIF',
          connected: 'CONNECTE',
          consuming: 'CONSOMMATION',
          waiting: 'EN ATTENTE',
          off: 'OFF',
          producing: 'PRODUCTION',
          charging: 'CHARGE',
          discharging: 'DECHARGE'
        }
      },
      editor: {
        section_general: 'General',
        field_title: 'Titre',
        field_language: 'Langue',
        field_scene_style: 'House pictures',
        scene_style_classic: 'Original house',
        scene_style_photoreal: 'Sample house (optional)',
        field_background: 'URL du fond',
        field_background_base: 'Base assets fond (auto)',
        field_background_dim: 'Assombrissement du fond (0–1)',
        field_grid_invert: 'Inverser signe reseau',
        field_ev_in_load: 'Puissance EV deja incluse dans conso maison',
        field_ev2_in_load: 'Puissance EV 2 deja incluse dans conso maison',
        field_ev2_keep_position: 'Garder EV 2 a sa place quand il est seul',
        field_heat_pump_in_load: 'Puissance pompe a chaleur deja incluse dans conso maison',
        field_smoothing: 'Lissage (sec, 0 = off)',
        field_show_labels: 'Afficher etiquettes',
        field_hide_ev_idle: 'Masquer EV si inactif',
        field_scene_scale: 'Echelle scene',
        field_solar_threshold: 'Seuil Solaire (W)',
        field_grid_threshold: 'Seuil Reseau (W)',
        field_battery_threshold: 'Seuil Batterie (W)',
        field_heat_pump_threshold: 'Seuil Pompe a chaleur (W)',
        field_heat_pump_label: 'Etiquette Pompe a chaleur',
        section_sensors: 'Capteurs',
        sensor_solar: 'Puissance Solaire',
        sensor_grid: 'Puissance Reseau',
        sensor_grid_import: 'Puissance Importation Reseau',
        sensor_grid_export: 'Puissance Exportation Reseau',
        sensor_battery: 'Puissance Batterie',
        sensor_battery_charge: 'Puissance Charge Batterie',
        sensor_battery_discharge: 'Puissance Decharge Batterie',
        sensor_load: 'Puissance Maison',
        sensor_battery_level: 'Niveau Batterie %',
        sensor_ev_power: 'Puissance EV',
        sensor_ev_battery: 'Batterie EV %',
        sensor_ev_switch: 'Switch charge EV',
        sensor_ev2_power: 'Puissance EV 2',
        sensor_ev2_battery: 'Batterie EV 2 %',
        sensor_ev2_switch: 'Switch charge EV 2',
        sensor_heat_pump: 'Puissance Pompe a chaleur',
        sensor_weather: 'Entite meteo',
        sensor_sun: 'Entite soleil',
        hint_entities: 'Menu propre avec entites filtrees par domaine.',
        section_dynamic_bg: 'Fond Dynamique',
        field_dynamic_bg: 'Activer dynamique',
        hint_bg_lookup: 'Priorite: periode+meteo+charge -> periode+meteo -> period_default -> default -> background.',
        placeholder_select: '-- selectionner --',
        placeholder_sensor: '-- selectionner capteur --',
        placeholder_switch: '-- selectionner switch --',
        placeholder_weather: '-- selectionner weather --',
        placeholder_sun: '-- selectionner sun --',
        lang_auto: 'Automatique (Home Assistant)',
        lang_it: 'Italien',
        lang_en: 'Anglais',
        lang_es: 'Espagnol',
        lang_fr: 'Francais',
        lang_de: 'Allemand',
        lang_pt_br: 'Portugais (Bresil)',
        lang_pt_pt: 'Portugais (Portugal)',
        position_open_button: 'Edition visuelle',
        position_modal_title: 'Edition visuelle',
        position_modal_kicker: 'Positions de scene',
        position_close_button: 'Fermer',
        position_field_scene: 'Scene',
        position_copy_from: 'Copier positions depuis',
        position_copy_button: 'Appliquer',
        position_show_paths: 'Afficher tous les flux',
        position_hide_paths: 'Masquer les flux',
        position_paths_hint: 'Superposition statique de chaque ligne de flux pour cette scène — vérifiez que chaque ligne atteint ses nœuds.',
        position_field_label: 'Etiquette',
        position_field_value: 'Valeur',
        position_field_guide_a: 'Repere A',
        position_field_guide_b: 'Repere B',
        section_scene_positions: 'Positions de scene',
        position_hint: 'Le pourcentage de la batterie suit automatiquement la valeur en kW. La geometrie des chemins reste en YAML/JSON.'
      }
    },
    de: {
      card: {
        default_title: 'Energiefluss',
        node: {
          solar: 'Solar',
          grid: 'Netz',
          home: 'Haus',
          battery: 'Batterie',
          ev: 'EV',
          heat_pump: 'Wärmepumpe'
        },
        status: {
          inactive: 'INAKTIV',
          connected: 'VERBUNDEN',
          consuming: 'VERBRAUCH',
          waiting: 'BEREIT',
          off: 'OFF',
          producing: 'ERZEUGUNG',
          charging: 'LADUNG',
          discharging: 'ENTLADUNG'
        }
      },
      editor: {
        section_general: 'Allgemein',
        field_title: 'Titel',
        field_language: 'Sprache',
        field_scene_style: 'House pictures',
        scene_style_classic: 'Original house',
        scene_style_photoreal: 'Sample house (optional)',
        field_background: 'Hintergrund URL',
        field_background_base: 'Hintergrund Asset-Basis (auto)',
        field_background_dim: 'Hintergrund abdunkeln (0–1)',
        field_grid_invert: 'Netz-Vorzeichen invertieren',
        field_ev_in_load: 'EV-Leistung bereits im Hausverbrauch enthalten',
        field_ev2_in_load: 'EV 2 Leistung bereits im Hausverbrauch enthalten',
        field_ev2_keep_position: 'EV 2 allein an eigener Position zeigen',
        field_heat_pump_in_load: 'Wärmepumpen-Leistung bereits im Hausverbrauch enthalten',
        field_smoothing: 'Glättung (Sek, 0 = aus)',
        field_show_labels: 'Labels anzeigen',
        field_hide_ev_idle: 'EV ausblenden wenn nicht laedt',
        field_scene_scale: 'Szenen-Skalierung',
        field_solar_threshold: 'Solar-Schwelle (W)',
        field_grid_threshold: 'Netz-Schwelle (W)',
        field_battery_threshold: 'Batterie-Schwelle (W)',
        field_heat_pump_threshold: 'Wärmepumpen-Schwelle (W)',
        field_heat_pump_label: 'Wärmepumpen-Label',
        section_sensors: 'Sensoren',
        sensor_solar: 'Solarleistung',
        sensor_grid: 'Netzleistung',
        sensor_grid_import: 'Netzbezug (Einspeisung)',
        sensor_grid_export: 'Netzeinspeisung (Export)',
        sensor_battery: 'Batterieleistung',
        sensor_battery_charge: 'Batterie Ladeleistung',
        sensor_battery_discharge: 'Batterie Entladeleistung',
        sensor_load: 'Hausverbrauch',
        sensor_battery_level: 'Batteriestand %',
        sensor_ev_power: 'EV Leistung',
        sensor_ev_battery: 'EV Batterie %',
        sensor_ev_switch: 'EV Lade-Switch',
        sensor_ev2_power: 'EV 2 Leistung',
        sensor_ev2_battery: 'EV 2 Batterie %',
        sensor_ev2_switch: 'EV 2 Lade-Switch',
        sensor_heat_pump: 'Wärmepumpen-Leistung',
        sensor_weather: 'Wetter-Entitat',
        sensor_sun: 'Sonnen-Entitat',
        hint_entities: 'Sauberes Menu mit nach Domain gefilterten Entitaten.',
        section_dynamic_bg: 'Dynamischer Hintergrund',
        field_dynamic_bg: 'Dynamik aktivieren',
        hint_bg_lookup: 'Prioritat: periode+wetter+laden -> periode+wetter -> period_default -> default -> background.',
        placeholder_select: '-- auswaehlen --',
        placeholder_sensor: '-- sensor auswaehlen --',
        placeholder_switch: '-- switch auswaehlen --',
        placeholder_weather: '-- weather auswaehlen --',
        placeholder_sun: '-- sun auswaehlen --',
        lang_auto: 'Automatisch (Home Assistant)',
        lang_it: 'Italienisch',
        lang_en: 'Englisch',
        lang_es: 'Spanisch',
        lang_fr: 'Franzosisch',
        lang_de: 'Deutsch',
        lang_pt_br: 'Portugiesisch (Brasilien)',
        lang_pt_pt: 'Portugiesisch (Portugal)',
        position_open_button: 'Visuell bearbeiten',
        position_modal_title: 'Visuell bearbeiten',
        position_modal_kicker: 'Szenenpositionen',
        position_close_button: 'Schliessen',
        position_field_scene: 'Szene',
        position_copy_from: 'Positionen kopieren von',
        position_copy_button: 'Übernehmen',
        position_show_paths: 'Alle Flow-Linien zeigen',
        position_hide_paths: 'Flow-Linien ausblenden',
        position_paths_hint: 'Statisches Overlay aller Flow-Linien dieser Szene — prüfe, ob jede Linie ihre Knoten erreicht.',
        position_field_label: 'Beschriftung',
        position_field_value: 'Wert',
        position_field_guide_a: 'Linie A',
        position_field_guide_b: 'Linie B',
        section_scene_positions: 'Szenenpositionen',
        position_hint: 'Batterie-Prozent folgt automatisch dem Batterie-kW-Wert. Pfad-Geometrie bleibt in YAML/JSON.'
      }
    },
    'pt-br': {
      card: {
        default_title: 'Fluxo de Energia',
        node: {
          solar: 'Solar',
          grid: 'Rede',
          home: 'Casa',
          battery: 'Bateria',
          ev: 'EV',
          heat_pump: 'Bomba de calor'
        },
        status: {
          inactive: 'INATIVO',
          connected: 'CONECTADA',
          consuming: 'CONSUMINDO',
          waiting: 'EM ESPERA',
          off: 'OFF',
          producing: 'PRODUZINDO',
          charging: 'CARREGANDO',
          discharging: 'DESCARREGANDO'
        }
      },
      editor: {
        section_general: 'Geral',
        field_title: 'Título',
        field_language: 'Idioma',
        field_scene_style: 'House pictures',
        scene_style_classic: 'Original house',
        scene_style_photoreal: 'Sample house (optional)',
        field_background: 'URL do fundo',
        field_background_base: 'Base dos arquivos de fundo (auto)',
        field_background_dim: 'Escurecimento do fundo (0–1)',
        field_grid_invert: 'Inverter sinal da rede',
        field_ev_in_load: 'Potência do EV já incluída no consumo da casa',
        field_ev2_in_load: 'Potência do EV 2 já incluída no consumo da casa',
        field_ev2_keep_position: 'Manter o EV 2 na sua posição quando estiver sozinho',
        field_heat_pump_in_load: 'Potência da bomba de calor já incluída no consumo da casa',
        field_heat_pump_label: 'Nome da bomba de calor',
        field_heat_pump_threshold: 'Limite da bomba de calor (W)',
        field_smoothing: 'Suavização (seg, 0 = off)',
        field_show_labels: 'Mostrar rótulos',
        field_hide_ev_idle: 'Ocultar EV quando ocioso',
        field_scene_scale: 'Escala da cena',
        field_solar_threshold: 'Limite Solar (W)',
        field_grid_threshold: 'Limite Rede (W)',
        field_battery_threshold: 'Limite Bateria (W)',
        sensor_heat_pump: 'Potência da bomba de calor',
        section_sensors: 'Sensores',
        sensor_solar: 'Potência Solar',
        sensor_grid: 'Potência da Rede',
        sensor_grid_import: 'Potência de Importação da Rede',
        sensor_grid_export: 'Potência de Exportação da Rede',
        sensor_battery: 'Potência da Bateria',
        sensor_battery_charge: 'Potência de Carga da Bateria',
        sensor_battery_discharge: 'Potência de Descarga da Bateria',
        sensor_load: 'Potência da Casa',
        sensor_battery_level: 'Nível da Bateria %',
        sensor_ev_power: 'Potência do EV',
        sensor_ev_battery: 'Bateria do EV %',
        sensor_ev_switch: 'Interruptor de carga do EV',
        sensor_ev2_power: 'Potência do EV 2',
        sensor_ev2_battery: 'Bateria do EV 2 %',
        sensor_ev2_switch: 'Interruptor de carga do EV 2',
        sensor_weather: 'Entidade de clima',
        sensor_sun: 'Entidade do sol',
        hint_entities: 'Menu limpo com entidades filtradas por domínio.',
        section_dynamic_bg: 'Fundo Dinâmico',
        field_dynamic_bg: 'Ativar dinâmico',
        hint_bg_lookup: 'Prioridade de busca: período+clima+carregando -> período+clima -> period_default -> default -> background.',
        placeholder_select: '-- selecionar --',
        placeholder_sensor: '-- selecionar sensor --',
        placeholder_switch: '-- selecionar switch --',
        placeholder_weather: '-- selecionar weather --',
        placeholder_sun: '-- selecionar sun --',
        lang_auto: 'Automático (Home Assistant)',
        lang_it: 'Italiano',
        lang_en: 'Inglês',
        lang_es: 'Espanhol',
        lang_fr: 'Francês',
        lang_de: 'Alemão',
        lang_pt_br: 'Português (Brasil)',
        lang_pt_pt: 'Português (Portugal)',
        position_open_button: 'Editar visualmente',
        position_modal_title: 'Editar visualmente',
        position_modal_kicker: 'Posições da cena',
        position_close_button: 'Fechar',
        position_field_scene: 'Cena',
        position_copy_from: 'Copiar posições de',
        position_copy_button: 'Aplicar',
        position_show_paths: 'Mostrar todas as linhas de fluxo',
        position_hide_paths: 'Ocultar linhas de fluxo',
        position_paths_hint: 'Sobreposição estática de todas as linhas de fluxo desta cena — verifique se cada linha alcança seus nós.',
        position_field_label: 'Rótulo',
        position_field_value: 'Valor',
        position_field_guide_a: 'Guia A',
        position_field_guide_b: 'Guia B',
        section_scene_positions: 'Posições da cena',
        position_hint: 'A porcentagem da bateria acompanha automaticamente o valor em kW. A geometria dos caminhos permanece no YAML/JSON.'
      }
    },
    'pt-pt': {
      card: {
        default_title: 'Fluxo de Energia',
        node: {
          solar: 'Solar',
          grid: 'Rede',
          home: 'Casa',
          battery: 'Bateria',
          ev: 'EV',
          heat_pump: 'Bomba de calor'
        },
        status: {
          inactive: 'INATIVO',
          connected: 'LIGADA',
          consuming: 'A CONSUMIR',
          waiting: 'EM ESPERA',
          off: 'OFF',
          producing: 'A PRODUZIR',
          charging: 'A CARREGAR',
          discharging: 'A DESCARREGAR'
        }
      },
      editor: {
        section_general: 'Geral',
        field_title: 'Título',
        field_language: 'Idioma',
        field_scene_style: 'House pictures',
        scene_style_classic: 'Original house',
        scene_style_photoreal: 'Sample house (optional)',
        field_background: 'URL do fundo',
        field_background_base: 'Base dos ficheiros de fundo (auto)',
        field_background_dim: 'Escurecimento do fundo (0–1)',
        field_grid_invert: 'Inverter sinal da rede',
        field_ev_in_load: 'Potência do EV já incluída no consumo da casa',
        field_ev2_in_load: 'Potência do EV 2 já incluída no consumo da casa',
        field_ev2_keep_position: 'Manter o EV 2 na sua posição quando estiver sozinho',
        field_heat_pump_in_load: 'Potência da bomba de calor já incluída no consumo da casa',
        field_heat_pump_label: 'Etiqueta da bomba de calor',
        field_heat_pump_threshold: 'Limiar da bomba de calor (W)',
        field_smoothing: 'Suavização (seg, 0 = off)',
        field_show_labels: 'Mostrar etiquetas',
        field_hide_ev_idle: 'Ocultar EV quando inativo',
        field_scene_scale: 'Escala da cena',
        field_solar_threshold: 'Limite Solar (W)',
        field_grid_threshold: 'Limite Rede (W)',
        field_battery_threshold: 'Limite Bateria (W)',
        sensor_heat_pump: 'Potência da bomba de calor',
        section_sensors: 'Sensores',
        sensor_solar: 'Potência Solar',
        sensor_grid: 'Potência da Rede',
        sensor_grid_import: 'Potência de Importação da Rede',
        sensor_grid_export: 'Potência de Exportação da Rede',
        sensor_battery: 'Potência da Bateria',
        sensor_battery_charge: 'Potência de Carga da Bateria',
        sensor_battery_discharge: 'Potência de Descarga da Bateria',
        sensor_load: 'Potência da Casa',
        sensor_battery_level: 'Nível da Bateria %',
        sensor_ev_power: 'Potência do EV',
        sensor_ev_battery: 'Bateria do EV %',
        sensor_ev_switch: 'Interruptor de carregamento do EV',
        sensor_ev2_power: 'Potência do EV 2',
        sensor_ev2_battery: 'Bateria do EV 2 %',
        sensor_ev2_switch: 'Interruptor de carregamento do EV 2',
        sensor_weather: 'Entidade de meteorologia',
        sensor_sun: 'Entidade do sol',
        hint_entities: 'Menu limpo com entidades filtradas por domínio.',
        section_dynamic_bg: 'Fundo Dinâmico',
        field_dynamic_bg: 'Ativar dinâmico',
        hint_bg_lookup: 'Prioridade de procura: período+meteorologia+a carregar -> período+meteorologia -> period_default -> default -> background.',
        placeholder_select: '-- selecionar --',
        placeholder_sensor: '-- selecionar sensor --',
        placeholder_switch: '-- selecionar switch --',
        placeholder_weather: '-- selecionar weather --',
        placeholder_sun: '-- selecionar sun --',
        lang_auto: 'Automático (Home Assistant)',
        lang_it: 'Italiano',
        lang_en: 'Inglês',
        lang_es: 'Espanhol',
        lang_fr: 'Francês',
        lang_de: 'Alemão',
        lang_pt_br: 'Português (Brasil)',
        lang_pt_pt: 'Português (Portugal)',
        position_open_button: 'Editar visualmente',
        position_modal_title: 'Editar visualmente',
        position_modal_kicker: 'Posições da cena',
        position_close_button: 'Fechar',
        position_field_scene: 'Cena',
        position_copy_from: 'Copiar posições de',
        position_copy_button: 'Aplicar',
        position_show_paths: 'Mostrar todas as linhas de fluxo',
        position_hide_paths: 'Ocultar linhas de fluxo',
        position_paths_hint: 'Sobreposição estática de todas as linhas de fluxo desta cena — verifique se cada linha chega aos seus nós.',
        position_field_label: 'Etiqueta',
        position_field_value: 'Valor',
        position_field_guide_a: 'Guia A',
        position_field_guide_b: 'Guia B',
        section_scene_positions: 'Posições da cena',
        position_hint: 'A percentagem da bateria acompanha automaticamente o valor em kW. A geometria dos caminhos permanece no YAML/JSON.'
      }
    }
  });

  const LEGACY_SCENE_IMAGES = new Set(['image.png', 'image2.png']);
  const SCENE_IMAGE_MAP = Object.freeze({
    day_clear_charging: 'scene_day_clear_charging.png',
    day_clear_idle: 'scene_day_clear_idle.png',
    day_cloudy_charging: 'scene_day_clear_charging.png',
    day_cloudy_idle: 'scene_day_clear_idle.png',
    day_rain_charging: 'scene_day_rain_charging.png',
    day_rain_idle: 'scene_day_rain_idle.png',
    day_snow_charging: 'scene_day_clear_charging.png',
    day_snow_idle: 'scene_day_clear_idle.png',
    day_storm_charging: 'scene_day_clear_charging.png',
    day_storm_idle: 'scene_day_clear_idle.png',
    night_clear_charging: 'scene_night_clear_charging.png',
    night_clear_idle: 'scene_night_clear_idle.png',
    night_cloudy_charging: 'scene_night_clear_charging.png',
    night_cloudy_idle: 'scene_night_clear_idle.png',
    night_rain_charging: 'scene_night_rain_charging.png',
    night_rain_idle: 'scene_night_rain_idle.png',
    night_snow_charging: 'scene_night_clear_charging.png',
    night_snow_idle: 'scene_night_clear_idle.png',
    night_storm_charging: 'scene_night_clear_charging.png',
    night_storm_idle: 'scene_night_clear_idle.png'
  });

  const DUAL_CHARGING_SCENE_IMAGE_MAP = Object.freeze({
    day_clear_dual_charging: 'scene_day_clear_dual_charging.png',
    day_cloudy_dual_charging: 'scene_day_clear_dual_charging.png',
    day_rain_dual_charging: 'scene_day_rain_dual_charging.png',
    day_snow_dual_charging: 'scene_day_clear_dual_charging.png',
    day_storm_dual_charging: 'scene_day_clear_dual_charging.png',
    night_clear_dual_charging: 'scene_night_clear_dual_charging.png',
    night_cloudy_dual_charging: 'scene_night_clear_dual_charging.png',
    night_rain_dual_charging: 'scene_night_rain_dual_charging.png',
    night_snow_dual_charging: 'scene_night_clear_dual_charging.png',
    night_storm_dual_charging: 'scene_night_clear_dual_charging.png'
  });

  const BUILT_IN_SCENE_FILES = new Set([
    ...Object.values(SCENE_IMAGE_MAP),
    ...Object.values(DUAL_CHARGING_SCENE_IMAGE_MAP)
  ]);

  function heatPumpSceneFile(file) {
    return file.replace(/\.png$/, '_heat_pump.png');
  }

  // Approximate the reference pulse with a bright head and a long fading tail.
  const FLOW_TRAIL_OPACITIES = Object.freeze([
    0.005, 0.01, 0.028, 0.04, 0.059, 0.085, 0.12, 0.165, 0.222,
    0.285, 0.357, 0.445, 0.534, 0.63, 0.725, 0.81, 0.9, 1
  ]);
  function flowPathMarkup(id, d) {
    const trail = FLOW_TRAIL_OPACITIES.map((opacity, index) => {
      const start = -index * 5;
      const reverseOpacity = FLOW_TRAIL_OPACITIES[FLOW_TRAIL_OPACITIES.length - 1 - index];
      return `<path class="flow-trail" d="${escapeHtml(d)}" style="--trail-start: ${start}px; --trail-end: ${start - 200}px; --trail-reverse-end: ${start + 200}px; --trail-opacity: ${opacity}; --trail-opacity-reverse: ${reverseOpacity}"></path>`;
    }).join('');
    return `<path id="${id}" class="flow-line" d="${escapeHtml(d)}"></path>` +
      `<g class="flow-trail-group" data-flow-path="${id}" aria-hidden="true">${trail}</g>`;
  }

  const FLOW_PATH_KEYS = Object.freeze({
    'line-solar-load': 'line_solar_load',
    'line-grid-load': 'line_grid_load',
    'line-battery-load': 'line_battery_load',
    'line-junction-home-load': 'line_junction_home_load',
    'line-wallbox-ev': 'line_wallbox_ev',
    'line-wallbox-ev2': 'line_wallbox_ev2',
    'line-solar-grid': 'line_solar_grid',
    'line-solar-battery': 'line_solar_battery',
    'line-grid-battery': 'line_grid_battery',
    'line-heat-pump': 'line_heat_pump'
  });

  // Physical wiring only — one geometry per cable. Charge/export/import are
  // the same wire with flow-reverse; old route duplicates stay in FLOW_PATH_KEYS
  // for config compat but are hidden from the editor and live card.
  const WIRING_PATH_IDS = Object.freeze([
    'line-solar-load',
    'line-grid-load',
    'line-battery-load',
    'line-junction-home-load',
    'line-wallbox-ev',
    'line-wallbox-ev2',
    'line-heat-pump'
  ]);
  // Last point is the device end. Point 0 is optional: when hub-linked, it sits
  // on the inverter; when not, the wire starts at displayed point 1.
  const WIRING_PATH_DEVICE = Object.freeze({
    'line-solar-load': 'solar',
    'line-grid-load': 'grid',
    'line-battery-load': 'battery',
    'line-junction-home-load': 'load',
    'line-wallbox-ev': 'ev',
    'line-wallbox-ev2': 'ev2',
    'line-heat-pump': 'heat-pump'
  });
  const DEFAULT_WIRE_HUB_LINKS = Object.freeze({
    'line-solar-load': true,
    'line-grid-load': true,
    'line-battery-load': true,
    'line-junction-home-load': true,
    'line-heat-pump': true,
    'line-wallbox-ev': false,
    'line-wallbox-ev2': false
  });
  const HIDDEN_ROUTE_PATH_IDS = Object.freeze([
    'line-solar-grid',
    'line-solar-battery',
    'line-grid-battery'
  ]);
  const HIDDEN_ROUTE_PATH_SET = new Set(HIDDEN_ROUTE_PATH_IDS);

  // Semantic colours for the editor's "show all flow paths" diagnostic overlay,
  // matching how each line is coloured in the live card.
  const PREVIEW_FLOW_COLOURS = Object.freeze({
    'line-solar-load': 'flow-solar',
    'line-solar-grid': 'flow-solar',
    'line-solar-battery': 'flow-solar',
    'line-grid-load': 'flow-grid',
    'line-grid-battery': 'flow-grid',
    'line-battery-load': 'flow-green',
    'line-junction-home-load': 'flow-home',
    'line-wallbox-ev': 'flow-vehicle',
    'line-wallbox-ev2': 'flow-vehicle',
    'line-heat-pump': 'flow-amber'
  });

  const FLOW_PATH_LABELS = Object.freeze({
    'line-solar-load': 'Solar ↔ Inverter',
    'line-solar-grid': 'Solar → Grid (legacy)',
    'line-solar-battery': 'Solar → Battery (legacy)',
    'line-grid-load': 'Grid ↔ Inverter',
    'line-grid-battery': 'Grid → Battery (legacy)',
    'line-battery-load': 'Battery ↔ Inverter',
    'line-junction-home-load': 'Inverter → Home',
    'line-wallbox-ev': 'Inverter → Car',
    'line-wallbox-ev2': 'Inverter → Car 2',
    'line-heat-pump': 'Inverter → Heat pump'
  });

  function rebuildPolylineD(points) {
    if (!points.length) return '';
    const fmt = (n) => {
      const v = Number(n);
      return Number.isInteger(v) ? String(v) : String(Number(v.toFixed(2)));
    };
    let d = `M ${fmt(points[0].x)} ${fmt(points[0].y)}`;
    for (let i = 1; i < points.length; i += 1) {
      d += ` L ${fmt(points[i].x)} ${fmt(points[i].y)}`;
    }
    return d;
  }

  function clampViewBox(x, y) {
    return {
      x: Math.min(600, Math.max(0, Number(x) || 0)),
      y: Math.min(460, Math.max(0, Number(y) || 0))
    };
  }

  // One camera for every shipped scene, so one cable layout fits all of them.
  // Solar, grid, and battery are stored device → inverter. orientHubFirstProfile
  // reverses those three so point 0 is the inverter.
  const HOUSE_FLOW_PATHS = Object.freeze({
      'line-solar-load': 'M 392 200 L 426 322',
      'line-solar-grid': 'M 392 200 L 426 322 L 530 362',
      'line-solar-battery': 'M 392 200 L 426 322 L 390 328',
      'line-grid-load': 'M 530 362 Q 480 348 426 322',
      'line-grid-battery': 'M 426 322 L 390 328',
      'line-battery-load': 'M 390 328 L 426 322',
      'line-junction-home-load': 'M 426 322 Q 150 -120 100 240',
      'line-heat-pump': 'M 426 322 L 460 348',
      'line-wallbox-ev': 'M 426 322 Q 280 360 155 375',
      'line-wallbox-ev2': 'M 426 322 Q 455 350 470 368'
  });
  const SCENE_KEYS = [
    'scene_day_clear_idle.png',
    'scene_day_clear_charging.png',
    'scene_day_clear_dual_charging.png',
    'scene_day_rain_idle.png',
    'scene_day_rain_charging.png',
    'scene_day_rain_dual_charging.png',
    'scene_night_clear_idle.png',
    'scene_night_clear_charging.png',
    'scene_night_clear_dual_charging.png',
    'scene_night_rain_idle.png',
    'scene_night_rain_charging.png',
    'scene_night_rain_dual_charging.png'
  ];
  const SCENE_FLOW_PATH_MAP = Object.freeze(Object.fromEntries(
    [...SCENE_KEYS, 'image2.png', 'image.png'].map((scene) => [scene, HOUSE_FLOW_PATHS])
  ));

  // Kept so a card without a heat pump still resolves a path profile. The
  // shipped pictures already include the outdoor unit, so the geometry matches.
  const ORIGINAL_SCENE_PATH_OVERRIDES = Object.freeze({});
  const STANDARD_SCENE_FLOW_PATH_MAP = Object.freeze(Object.fromEntries(
    Object.entries(SCENE_FLOW_PATH_MAP).map(([scene, profile]) => [
      scene, Object.freeze({ ...profile, ...(ORIGINAL_SCENE_PATH_OVERRIDES[scene] || {}) })
    ])
  ));


  const DAY_CLEAR_IDLE_COMPONENTS = Object.freeze({
    'solar-label': Object.freeze({ x: -20, y: -94 }),
    'solar-power': Object.freeze({ x: -20, y: -72 }),
    'solar-guide': Object.freeze({ x1: -20, y1: -56, x2: -20, y2: 16 }),
    'grid-label': Object.freeze({ x: -14, y: 66 }),
    'grid-power': Object.freeze({ x: -14, y: 88 }),
    'grid-guide': Object.freeze({ x1: -14, y1: 106, x2: -14, y2: 144 }),
    'load-label': Object.freeze({ x: -20, y: -125 }),
    'load-power': Object.freeze({ x: -20, y: -103 }),
    'load-guide': Object.freeze({ x1: -20, y1: -85, x2: -56, y2: -66 }),
    'battery-label': Object.freeze({ x: -30, y: 82 }),
    'battery-power': Object.freeze({ x: -6, y: 104 }),
    'battery-arrow': Object.freeze({ x: 2, y: 104 }),
    'battery-pct': Object.freeze({ x: 10, y: 104 }),
    'battery-status': Object.freeze({ x: 30, y: 98 }),
    'battery-guide': Object.freeze({ x1: -38, y1: 42, x2: -38, y2: 70 }),
    'ev-label': Object.freeze({ x: -20, y: -138 }),
    'ev-power': Object.freeze({ x: -4, y: -110 }),
    'ev-pct': Object.freeze({ x: -6, y: 6 }),
    'ev-guide': Object.freeze({ x1: -22, y1: -100, x2: -22, y2: -30 }),
    'ev2-label': Object.freeze({ x: -8, y: -42 }),
    'ev2-power': Object.freeze({ x: 10, y: -20 }),
    'ev2-pct': Object.freeze({ x: 10, y: -2 }),
    'ev2-guide': Object.freeze({ x1: -10, y1: -30, x2: -10, y2: 0 })
  });

  const DAY_CLEAR_CHARGING_COMPONENTS = Object.freeze({
    'solar-label': Object.freeze({ x: 4, y: -76 }),
    'solar-power': Object.freeze({ x: 18, y: -52 }),
    'solar-guide': Object.freeze({ x1: 0, y1: -50, x2: 0, y2: 30 }),
    'grid-label': Object.freeze({ x: 8, y: 94 }),
    'grid-power': Object.freeze({ x: 28, y: 116 }),
    'grid-guide': Object.freeze({ x1: 6, y1: 36, x2: 6, y2: 80 }),
    'load-label': Object.freeze({ x: -20, y: -125 }),
    'load-power': Object.freeze({ x: -20, y: -103 }),
    'load-guide': Object.freeze({ x1: -20, y1: -85, x2: -56, y2: -66 }),
    'battery-label': Object.freeze({ x: -46, y: 100 }),
    'battery-power': Object.freeze({ x: -34, y: 122 }),
    'battery-pct': Object.freeze({ x: -14, y: 84 }),
    'battery-status': Object.freeze({ x: 12, y: 100 }),
    'battery-guide': Object.freeze({ x1: -44, y1: 52, x2: -44, y2: 80 }),
    'ev-label': Object.freeze({ x: 2, y: -118 }),
    'ev-power': Object.freeze({ x: 20, y: -100 }),
    'ev-pct': Object.freeze({ x: 2, y: -14 }),
    'ev-guide': Object.freeze({ x1: 0, y1: -98, x2: 0, y2: 4 }),
    'ev2-label': Object.freeze({ x: -18, y: -84 }),
    'ev2-power': Object.freeze({ x: 0, y: -60 }),
    'ev2-pct': Object.freeze({ x: 0, y: -42 }),
    'ev2-guide': Object.freeze({ x1: -16, y1: -70, x2: -16, y2: -12 })
  });

  const DAY_CLEAR_DUAL_CHARGING_COMPONENTS = Object.freeze({
    'solar-label': Object.freeze({ x: 9, y: -77 }),
    'solar-power': Object.freeze({ x: 10, y: -59 }),
    'solar-guide': Object.freeze({ x1: 0, y1: -50, x2: 0, y2: 30 }),
    'grid-label': Object.freeze({ x: 25, y: 100 }),
    'grid-power': Object.freeze({ x: 28, y: 116 }),
    'grid-guide': Object.freeze({ x1: 22, y1: 44, x2: 22, y2: 88 }),
    'load-label': Object.freeze({ x: 30, y: -135 }),
    'load-power': Object.freeze({ x: 30, y: -112 }),
    'load-guide': Object.freeze({ x1: 30, y1: -93, x2: -7, y2: -73 }),
    'battery-label': Object.freeze({ x: 15, y: 102 }),
    'battery-power': Object.freeze({ x: 14, y: 117 }),
    'battery-pct': Object.freeze({ x: 28, y: 83 }),
    'battery-status': Object.freeze({ x: 12, y: 100 }),
    'battery-guide': Object.freeze({ x1: 10, y1: 60, x2: 10, y2: 88 }),
    'ev-label': Object.freeze({ x: 14, y: -102 }),
    'ev-power': Object.freeze({ x: 22, y: -84 }),
    'ev-pct': Object.freeze({ x: 41, y: -5 }),
    'ev-guide': Object.freeze({ x1: 0, y1: -98, x2: 0, y2: 4 }),
    'ev2-label': Object.freeze({ x: -46, y: -101 }),
    'ev2-power': Object.freeze({ x: -41, y: -85 }),
    'ev2-pct': Object.freeze({ x: -30, y: -42 }),
    'ev2-guide': Object.freeze({ x1: -47, y1: -75, x2: -47, y2: -17 })
  });

  const SCENE_FLOW_COMPONENT_MAP = Object.freeze({
    'scene_day_clear_idle.png': DAY_CLEAR_IDLE_COMPONENTS,
    'scene_day_clear_charging.png': DAY_CLEAR_CHARGING_COMPONENTS,
    'scene_day_clear_dual_charging.png': DAY_CLEAR_DUAL_CHARGING_COMPONENTS,
    'image2.png': DAY_CLEAR_IDLE_COMPONENTS,
    'image.png': DAY_CLEAR_CHARGING_COMPONENTS,
    'scene_day_rain_idle.png': Object.freeze({
      'solar-label': Object.freeze({ x: -16, y: -112 }),
      'solar-power': Object.freeze({ x: 0, y: -86 }),
      'solar-guide': Object.freeze({ x1: -18, y1: -82, x2: -18, y2: -2 }),
      'grid-label': Object.freeze({ x: 24, y: 80 }),
      'grid-power': Object.freeze({ x: 42, y: 106 }),
      'grid-guide': Object.freeze({ x1: 22, y1: 32, x2: 22, y2: 62 }),
      'load-label': Object.freeze({ x: -32, y: -112 }),
      'load-power': Object.freeze({ x: -32, y: -91 }),
      'load-guide': Object.freeze({ x1: -32, y1: -75, x2: -65, y2: -58 }),
      'battery-label': Object.freeze({ x: -22, y: 88 }),
      'battery-power': Object.freeze({ x: -10, y: 112 }),
      'battery-pct': Object.freeze({ x: -12, y: 74 }),
      'battery-status': Object.freeze({ x: 36, y: 88 }),
      'battery-guide': Object.freeze({ x1: 0, y1: 12, x2: 0, y2: 42 }),
      'ev-label': Object.freeze({ x: -26, y: -132 }),
      'ev-power': Object.freeze({ x: -6, y: -106 }),
      'ev-pct': Object.freeze({ x: -6, y: -90 }),
      'ev-guide': Object.freeze({ x1: -26, y1: -94, x2: -26, y2: -22 }),
      'ev2-label': Object.freeze({ x: -14, y: -84 }),
      'ev2-power': Object.freeze({ x: 2, y: -62 }),
      'ev2-pct': Object.freeze({ x: 0, y: -44 }),
      'ev2-guide': Object.freeze({ x1: -16, y1: -72, x2: -16, y2: -18 })
    }),
    'scene_day_rain_charging.png': Object.freeze({
      'solar-label': Object.freeze({ x: 14, y: -106 }),
      'solar-power': Object.freeze({ x: 20, y: -86 }),
      'solar-guide': Object.freeze({ x1: 0, y1: -84, x2: 0, y2: -4 }),
      'grid-label': Object.freeze({ x: 6, y: 78 }),
      'grid-power': Object.freeze({ x: 24, y: 98 }),
      'grid-guide': Object.freeze({ x1: 6, y1: 32, x2: 6, y2: 62 }),
      'load-label': Object.freeze({ x: 12, y: -159 }),
      'load-power': Object.freeze({ x: 12, y: -136 }),
      'load-guide': Object.freeze({ x1: 12, y1: -117, x2: -26, y2: -97 }),
      'battery-label': Object.freeze({ x: -20, y: 82 }),
      'battery-power': Object.freeze({ x: -6, y: 106 }),
      'battery-pct': Object.freeze({ x: 4, y: 36 }),
      'battery-status': Object.freeze({ x: 40, y: 82 }),
      'battery-guide': Object.freeze({ x1: -12, y1: 28, x2: -12, y2: 70 }),
      'ev-label': Object.freeze({ x: -16, y: -142 }),
      'ev-power': Object.freeze({ x: 0, y: -118 }),
      'ev-pct': Object.freeze({ x: 14, y: -46 }),
      'ev-guide': Object.freeze({ x1: -18, y1: -114, x2: -20, y2: -24 }),
      'ev2-label': Object.freeze({ x: -22, y: -92 }),
      'ev2-power': Object.freeze({ x: -4, y: -68 }),
      'ev2-pct': Object.freeze({ x: 0, y: -48 }),
      'ev2-guide': Object.freeze({ x1: -20, y1: -78, x2: -22, y2: -24 })
    }),
    'scene_day_rain_dual_charging.png': Object.freeze({
      'solar-label': Object.freeze({ x: 14, y: -106 }),
      'solar-power': Object.freeze({ x: 20, y: -86 }),
      'solar-guide': Object.freeze({ x1: 0, y1: -84, x2: 0, y2: -4 }),
      'grid-label': Object.freeze({ x: 6, y: 78 }),
      'grid-power': Object.freeze({ x: 24, y: 98 }),
      'grid-guide': Object.freeze({ x1: 6, y1: 32, x2: 6, y2: 62 }),
      'load-label': Object.freeze({ x: 31, y: -136 }),
      'load-power': Object.freeze({ x: 31, y: -113 }),
      'load-guide': Object.freeze({ x1: 31, y1: -94, x2: -7, y2: -74 }),
      'battery-label': Object.freeze({ x: -14, y: 93 }),
      'battery-power': Object.freeze({ x: -12, y: 113 }),
      'battery-pct': Object.freeze({ x: 13, y: 64 }),
      'battery-status': Object.freeze({ x: 40, y: 82 }),
      'battery-guide': Object.freeze({ x1: -12, y1: 37, x2: -12, y2: 79 }),
      'ev-label': Object.freeze({ x: -7, y: -132 }),
      'ev-power': Object.freeze({ x: 0, y: -118 }),
      'ev-pct': Object.freeze({ x: 14, y: -46 }),
      'ev-guide': Object.freeze({ x1: -18, y1: -114, x2: -20, y2: -24 }),
      'ev2-label': Object.freeze({ x: -22, y: -92 }),
      'ev2-power': Object.freeze({ x: -4, y: -68 }),
      'ev2-pct': Object.freeze({ x: 0, y: -48 }),
      'ev2-guide': Object.freeze({ x1: -20, y1: -78, x2: -22, y2: -24 })
    }),
    'scene_night_clear_idle.png': Object.freeze({
      'solar-label': Object.freeze({ x: 4, y: -110 }),
      'solar-power': Object.freeze({ x: 20, y: -86 }),
      'solar-guide': Object.freeze({ x1: 0, y1: -92, x2: 0, y2: -12 }),
      'grid-label': Object.freeze({ x: 62, y: -14 }),
      'grid-power': Object.freeze({ x: 62, y: 8 }),
      'grid-guide': Object.freeze({ x1: 62, y1: 30, x2: 62, y2: 60 }),
      'load-label': Object.freeze({ x: -20, y: -125 }),
      'load-power': Object.freeze({ x: -20, y: -103 }),
      'load-guide': Object.freeze({ x1: -20, y1: -85, x2: -56, y2: -66 }),
      'battery-label': Object.freeze({ x: -34, y: 96 }),
      'battery-power': Object.freeze({ x: -18, y: 122 }),
      'battery-pct': Object.freeze({ x: -12, y: 80 }),
      'battery-status': Object.freeze({ x: 28, y: 96 }),
      'battery-guide': Object.freeze({ x1: -38, y1: 54, x2: -38, y2: 84 }),
      'ev-label': Object.freeze({ x: -22, y: -110 }),
      'ev-power': Object.freeze({ x: -6, y: -82 }),
      'ev-pct': Object.freeze({ x: 2, y: -24 }),
      'ev-guide': Object.freeze({ x1: -18, y1: -72, x2: -18, y2: -6 }),
      'ev2-label': Object.freeze({ x: -14, y: -76 }),
      'ev2-power': Object.freeze({ x: 2, y: -54 }),
      'ev2-pct': Object.freeze({ x: 4, y: -34 }),
      'ev2-guide': Object.freeze({ x1: -12, y1: -60, x2: -12, y2: -12 })
    }),
    'scene_night_clear_charging.png': Object.freeze({
      'solar-label': Object.freeze({ x: 4, y: -114 }),
      'solar-power': Object.freeze({ x: 18, y: -88 }),
      'solar-guide': Object.freeze({ x1: 0, y1: -92, x2: 0, y2: -12 }),
      'grid-label': Object.freeze({ x: 36, y: 74 }),
      'grid-power': Object.freeze({ x: 54, y: 100 }),
      'grid-guide': Object.freeze({ x1: 34, y1: 30, x2: 34, y2: 60 }),
      'load-label': Object.freeze({ x: 11, y: -151 }),
      'load-power': Object.freeze({ x: 11, y: -128 }),
      'load-guide': Object.freeze({ x1: 11, y1: -109, x2: -27, y2: -90 }),
      'battery-label': Object.freeze({ x: -6, y: 96 }),
      'battery-power': Object.freeze({ x: 8, y: 118 }),
      'battery-pct': Object.freeze({ x: 18, y: 70 }),
      'battery-status': Object.freeze({ x: 54, y: 96 }),
      'battery-guide': Object.freeze({ x1: -8, y1: 44, x2: -8, y2: 74 }),
      'ev-label': Object.freeze({ x: 10, y: -110 }),
      'ev-power': Object.freeze({ x: 26, y: -86 }),
      'ev-pct': Object.freeze({ x: 32, y: -34 }),
      'ev-guide': Object.freeze({ x1: 8, y1: -78, x2: 10, y2: -30 }),
      'ev2-label': Object.freeze({ x: -10, y: -78 }),
      'ev2-power': Object.freeze({ x: 6, y: -56 }),
      'ev2-pct': Object.freeze({ x: 8, y: -36 }),
      'ev2-guide': Object.freeze({ x1: -8, y1: -64, x2: -10, y2: -22 })
    }),
    'scene_night_clear_dual_charging.png': Object.freeze({
      'solar-label': Object.freeze({ x: 4, y: -114 }),
      'solar-power': Object.freeze({ x: 18, y: -88 }),
      'solar-guide': Object.freeze({ x1: 0, y1: -92, x2: 0, y2: -12 }),
      'grid-label': Object.freeze({ x: 23, y: 98 }),
      'grid-power': Object.freeze({ x: 29, y: 115 }),
      'grid-guide': Object.freeze({ x1: 24, y1: 60, x2: 24, y2: 90 }),
      'load-label': Object.freeze({ x: 38, y: -151 }),
      'load-power': Object.freeze({ x: 38, y: -127 }),
      'load-guide': Object.freeze({ x1: 38, y1: -107, x2: -2, y2: -86 }),
      'battery-label': Object.freeze({ x: -6, y: 96 }),
      'battery-power': Object.freeze({ x: 8, y: 118 }),
      'battery-pct': Object.freeze({ x: 18, y: 70 }),
      'battery-status': Object.freeze({ x: 54, y: 96 }),
      'battery-guide': Object.freeze({ x1: -8, y1: 44, x2: -8, y2: 74 }),
      'ev-label': Object.freeze({ x: 10, y: -110 }),
      'ev-power': Object.freeze({ x: 26, y: -86 }),
      'ev-pct': Object.freeze({ x: 32, y: -34 }),
      'ev-guide': Object.freeze({ x1: 8, y1: -78, x2: 10, y2: -30 }),
      'ev2-label': Object.freeze({ x: -10, y: -78 }),
      'ev2-power': Object.freeze({ x: 6, y: -56 }),
      'ev2-pct': Object.freeze({ x: 8, y: -36 }),
      'ev2-guide': Object.freeze({ x1: -8, y1: -64, x2: -10, y2: -22 })
    }),
    'scene_night_rain_idle.png': Object.freeze({
      'solar-label': Object.freeze({ x: 2, y: -100 }),
      'solar-power': Object.freeze({ x: 20, y: -80 }),
      'solar-guide': Object.freeze({ x1: 0, y1: -80, x2: 0, y2: 0 }),
      'grid-label': Object.freeze({ x: 0, y: 76 }),
      'grid-power': Object.freeze({ x: 20, y: 102 }),
      'grid-guide': Object.freeze({ x1: 0, y1: 34, x2: 0, y2: 64 }),
      'load-label': Object.freeze({ x: -28, y: -129 }),
      'load-power': Object.freeze({ x: -28, y: -109 }),
      'load-guide': Object.freeze({ x1: -28, y1: -92, x2: -62, y2: -74 }),
      'battery-label': Object.freeze({ x: -36, y: 98 }),
      'battery-power': Object.freeze({ x: -20, y: 120 }),
      'battery-pct': Object.freeze({ x: -12, y: 70 }),
      'battery-status': Object.freeze({ x: 24, y: 98 }),
      'battery-guide': Object.freeze({ x1: -38, y1: 48, x2: -38, y2: 78 }),
      'ev-label': Object.freeze({ x: -12, y: -108 }),
      'ev-power': Object.freeze({ x: 2, y: -84 }),
      'ev-pct': Object.freeze({ x: 2, y: -32 }),
      'ev-guide': Object.freeze({ x1: -20, y1: -78, x2: -20, y2: -48 }),
      'ev2-label': Object.freeze({ x: -14, y: -76 }),
      'ev2-power': Object.freeze({ x: 4, y: -54 }),
      'ev2-pct': Object.freeze({ x: 6, y: -36 }),
      'ev2-guide': Object.freeze({ x1: -14, y1: -60, x2: -14, y2: -24 })
    }),
    'scene_night_rain_charging.png': Object.freeze({
      'solar-label': Object.freeze({ x: -22, y: -104 }),
      'solar-power': Object.freeze({ x: -2, y: -82 }),
      'solar-guide': Object.freeze({ x1: -22, y1: -78, x2: -22, y2: 2 }),
      'grid-label': Object.freeze({ x: 10, y: 90 }),
      'grid-power': Object.freeze({ x: 28, y: 112 }),
      'grid-guide': Object.freeze({ x1: 8, y1: 42, x2: 8, y2: 72 }),
      'load-label': Object.freeze({ x: -23, y: -121 }),
      'load-power': Object.freeze({ x: -23, y: -99 }),
      'load-guide': Object.freeze({ x1: -23, y1: -81, x2: -58, y2: -63 }),
      'battery-label': Object.freeze({ x: -18, y: 92 }),
      'battery-power': Object.freeze({ x: -8, y: 114 }),
      'battery-pct': Object.freeze({ x: -10, y: 74 }),
      'battery-status': Object.freeze({ x: 42, y: 92 }),
      'battery-guide': Object.freeze({ x1: -30, y1: 52, x2: -30, y2: 82 }),
      'ev-label': Object.freeze({ x: -18, y: -110 }),
      'ev-power': Object.freeze({ x: -2, y: -88 }),
      'ev-pct': Object.freeze({ x: 2, y: -28 }),
      'ev-guide': Object.freeze({ x1: -22, y1: -82, x2: -22, y2: -40 }),
      'ev2-label': Object.freeze({ x: -16, y: -80 }),
      'ev2-power': Object.freeze({ x: 2, y: -58 }),
      'ev2-pct': Object.freeze({ x: 4, y: -38 }),
      'ev2-guide': Object.freeze({ x1: -18, y1: -68, x2: -18, y2: -28 })
    }),
    'scene_night_rain_dual_charging.png': Object.freeze({
      'solar-label': Object.freeze({ x: -16, y: -99 }),
      'solar-power': Object.freeze({ x: -14, y: -82 }),
      'solar-guide': Object.freeze({ x1: -22, y1: -78, x2: -22, y2: 2 }),
      'grid-label': Object.freeze({ x: 0, y: 98 }),
      'grid-power': Object.freeze({ x: 6, y: 114 }),
      'grid-guide': Object.freeze({ x1: -15, y1: 58, x2: -15, y2: 88 }),
      'load-label': Object.freeze({ x: 32, y: -137 }),
      'load-power': Object.freeze({ x: 32, y: -114 }),
      'load-guide': Object.freeze({ x1: 32, y1: -95, x2: -6, y2: -75 }),
      'battery-label': Object.freeze({ x: 2, y: 106 }),
      'battery-power': Object.freeze({ x: -1, y: 121 }),
      'battery-pct': Object.freeze({ x: 46, y: 77 }),
      'battery-status': Object.freeze({ x: 42, y: 92 }),
      'battery-guide': Object.freeze({ x1: 2, y1: 62, x2: 2, y2: 92 }),
      'ev-label': Object.freeze({ x: 17, y: -93 }),
      'ev-power': Object.freeze({ x: 22, y: -75 }),
      'ev-pct': Object.freeze({ x: 44, y: -15 }),
      'ev-guide': Object.freeze({ x1: 13, y1: -68, x2: 13, y2: -26 }),
      'ev2-label': Object.freeze({ x: -13, y: -90 }),
      'ev2-power': Object.freeze({ x: -8, y: -72 }),
      'ev2-pct': Object.freeze({ x: 21, y: -28 }),
      'ev2-guide': Object.freeze({ x1: -18, y1: -68, x2: -18, y2: -28 })
    })
  });

  // Legacy scene aliases without anchors keep their original geometry when no
  // heat pump is configured.
  const ORIGINAL_SCENE_COMPONENT_OVERRIDES = Object.freeze({
    "image2.png": Object.freeze({
      "grid-label": Object.freeze({"x":4,"y":-14}),
      "grid-power": Object.freeze({"x":4,"y":8}),
      "grid-guide": Object.freeze({"x1":4,"y1":26,"x2":4,"y2":64}),
      "load-label": Object.freeze({"x":-32,"y":-64}),
      "load-power": Object.freeze({"x":-32,"y":-42}),
      "load-guide": Object.freeze({"x1":-32,"y1":-6,"x2":-32,"y2":68})
    }),
    "image.png": Object.freeze({
      "load-label": Object.freeze({"x":-32,"y":-20}),
      "load-power": Object.freeze({"x":-12,"y":2}),
      "load-guide": Object.freeze({"x1":-32,"y1":2,"x2":-32,"y2":66})
    })
  });
  // Where the scene paths meet the artwork, identical in the renders with and
  // without heat pump:
  //   home      end of line-junction-home-load (left edge of the distribution
  //             box, which is the four-pane window block without a heat pump)
  //   battery   start of line-battery-load (top-right corner of the battery)
  //   gridCable point on line-grid-load, on the visible ground cable, high
  //             enough to leave room for a guide and text below it
  //   ev, ev2   end of line-wallbox-ev / line-wallbox-ev2 (the car's plug)
  // The guides are derived from these so each one drops vertically onto its
  // object.
  // Same camera in every shipped picture. Guides land on the left wall,
  // the battery cabinet, the ground cable, and the two driveway cars.
  const HOUSE_ANCHORS = Object.freeze({
    home: [77, 275],
    battery: [405, 308],
    gridCable: [520, 352],
    ev: [155, 379],
    ev2: [470, 372]
  });
  const SCENE_ANCHORS = Object.freeze(Object.fromEntries(
    SCENE_KEYS.map((scene) => [scene, HOUSE_ANCHORS])
  ));
  // Node group origins from the card markup (translate(...) of each node).
  const FLOW_LAYOUT_ORIGINS = Object.freeze({
    load: Object.freeze({ x: 160, y: 250 }),
    battery: Object.freeze({ x: 392, y: 338 }),
    grid: Object.freeze({ x: 500, y: 355 }),
    ev: Object.freeze({ x: 155, y: 375 }),
    ev2: Object.freeze({ x: 470, y: 368 })
  });
  // Vertical rhythm shared by every derived text block.
  const LAYOUT_LINE_GAP = 22;
  const LAYOUT_GUIDE_TEXT_GAP = 12;

  const layoutPoint = (x, y) => Object.freeze({ x: Math.round(x), y: Math.round(y) });
  const layoutSegment = (x1, y1, x2, y2) => Object.freeze({
    x1: Math.round(x1), y1: Math.round(y1), x2: Math.round(x2), y2: Math.round(y2)
  });
  // The dual-charging renders show the house ~8% larger.
  const anchorScale = (anchors) => (anchors.dual ? 1.08 : 1);

  // Text block above a vertical guide that ends just above the target point.
  // Coordinates are absolute scene units; `origin` converts them to the node.
  function textAboveTarget(prefix, origin, x, targetY, guideLength) {
    const guideBottom = targetY - origin.y;
    const guideTop = guideBottom - guideLength;
    const powerY = guideTop - LAYOUT_GUIDE_TEXT_GAP;
    const localX = x - origin.x;
    return {
      [`${prefix}-label`]: layoutPoint(localX, powerY - LAYOUT_LINE_GAP),
      [`${prefix}-power`]: layoutPoint(localX, powerY),
      [`${prefix}-guide`]: layoutSegment(localX, guideTop, localX, guideBottom)
    };
  }

  // Battery: text below the battery, guide centred on it and reaching up into
  // its lower face.
  function batteryAnchoredComponents(anchors) {
    const s = anchorScale(anchors);
    const o = FLOW_LAYOUT_ORIGINS;
    const battX = anchors.battery[0] - 13 * s - o.battery.x;
    const battBottom = anchors.battery[1] + 54 * s - o.battery.y;
    return {
      'battery-label': layoutPoint(battX, battBottom + 20),
      'battery-power': layoutPoint(battX - 8, battBottom + 38),
      'battery-guide': layoutSegment(battX, battBottom - 14, battX, battBottom + 6)
    };
  }

  // Grid: text below the ground cable, guide rising vertically onto it.
  function gridAnchoredComponents(anchors) {
    const o = FLOW_LAYOUT_ORIGINS;
    const x = anchors.gridCable[0] - o.grid.x;
    const y = anchors.gridCable[1] - o.grid.y;
    return {
      'grid-label': layoutPoint(x, y + 34),
      'grid-power': layoutPoint(x, y + 34 + LAYOUT_LINE_GAP - 4),
      'grid-guide': layoutSegment(x, y + 3, x, y + 22)
    };
  }

  // Top of the gable window in the heat-pump night renders where it is lit and
  // reaches under EV 1's value row.
  const HEAT_PUMP_LIT_WINDOW_TOP = Object.freeze({
    'scene_night_clear_charging.png': 194,
    'scene_night_clear_dual_charging.png': 192,
    'scene_night_rain_dual_charging.png': 192
  });

  // The two cars sit on opposite sides of the driveway, so each label hangs
  // above its own car instead of stacking on the left.
  function evAnchoredComponents(anchors) {
    const o = FLOW_LAYOUT_ORIGINS;
    return {
      ...textAboveTarget('ev', o.ev, anchors.ev[0], anchors.ev[1] - 4, 48),
      ...textAboveTarget('ev2', o.ev2, anchors.ev2[0], anchors.ev2[1] - 4, 48)
    };
  }

  // Home: vertical guide down onto the centre of the four-pane window block
  // (scenes without heat pump) or onto the distribution box (heat-pump scenes).
  function homeAnchoredComponents(anchors, heatPump) {
    const s = anchorScale(anchors);
    const x = anchors.home[0] + (heatPump ? 10 : 23) * s;
    const top = anchors.home[1] - (heatPump ? 13 : 33) * s;
    return textAboveTarget('load', FLOW_LAYOUT_ORIGINS.load, x, top - 2, heatPump ? 64 : 44);
  }

  // Solar text sits a little lower than the hand-placed originals, closer to
  // the roof; the guide keeps its end on the panels.
  const SOLAR_TEXT_DROP = 20;
  function loweredSolarComponents(profile) {
    const label = profile['solar-label'];
    const power = profile['solar-power'];
    const guide = profile['solar-guide'];
    if (!label || !power || !guide) return {};
    const topAttr = guide.y1 <= guide.y2 ? 'y1' : 'y2';
    return {
      'solar-label': layoutPoint(label.x, label.y + SOLAR_TEXT_DROP),
      'solar-power': layoutPoint(power.x, power.y + SOLAR_TEXT_DROP),
      'solar-guide': Object.freeze({ ...guide, [topAttr]: guide[topAttr] + SOLAR_TEXT_DROP })
    };
  }

  const HOUSE_SOLAR_COMPONENTS = Object.freeze({
    'solar-label': Object.freeze({ x: 0, y: -104 }),
    'solar-power': Object.freeze({ x: 0, y: -82 }),
    'solar-guide': Object.freeze({ x1: 0, y1: -70, x2: 0, y2: -8 })
  });

  function sceneAnchoredComponents(scene, heatPump, profile) {
    const anchors = SCENE_ANCHORS[scene];
    if (!anchors) return {};
    return {
      ...HOUSE_SOLAR_COMPONENTS,
      ...batteryAnchoredComponents(anchors),
      ...gridAnchoredComponents(anchors),
      ...evAnchoredComponents(anchors),
      ...homeAnchoredComponents(anchors, heatPump)
    };
  }

  const STANDARD_SCENE_FLOW_COMPONENT_MAP = Object.freeze(Object.fromEntries(
    Object.entries(SCENE_FLOW_COMPONENT_MAP).map(([scene, profile]) => [
      scene, Object.freeze({
        ...profile,
        ...(ORIGINAL_SCENE_COMPONENT_OVERRIDES[scene] || {}),
        ...sceneAnchoredComponents(scene, false, profile)
      })
    ])
  ));

  // Heat pump artwork box relative to its node origin (see #heat-pump-icon).
  const HEAT_PUMP_ICON = Object.freeze({ right: 35, top: -54 });
  // The label sits beside the unit on the open ground. Above the unit it would
  // cross the high-contrast roof eave in most renders.
  // Label sits on the wall just above the outdoor unit.
  const HEAT_PUMP_COMPONENTS = Object.freeze({
    'heat-pump-label': Object.freeze({ x: 8, y: -72 }),
    'heat-pump-power': Object.freeze({ x: 8, y: -52 }),
    'heat-pump-guide': Object.freeze({ x1: 8, y1: -42, x2: 8, y2: -16 })
  });
  // The dual-charging frames leave too little room right of the unit, so the
  // text sits above it with a vertical guide. It is nudged right at runtime
  // just far enough to clear the home guide dropping onto the distribution
  // box on the unit's left (see _fitHeatPumpTextToViewBox).
  const HEAT_PUMP_SCENE_COMPONENT_OVERRIDES = Object.freeze({});

  const SCENE_COMPONENTS_WITH_HEAT_PUMP = Object.freeze(Object.fromEntries(
    Object.entries(SCENE_FLOW_COMPONENT_MAP).map(([scene, components]) => [
      scene, Object.freeze({
        ...components,
        ...sceneAnchoredComponents(scene, true, components),
        ...HEAT_PUMP_COMPONENTS,
        ...(HEAT_PUMP_SCENE_COMPONENT_OVERRIDES[scene] || {})
      })
    ])
  ));

  const POSITION_EDITOR_SCENES = Object.freeze(
    Object.keys(SCENE_COMPONENTS_WITH_HEAT_PUMP)
      .filter((key) => key.startsWith('scene_'))
      .map((key) => Object.freeze({
        key,
        label: key.replace(/^scene_/, '').replace(/\.png$/, '').replace(/_/g, ' ')
      }))
  );

  const POSITION_EDITOR_GROUPS = Object.freeze([
    Object.freeze({ title: 'Solar', node: 'solar', label: 'solar-label', power: 'solar-power', guide: 'solar-guide' }),
    Object.freeze({ title: 'Grid', node: 'grid', label: 'grid-label', power: 'grid-power', guide: 'grid-guide' }),
    Object.freeze({ title: 'Home', node: 'load', label: 'load-label', power: 'load-power', guide: 'load-guide' }),
    Object.freeze({
      title: 'Battery', node: 'battery', label: 'battery-label', power: 'battery-power',
      guide: 'battery-guide', arrow: 'battery-arrow', pct: 'battery-pct'
    }),
    Object.freeze({
      title: 'EV 1', node: 'ev', label: 'ev-label', power: 'ev-power',
      guide: 'ev-guide', arrow: 'ev-arrow', pct: 'ev-pct', scene: 'charging'
    }),
    Object.freeze({
      title: 'EV 2', node: 'ev2', label: 'ev2-label', power: 'ev2-power',
      guide: 'ev2-guide', arrow: 'ev2-arrow', pct: 'ev2-pct', scene: 'dual_charging'
    }),
    Object.freeze({ title: 'Heat Pump', node: 'heat-pump', label: 'heat-pump-label', power: 'heat-pump-power', guide: 'heat-pump-guide' })
  ]);

  // Nodes whose label and value the card centres on the guide's x1
  // (see GUIDE_ALIGNED_TEXT_PAIRS).
  const POSITION_EDITOR_ALIGNED_NODES = new Set(['solar', 'grid', 'load', 'ev', 'ev2']);

  const POSITION_EDITOR_GROUP_I18N_KEYS = Object.freeze({
    solar: 'card.node.solar',
    grid: 'card.node.grid',
    load: 'card.node.home',
    battery: 'card.node.battery',
    ev: 'card.node.ev',
    ev2: 'card.node.ev',
    'heat-pump': 'card.node.heat_pump'
  });

  const POSITION_EDITOR_NODE_ORIGINS = Object.freeze({
    solar: Object.freeze({ x: 392, y: 200 }),
    grid: Object.freeze({ x: 500, y: 355 }),
    load: Object.freeze({ x: 160, y: 250 }),
    battery: Object.freeze({ x: 392, y: 338 }),
    ev: Object.freeze({ x: 155, y: 375 }),
    ev2: Object.freeze({ x: 470, y: 368 }),
    'heat-pump': Object.freeze({ x: 460, y: 356 }),
    inverter: Object.freeze({ x: 426, y: 322 })
  });

  // Every shipped scene uses the same camera, so the unit stays put.
  const HEAT_PUMP_DEFAULT_ORIGIN = POSITION_EDITOR_NODE_ORIGINS['heat-pump'];
  const HEAT_PUMP_SCENE_ORIGINS = Object.freeze({});

  function heatPumpOrigin(sceneKey, config) {
    const layout = config ? layoutFor(config) : null;
    if (layout) return layout.heatPumpSceneOrigins[sceneKey] || layout.heatPumpDefaultOrigin;
    return HEAT_PUMP_SCENE_ORIGINS[sceneKey] || HEAT_PUMP_DEFAULT_ORIGIN;
  }

  const PHOTOREAL_LAYOUT = Object.freeze({
    sceneFlowPathMap: SCENE_FLOW_PATH_MAP,
    standardSceneFlowPathMap: STANDARD_SCENE_FLOW_PATH_MAP,
    sceneFlowComponentMap: SCENE_COMPONENTS_WITH_HEAT_PUMP,
    standardSceneFlowComponentMap: STANDARD_SCENE_FLOW_COMPONENT_MAP,
    nodeOrigins: POSITION_EDITOR_NODE_ORIGINS,
    layoutOrigins: FLOW_LAYOUT_ORIGINS,
    heatPumpSceneOrigins: HEAT_PUMP_SCENE_ORIGINS,
    heatPumpDefaultOrigin: HEAT_PUMP_DEFAULT_ORIGIN
  });

  const CLASSIC_LAYOUT = (() => {
  const DAY_CLEAR_IDLE_PATHS = Object.freeze({
      'line-solar-load': 'M 346 287 Q 349 289 351 295 L 352 338',
      'line-solar-grid': 'M 346 287 Q 349 289 351 295 L 352 378 L 436 404',
      'line-solar-battery': 'M 346 287 Q 349 289 351 295 L 352 338 L 310 348',
      'line-grid-load': 'M 434 402 Q 434 402 351 375 Q 352 340 351 341',
      'line-grid-battery': 'M 352 338 L 310 348',
      'line-battery-load': 'M 310 348 Q 353 339 352 338',
      'line-junction-home-load': 'M 354 338 Q 386 330 408 324',
      'line-wallbox-ev': 'M 164 322 Q 160 368 182 344',
      'line-wallbox-ev2': 'M 148 312 Q 126 310 112 316'
  });

  const DAY_CLEAR_CHARGING_PATHS = Object.freeze({
      'line-solar-load': 'M 346 287 Q 349 289 351 295 L 352 338',
      'line-solar-grid': 'M 346 287 Q 349 289 351 295 L 352 374 L 434 402',
      'line-solar-battery': 'M 346 287 Q 349 289 351 295 L 352 340 L 312 348',
      'line-grid-load': 'M 434 402 Q 434 402 351 375 Q 352 340 351 341',
      'line-grid-battery': 'M 352 340 L 312 348',
      'line-battery-load': 'M 310 348 Q 353 339 352 338',
      'line-junction-home-load': 'M 354 338 Q 386 330 408 324',
      'line-wallbox-ev': 'M 164 322 Q 160 368 182 344',
      'line-wallbox-ev2': 'M 148 312 Q 126 310 112 316'
  });

  const DAY_CLEAR_DUAL_CHARGING_PATHS = Object.freeze({
      'line-solar-load': 'M 392 284 Q 396 286 398 292 L 401 302 401 337',
      'line-solar-grid': 'M 392 284 Q 396 286 398 292 L 400 378 476 402',
      'line-solar-battery': 'M 392 284 Q 396 286 398 292 L 398 338 L 355 347',
      'line-grid-load': 'M 490 407 Q 441 391 399 376 400 358 400 337',
      'line-grid-battery': 'M 398 338 L 355 347',
      'line-battery-load': 'M 355 347 Q 383 342 398 338',
      'line-junction-home-load': 'M 401 338 Q 428 332 456 325',
      'line-heat-pump': 'M 399 345 L 497 323',
      'line-wallbox-ev': 'M 203 323 Q 200 381 220 340',
      'line-wallbox-ev2': 'M 174 310 Q 161 384 126 315'
  });

  const SCENE_FLOW_PATH_MAP = Object.freeze({
    'scene_day_clear_idle.png': DAY_CLEAR_IDLE_PATHS,
    'scene_day_clear_charging.png': DAY_CLEAR_CHARGING_PATHS,
    'scene_day_clear_dual_charging.png': DAY_CLEAR_DUAL_CHARGING_PATHS,
    'image2.png': DAY_CLEAR_IDLE_PATHS,
    'image.png': DAY_CLEAR_CHARGING_PATHS,
    'scene_day_rain_idle.png': Object.freeze({
      'line-solar-load': 'M 343 286 Q 346 288 347 294 L 352 338',
      'line-solar-grid': 'M 343 286 Q 346 288 347 294 L 352 376 L 436 402',
      'line-solar-battery': 'M 343 286 Q 346 288 347 294 L 352 330 L 310 342',
      'line-grid-load': 'M 434 402 Q 434 402 351 375 Q 352 340 351 341',
      'line-grid-battery': 'M 352 330 L 310 342',
      'line-battery-load': 'M 310 342 Q 352 334 352 330',
      'line-junction-home-load': 'M 350 332 Q 386 326 410 318',
      'line-heat-pump': 'M 348 339 L 435 319',
      'line-wallbox-ev': 'M 164 314 Q 160 368 182 344',
      'line-wallbox-ev2': 'M 148 304 Q 126 302 112 308'
    }),
    'scene_day_rain_charging.png': Object.freeze({
      'line-solar-load': 'M 374 260 Q 377 262 379 269 L 382 314',
      'line-solar-grid': 'M 374 260 Q 377 262 379 269 L 382 354 L 468 378',
      'line-solar-battery': 'M 374 260 Q 377 262 379 269 L 382 314 L 336 324',
      'line-grid-load': 'M 464 378 Q 464 376 382 354 Q 382 336 382 314',
      'line-grid-battery': 'M 382 314 L 336 324',
      'line-battery-load': 'M 336 324 Q 368 318 382 314',
      'line-junction-home-load': 'M 382 314 Q 410 308 438 302',
      'line-heat-pump': 'M 380 321 L 479 300',
      'line-wallbox-ev': 'M 174 296 Q 164 342 188 314',
      'line-wallbox-ev2': 'M 164 286 Q 134 280 106 292'
    }),
    'scene_day_rain_dual_charging.png': Object.freeze({
      'line-solar-load': 'M 392 284 Q 395 286 397 292 L 400 305 400 337',
      'line-solar-grid': 'M 392 284 Q 395 286 397 292 L 399 378 497 411',
      'line-solar-battery': 'M 392 284 Q 395 286 397 292 L 401 338 L 354 348',
      'line-grid-load': 'M 532 420 Q 471 402 398 377 399 354 400 334',
      'line-grid-battery': 'M 401 338 L 354 348',
      'line-battery-load': 'M 354 348 Q 380 342 401 338',
      'line-junction-home-load': 'M 400 337 Q 427 331 458 324',
      'line-heat-pump': 'M 399 345 L 497 323',
      'line-wallbox-ev': 'M 204 322 Q 202 376 216 345',
      'line-wallbox-ev2': 'M 171 310 Q 170 378 128 322'
    }),
    'scene_night_clear_idle.png': Object.freeze({
      'line-solar-load': 'M 346 287 Q 349 289 351 295 L 352 338',
      'line-solar-grid': 'M 346 287 Q 349 289 351 295 L 352 376 L 440 406',
      'line-solar-battery': 'M 346 287 Q 349 289 351 295 L 352 338 L 310 348',
      'line-grid-load': 'M 434 402 Q 434 402 351 375 Q 352 340 351 341',
      'line-grid-battery': 'M 352 338 L 310 348',
      'line-battery-load': 'M 310 348 Q 353 339 352 338',
      'line-junction-home-load': 'M 354 338 Q 386 330 408 324',
      'line-wallbox-ev': 'M 164 322 Q 160 368 182 344',
      'line-wallbox-ev2': 'M 150 314 Q 128 312 112 318'
    }),
    'scene_night_clear_charging.png': Object.freeze({
      'line-solar-load': 'M 373 267 Q 376 269 378 275 L 382 322',
      'line-solar-grid': 'M 373 267 Q 376 269 378 275 L 382 360 L 480 392',
      'line-solar-battery': 'M 373 267 Q 376 269 378 275 L 382 322 L 336 330',
      'line-grid-load': 'M 478 390 Q 454 384 382 360 Q 382 334 382 326',
      'line-grid-battery': 'M 382 322 L 336 330',
      'line-battery-load': 'M 336 330 Q 380 324 382 322',
      'line-junction-home-load': 'M 382 322 Q 416 316 434 310',
      'line-heat-pump': 'M 380 329 L 478 306',
      'line-wallbox-ev': 'M 192 304 Q 184 352 206 326',
      'line-wallbox-ev2': 'M 180 294 Q 148 286 118 300'
    }),
    'scene_night_clear_dual_charging.png': Object.freeze({
      'line-solar-load': 'M 393 278 Q 396 281 398 287 L 401 305 401 336',
      'line-solar-grid': 'M 393 278 Q 396 281 398 287 L 400 378 480 401',
      'line-solar-battery': 'M 393 278 Q 396 281 398 287 L 400 336 L 353 346',
      'line-grid-load': 'M 511 413 Q 454 397 401 378 400 356 399 337',
      'line-grid-battery': 'M 400 336 L 353 346',
      'line-battery-load': 'M 353 346 Q 383 340 400 336',
      'line-junction-home-load': 'M 402 336 Q 435 329 458 323',
      'line-heat-pump': 'M 399 345 L 497 323',
      'line-wallbox-ev': 'M 204 321 Q 199 376 221 341',
      'line-wallbox-ev2': 'M 174 310 Q 154 390 127 317'
    }),
    'scene_night_rain_idle.png': Object.freeze({
      'line-solar-load': 'M 344 273 Q 347 275 349 280 L 352 338',
      'line-solar-grid': 'M 344 273 Q 347 275 349 280 L 354 366 L 432 392',
      'line-solar-battery': 'M 344 273 Q 347 275 349 280 L 354 322 L 310 330',
      'line-grid-load': 'M 430 392 Q 432 394 356 366 Q 354 340 352 322',
      'line-grid-battery': 'M 354 322 L 310 330',
      'line-battery-load': 'M 310 330 Q 354 322 354 322',
      'line-junction-home-load': 'M 352 324 Q 388 316 406 312',
      'line-heat-pump': 'M 349 327 L 439 306',
      'line-wallbox-ev': 'M 166 310 Q 160 354 184 334',
      'line-wallbox-ev2': 'M 150 300 Q 126 296 110 306'
    }),
    'scene_night_rain_charging.png': Object.freeze({
      'line-solar-load': 'M 345 288 Q 348 290 350 296 L 352 338',
      'line-solar-grid': 'M 345 288 Q 348 290 350 296 L 350 376 L 434 402',
      'line-solar-battery': 'M 345 288 Q 348 290 350 296 L 352 338 L 310 348',
      'line-grid-load': 'M 434 402 Q 434 402 351 375 Q 352 340 351 341',
      'line-grid-battery': 'M 352 338 L 310 348',
      'line-battery-load': 'M 310 348 Q 353 339 352 338',
      'line-junction-home-load': 'M 352 334 Q 386 326 410 320',
      'line-heat-pump': 'M 351 345 L 444 323',
      'line-wallbox-ev': 'M 164 314 Q 160 356 182 332',
      'line-wallbox-ev2': 'M 150 304 Q 128 300 112 308'
    }),
    'scene_night_rain_dual_charging.png': Object.freeze({
      'line-solar-load': 'M 393 283 Q 396 285 398 291 L 398 300 398 338',
      'line-solar-grid': 'M 393 283 Q 396 285 398 291 L 398 376 470 400',
      'line-solar-battery': 'M 393 283 Q 396 285 398 291 L 401 337 L 355 347',
      'line-grid-load': 'M 504 409 Q 452 391 398 376 399 357 400 338',
      'line-grid-battery': 'M 401 337 L 355 347',
      'line-battery-load': 'M 355 347 Q 382 342 401 337',
      'line-junction-home-load': 'M 401 336 Q 431 329 458 323',
      'line-heat-pump': 'M 399 345 L 497 323',
      'line-wallbox-ev': 'M 204 322 Q 199 380 223 338',
      'line-wallbox-ev2': 'M 173 310 Q 156 388 129 317'
    })
  });

  // Keep the original scene geometry for cards without a configured heat pump.
  const ORIGINAL_SCENE_PATH_OVERRIDES = Object.freeze({
    "scene_day_clear_idle.png": Object.freeze({
      "line-solar-load": "M 351 292 L 352 338 L 352 338",
      "line-solar-grid": "M 350 292 L 352 378 L 436 404",
      "line-solar-battery": "M 350 292 L 352 338 L 310 348"
    }),
    "scene_day_clear_charging.png": Object.freeze({
      "line-solar-load": "M 351 292 L 352 338 L 352 338",
      "line-solar-grid": "M 350 292 L 352 374 L 434 402",
      "line-solar-battery": "M 350 292 L 352 340 L 312 348"
    }),
    "scene_day_clear_dual_charging.png": Object.freeze({
      "line-solar-load": "M 394 287 L 401 302 401 337",
      "line-solar-grid": "M 401 341 L 400 378 476 402",
      "line-solar-battery": "M 400 337 L 398 338 L 355 347"
    }),
    "image2.png": Object.freeze({
      "line-solar-load": "M 351 292 L 352 338 L 352 338",
      "line-solar-grid": "M 350 292 L 352 378 L 436 404",
      "line-solar-battery": "M 350 292 L 352 338 L 310 348"
    }),
    "image.png": Object.freeze({
      "line-solar-load": "M 351 292 L 352 338 L 352 338",
      "line-solar-grid": "M 350 292 L 352 374 L 434 402",
      "line-solar-battery": "M 350 292 L 352 340 L 312 348"
    }),
    "scene_day_rain_idle.png": Object.freeze({
      "line-solar-load": "M 351 292 L 352 338 L 352 338",
      "line-solar-grid": "M 350 288 L 352 376 L 436 402",
      "line-solar-battery": "M 350 288 L 352 330 L 310 342"
    }),
    "scene_day_rain_charging.png": Object.freeze({
      "line-solar-load": "M 380 272 L 382 316 L 436 304",
      "line-solar-grid": "M 380 272 L 382 354 L 468 378",
      "line-solar-battery": "M 380 276 L 382 314 L 336 324"
    }),
    "scene_day_rain_dual_charging.png": Object.freeze({
      "line-solar-load": "M 398 291 L 400 305 400 337",
      "line-solar-grid": "M 400 336 L 399 378 497 411",
      "line-solar-battery": "M 401 337 L 401 338 L 354 348"
    }),
    "scene_night_clear_idle.png": Object.freeze({
      "line-solar-load": "M 351 292 L 352 338 L 352 338",
      "line-solar-grid": "M 352 296 L 352 376 L 440 406",
      "line-solar-battery": "M 350 292 L 352 338 L 310 348"
    }),
    "scene_night_clear_charging.png": Object.freeze({
      "line-solar-load": "M 376 278 L 382 322 L 432 312",
      "line-solar-grid": "M 378 282 L 382 360 L 480 392",
      "line-solar-battery": "M 378 280 L 382 322 L 336 330"
    }),
    "scene_night_clear_dual_charging.png": Object.freeze({
      "line-solar-load": "M 397 289 L 401 305 401 336",
      "line-solar-grid": "M 400 337 L 400 378 480 401",
      "line-solar-battery": "M 402 336 L 400 336 L 353 346"
    }),
    "scene_night_rain_idle.png": Object.freeze({
      "line-solar-load": "M 351 292 L 352 338 L 352 338",
      "line-solar-grid": "M 350 284 L 354 366 L 432 392",
      "line-solar-battery": "M 350 286 L 354 322 L 310 330"
    }),
    "scene_night_rain_charging.png": Object.freeze({
      "line-solar-load": "M 351 292 L 352 338 L 352 338",
      "line-solar-grid": "M 350 290 L 350 376 L 434 402",
      "line-solar-battery": "M 350 290 L 352 338 L 310 348"
    }),
    "scene_night_rain_dual_charging.png": Object.freeze({
      "line-solar-load": "M 396 287 L 398 300 398 338",
      "line-solar-grid": "M 399 340 L 398 376 470 400",
      "line-solar-battery": "M 399 336 L 401 337 L 355 347"
    })
  });
  const STANDARD_SCENE_FLOW_PATH_MAP = Object.freeze(Object.fromEntries(
    Object.entries(SCENE_FLOW_PATH_MAP).map(([scene, profile]) => [
      scene, Object.freeze({ ...profile, ...(ORIGINAL_SCENE_PATH_OVERRIDES[scene] || {}) })
    ])
  ));

  const DAY_CLEAR_IDLE_COMPONENTS = Object.freeze({
    'solar-label': Object.freeze({ x: -20, y: -94 }),
    'solar-power': Object.freeze({ x: -20, y: -72 }),
    'solar-guide': Object.freeze({ x1: -20, y1: -56, x2: -20, y2: 16 }),
    'grid-label': Object.freeze({ x: -14, y: 66 }),
    'grid-power': Object.freeze({ x: -14, y: 88 }),
    'grid-guide': Object.freeze({ x1: -14, y1: 106, x2: -14, y2: 144 }),
    'load-label': Object.freeze({ x: -20, y: -125 }),
    'load-power': Object.freeze({ x: -20, y: -103 }),
    'load-guide': Object.freeze({ x1: -20, y1: -85, x2: -56, y2: -66 }),
    'battery-label': Object.freeze({ x: -30, y: 82 }),
    'battery-power': Object.freeze({ x: -6, y: 104 }),
    'battery-arrow': Object.freeze({ x: 2, y: 104 }),
    'battery-pct': Object.freeze({ x: 10, y: 104 }),
    'battery-status': Object.freeze({ x: 30, y: 98 }),
    'battery-guide': Object.freeze({ x1: -38, y1: 42, x2: -38, y2: 70 }),
    'ev-label': Object.freeze({ x: -20, y: -138 }),
    'ev-power': Object.freeze({ x: -4, y: -110 }),
    'ev-pct': Object.freeze({ x: -6, y: 6 }),
    'ev-guide': Object.freeze({ x1: -22, y1: -100, x2: -22, y2: -30 }),
    'ev2-label': Object.freeze({ x: -8, y: -42 }),
    'ev2-power': Object.freeze({ x: 10, y: -20 }),
    'ev2-pct': Object.freeze({ x: 10, y: -2 }),
    'ev2-guide': Object.freeze({ x1: -10, y1: -30, x2: -10, y2: 0 })
  });

  const DAY_CLEAR_CHARGING_COMPONENTS = Object.freeze({
    'solar-label': Object.freeze({ x: 4, y: -76 }),
    'solar-power': Object.freeze({ x: 18, y: -52 }),
    'solar-guide': Object.freeze({ x1: 0, y1: -50, x2: 0, y2: 30 }),
    'grid-label': Object.freeze({ x: 8, y: 94 }),
    'grid-power': Object.freeze({ x: 28, y: 116 }),
    'grid-guide': Object.freeze({ x1: 6, y1: 36, x2: 6, y2: 80 }),
    'load-label': Object.freeze({ x: -20, y: -125 }),
    'load-power': Object.freeze({ x: -20, y: -103 }),
    'load-guide': Object.freeze({ x1: -20, y1: -85, x2: -56, y2: -66 }),
    'battery-label': Object.freeze({ x: -46, y: 100 }),
    'battery-power': Object.freeze({ x: -34, y: 122 }),
    'battery-pct': Object.freeze({ x: -14, y: 84 }),
    'battery-status': Object.freeze({ x: 12, y: 100 }),
    'battery-guide': Object.freeze({ x1: -44, y1: 52, x2: -44, y2: 80 }),
    'ev-label': Object.freeze({ x: 2, y: -118 }),
    'ev-power': Object.freeze({ x: 20, y: -100 }),
    'ev-pct': Object.freeze({ x: 2, y: -14 }),
    'ev-guide': Object.freeze({ x1: 0, y1: -98, x2: 0, y2: 4 }),
    'ev2-label': Object.freeze({ x: -18, y: -84 }),
    'ev2-power': Object.freeze({ x: 0, y: -60 }),
    'ev2-pct': Object.freeze({ x: 0, y: -42 }),
    'ev2-guide': Object.freeze({ x1: -16, y1: -70, x2: -16, y2: -12 })
  });

  const DAY_CLEAR_DUAL_CHARGING_COMPONENTS = Object.freeze({
    'solar-label': Object.freeze({ x: 9, y: -77 }),
    'solar-power': Object.freeze({ x: 10, y: -59 }),
    'solar-guide': Object.freeze({ x1: 0, y1: -50, x2: 0, y2: 30 }),
    'grid-label': Object.freeze({ x: 25, y: 100 }),
    'grid-power': Object.freeze({ x: 28, y: 116 }),
    'grid-guide': Object.freeze({ x1: 22, y1: 44, x2: 22, y2: 88 }),
    'load-label': Object.freeze({ x: 30, y: -135 }),
    'load-power': Object.freeze({ x: 30, y: -112 }),
    'load-guide': Object.freeze({ x1: 30, y1: -93, x2: -7, y2: -73 }),
    'battery-label': Object.freeze({ x: 15, y: 102 }),
    'battery-power': Object.freeze({ x: 14, y: 117 }),
    'battery-pct': Object.freeze({ x: 28, y: 83 }),
    'battery-status': Object.freeze({ x: 12, y: 100 }),
    'battery-guide': Object.freeze({ x1: 10, y1: 60, x2: 10, y2: 88 }),
    'ev-label': Object.freeze({ x: 14, y: -102 }),
    'ev-power': Object.freeze({ x: 22, y: -84 }),
    'ev-pct': Object.freeze({ x: 41, y: -5 }),
    'ev-guide': Object.freeze({ x1: 0, y1: -98, x2: 0, y2: 4 }),
    'ev2-label': Object.freeze({ x: -46, y: -101 }),
    'ev2-power': Object.freeze({ x: -41, y: -85 }),
    'ev2-pct': Object.freeze({ x: -30, y: -42 }),
    'ev2-guide': Object.freeze({ x1: -47, y1: -75, x2: -47, y2: -17 })
  });

  const SCENE_FLOW_COMPONENT_MAP = Object.freeze({
    'scene_day_clear_idle.png': DAY_CLEAR_IDLE_COMPONENTS,
    'scene_day_clear_charging.png': DAY_CLEAR_CHARGING_COMPONENTS,
    'scene_day_clear_dual_charging.png': DAY_CLEAR_DUAL_CHARGING_COMPONENTS,
    'image2.png': DAY_CLEAR_IDLE_COMPONENTS,
    'image.png': DAY_CLEAR_CHARGING_COMPONENTS,
    'scene_day_rain_idle.png': Object.freeze({
      'solar-label': Object.freeze({ x: -16, y: -112 }),
      'solar-power': Object.freeze({ x: 0, y: -86 }),
      'solar-guide': Object.freeze({ x1: -18, y1: -82, x2: -18, y2: -2 }),
      'grid-label': Object.freeze({ x: 24, y: 80 }),
      'grid-power': Object.freeze({ x: 42, y: 106 }),
      'grid-guide': Object.freeze({ x1: 22, y1: 32, x2: 22, y2: 62 }),
      'load-label': Object.freeze({ x: -32, y: -112 }),
      'load-power': Object.freeze({ x: -32, y: -91 }),
      'load-guide': Object.freeze({ x1: -32, y1: -75, x2: -65, y2: -58 }),
      'battery-label': Object.freeze({ x: -22, y: 88 }),
      'battery-power': Object.freeze({ x: -10, y: 112 }),
      'battery-pct': Object.freeze({ x: -12, y: 74 }),
      'battery-status': Object.freeze({ x: 36, y: 88 }),
      'battery-guide': Object.freeze({ x1: 0, y1: 12, x2: 0, y2: 42 }),
      'ev-label': Object.freeze({ x: -26, y: -132 }),
      'ev-power': Object.freeze({ x: -6, y: -106 }),
      'ev-pct': Object.freeze({ x: -6, y: -90 }),
      'ev-guide': Object.freeze({ x1: -26, y1: -94, x2: -26, y2: -22 }),
      'ev2-label': Object.freeze({ x: -14, y: -84 }),
      'ev2-power': Object.freeze({ x: 2, y: -62 }),
      'ev2-pct': Object.freeze({ x: 0, y: -44 }),
      'ev2-guide': Object.freeze({ x1: -16, y1: -72, x2: -16, y2: -18 })
    }),
    'scene_day_rain_charging.png': Object.freeze({
      'solar-label': Object.freeze({ x: 14, y: -106 }),
      'solar-power': Object.freeze({ x: 20, y: -86 }),
      'solar-guide': Object.freeze({ x1: 0, y1: -84, x2: 0, y2: -4 }),
      'grid-label': Object.freeze({ x: 6, y: 78 }),
      'grid-power': Object.freeze({ x: 24, y: 98 }),
      'grid-guide': Object.freeze({ x1: 6, y1: 32, x2: 6, y2: 62 }),
      'load-label': Object.freeze({ x: 12, y: -159 }),
      'load-power': Object.freeze({ x: 12, y: -136 }),
      'load-guide': Object.freeze({ x1: 12, y1: -117, x2: -26, y2: -97 }),
      'battery-label': Object.freeze({ x: -20, y: 82 }),
      'battery-power': Object.freeze({ x: -6, y: 106 }),
      'battery-pct': Object.freeze({ x: 4, y: 36 }),
      'battery-status': Object.freeze({ x: 40, y: 82 }),
      'battery-guide': Object.freeze({ x1: -12, y1: 28, x2: -12, y2: 70 }),
      'ev-label': Object.freeze({ x: -16, y: -142 }),
      'ev-power': Object.freeze({ x: 0, y: -118 }),
      'ev-pct': Object.freeze({ x: 14, y: -46 }),
      'ev-guide': Object.freeze({ x1: -18, y1: -114, x2: -20, y2: -24 }),
      'ev2-label': Object.freeze({ x: -22, y: -92 }),
      'ev2-power': Object.freeze({ x: -4, y: -68 }),
      'ev2-pct': Object.freeze({ x: 0, y: -48 }),
      'ev2-guide': Object.freeze({ x1: -20, y1: -78, x2: -22, y2: -24 })
    }),
    'scene_day_rain_dual_charging.png': Object.freeze({
      'solar-label': Object.freeze({ x: 14, y: -106 }),
      'solar-power': Object.freeze({ x: 20, y: -86 }),
      'solar-guide': Object.freeze({ x1: 0, y1: -84, x2: 0, y2: -4 }),
      'grid-label': Object.freeze({ x: 6, y: 78 }),
      'grid-power': Object.freeze({ x: 24, y: 98 }),
      'grid-guide': Object.freeze({ x1: 6, y1: 32, x2: 6, y2: 62 }),
      'load-label': Object.freeze({ x: 31, y: -136 }),
      'load-power': Object.freeze({ x: 31, y: -113 }),
      'load-guide': Object.freeze({ x1: 31, y1: -94, x2: -7, y2: -74 }),
      'battery-label': Object.freeze({ x: -14, y: 93 }),
      'battery-power': Object.freeze({ x: -12, y: 113 }),
      'battery-pct': Object.freeze({ x: 13, y: 64 }),
      'battery-status': Object.freeze({ x: 40, y: 82 }),
      'battery-guide': Object.freeze({ x1: -12, y1: 37, x2: -12, y2: 79 }),
      'ev-label': Object.freeze({ x: -7, y: -132 }),
      'ev-power': Object.freeze({ x: 0, y: -118 }),
      'ev-pct': Object.freeze({ x: 14, y: -46 }),
      'ev-guide': Object.freeze({ x1: -18, y1: -114, x2: -20, y2: -24 }),
      'ev2-label': Object.freeze({ x: -22, y: -92 }),
      'ev2-power': Object.freeze({ x: -4, y: -68 }),
      'ev2-pct': Object.freeze({ x: 0, y: -48 }),
      'ev2-guide': Object.freeze({ x1: -20, y1: -78, x2: -22, y2: -24 })
    }),
    'scene_night_clear_idle.png': Object.freeze({
      'solar-label': Object.freeze({ x: 4, y: -110 }),
      'solar-power': Object.freeze({ x: 20, y: -86 }),
      'solar-guide': Object.freeze({ x1: 0, y1: -92, x2: 0, y2: -12 }),
      'grid-label': Object.freeze({ x: 62, y: -14 }),
      'grid-power': Object.freeze({ x: 62, y: 8 }),
      'grid-guide': Object.freeze({ x1: 62, y1: 30, x2: 62, y2: 60 }),
      'load-label': Object.freeze({ x: -20, y: -125 }),
      'load-power': Object.freeze({ x: -20, y: -103 }),
      'load-guide': Object.freeze({ x1: -20, y1: -85, x2: -56, y2: -66 }),
      'battery-label': Object.freeze({ x: -34, y: 96 }),
      'battery-power': Object.freeze({ x: -18, y: 122 }),
      'battery-pct': Object.freeze({ x: -12, y: 80 }),
      'battery-status': Object.freeze({ x: 28, y: 96 }),
      'battery-guide': Object.freeze({ x1: -38, y1: 54, x2: -38, y2: 84 }),
      'ev-label': Object.freeze({ x: -22, y: -110 }),
      'ev-power': Object.freeze({ x: -6, y: -82 }),
      'ev-pct': Object.freeze({ x: 2, y: -24 }),
      'ev-guide': Object.freeze({ x1: -18, y1: -72, x2: -18, y2: -6 }),
      'ev2-label': Object.freeze({ x: -14, y: -76 }),
      'ev2-power': Object.freeze({ x: 2, y: -54 }),
      'ev2-pct': Object.freeze({ x: 4, y: -34 }),
      'ev2-guide': Object.freeze({ x1: -12, y1: -60, x2: -12, y2: -12 })
    }),
    'scene_night_clear_charging.png': Object.freeze({
      'solar-label': Object.freeze({ x: 4, y: -114 }),
      'solar-power': Object.freeze({ x: 18, y: -88 }),
      'solar-guide': Object.freeze({ x1: 0, y1: -92, x2: 0, y2: -12 }),
      'grid-label': Object.freeze({ x: 36, y: 74 }),
      'grid-power': Object.freeze({ x: 54, y: 100 }),
      'grid-guide': Object.freeze({ x1: 34, y1: 30, x2: 34, y2: 60 }),
      'load-label': Object.freeze({ x: 11, y: -151 }),
      'load-power': Object.freeze({ x: 11, y: -128 }),
      'load-guide': Object.freeze({ x1: 11, y1: -109, x2: -27, y2: -90 }),
      'battery-label': Object.freeze({ x: -6, y: 96 }),
      'battery-power': Object.freeze({ x: 8, y: 118 }),
      'battery-pct': Object.freeze({ x: 18, y: 70 }),
      'battery-status': Object.freeze({ x: 54, y: 96 }),
      'battery-guide': Object.freeze({ x1: -8, y1: 44, x2: -8, y2: 74 }),
      'ev-label': Object.freeze({ x: 10, y: -110 }),
      'ev-power': Object.freeze({ x: 26, y: -86 }),
      'ev-pct': Object.freeze({ x: 32, y: -34 }),
      'ev-guide': Object.freeze({ x1: 8, y1: -78, x2: 10, y2: -30 }),
      'ev2-label': Object.freeze({ x: -10, y: -78 }),
      'ev2-power': Object.freeze({ x: 6, y: -56 }),
      'ev2-pct': Object.freeze({ x: 8, y: -36 }),
      'ev2-guide': Object.freeze({ x1: -8, y1: -64, x2: -10, y2: -22 })
    }),
    'scene_night_clear_dual_charging.png': Object.freeze({
      'solar-label': Object.freeze({ x: 4, y: -114 }),
      'solar-power': Object.freeze({ x: 18, y: -88 }),
      'solar-guide': Object.freeze({ x1: 0, y1: -92, x2: 0, y2: -12 }),
      'grid-label': Object.freeze({ x: 23, y: 98 }),
      'grid-power': Object.freeze({ x: 29, y: 115 }),
      'grid-guide': Object.freeze({ x1: 24, y1: 60, x2: 24, y2: 90 }),
      'load-label': Object.freeze({ x: 38, y: -151 }),
      'load-power': Object.freeze({ x: 38, y: -127 }),
      'load-guide': Object.freeze({ x1: 38, y1: -107, x2: -2, y2: -86 }),
      'battery-label': Object.freeze({ x: -6, y: 96 }),
      'battery-power': Object.freeze({ x: 8, y: 118 }),
      'battery-pct': Object.freeze({ x: 18, y: 70 }),
      'battery-status': Object.freeze({ x: 54, y: 96 }),
      'battery-guide': Object.freeze({ x1: -8, y1: 44, x2: -8, y2: 74 }),
      'ev-label': Object.freeze({ x: 10, y: -110 }),
      'ev-power': Object.freeze({ x: 26, y: -86 }),
      'ev-pct': Object.freeze({ x: 32, y: -34 }),
      'ev-guide': Object.freeze({ x1: 8, y1: -78, x2: 10, y2: -30 }),
      'ev2-label': Object.freeze({ x: -10, y: -78 }),
      'ev2-power': Object.freeze({ x: 6, y: -56 }),
      'ev2-pct': Object.freeze({ x: 8, y: -36 }),
      'ev2-guide': Object.freeze({ x1: -8, y1: -64, x2: -10, y2: -22 })
    }),
    'scene_night_rain_idle.png': Object.freeze({
      'solar-label': Object.freeze({ x: 2, y: -100 }),
      'solar-power': Object.freeze({ x: 20, y: -80 }),
      'solar-guide': Object.freeze({ x1: 0, y1: -80, x2: 0, y2: 0 }),
      'grid-label': Object.freeze({ x: 0, y: 76 }),
      'grid-power': Object.freeze({ x: 20, y: 102 }),
      'grid-guide': Object.freeze({ x1: 0, y1: 34, x2: 0, y2: 64 }),
      'load-label': Object.freeze({ x: -28, y: -129 }),
      'load-power': Object.freeze({ x: -28, y: -109 }),
      'load-guide': Object.freeze({ x1: -28, y1: -92, x2: -62, y2: -74 }),
      'battery-label': Object.freeze({ x: -36, y: 98 }),
      'battery-power': Object.freeze({ x: -20, y: 120 }),
      'battery-pct': Object.freeze({ x: -12, y: 70 }),
      'battery-status': Object.freeze({ x: 24, y: 98 }),
      'battery-guide': Object.freeze({ x1: -38, y1: 48, x2: -38, y2: 78 }),
      'ev-label': Object.freeze({ x: -12, y: -108 }),
      'ev-power': Object.freeze({ x: 2, y: -84 }),
      'ev-pct': Object.freeze({ x: 2, y: -32 }),
      'ev-guide': Object.freeze({ x1: -20, y1: -78, x2: -20, y2: -48 }),
      'ev2-label': Object.freeze({ x: -14, y: -76 }),
      'ev2-power': Object.freeze({ x: 4, y: -54 }),
      'ev2-pct': Object.freeze({ x: 6, y: -36 }),
      'ev2-guide': Object.freeze({ x1: -14, y1: -60, x2: -14, y2: -24 })
    }),
    'scene_night_rain_charging.png': Object.freeze({
      'solar-label': Object.freeze({ x: -22, y: -104 }),
      'solar-power': Object.freeze({ x: -2, y: -82 }),
      'solar-guide': Object.freeze({ x1: -22, y1: -78, x2: -22, y2: 2 }),
      'grid-label': Object.freeze({ x: 10, y: 90 }),
      'grid-power': Object.freeze({ x: 28, y: 112 }),
      'grid-guide': Object.freeze({ x1: 8, y1: 42, x2: 8, y2: 72 }),
      'load-label': Object.freeze({ x: -23, y: -121 }),
      'load-power': Object.freeze({ x: -23, y: -99 }),
      'load-guide': Object.freeze({ x1: -23, y1: -81, x2: -58, y2: -63 }),
      'battery-label': Object.freeze({ x: -18, y: 92 }),
      'battery-power': Object.freeze({ x: -8, y: 114 }),
      'battery-pct': Object.freeze({ x: -10, y: 74 }),
      'battery-status': Object.freeze({ x: 42, y: 92 }),
      'battery-guide': Object.freeze({ x1: -30, y1: 52, x2: -30, y2: 82 }),
      'ev-label': Object.freeze({ x: -18, y: -110 }),
      'ev-power': Object.freeze({ x: -2, y: -88 }),
      'ev-pct': Object.freeze({ x: 2, y: -28 }),
      'ev-guide': Object.freeze({ x1: -22, y1: -82, x2: -22, y2: -40 }),
      'ev2-label': Object.freeze({ x: -16, y: -80 }),
      'ev2-power': Object.freeze({ x: 2, y: -58 }),
      'ev2-pct': Object.freeze({ x: 4, y: -38 }),
      'ev2-guide': Object.freeze({ x1: -18, y1: -68, x2: -18, y2: -28 })
    }),
    'scene_night_rain_dual_charging.png': Object.freeze({
      'solar-label': Object.freeze({ x: -16, y: -99 }),
      'solar-power': Object.freeze({ x: -14, y: -82 }),
      'solar-guide': Object.freeze({ x1: -22, y1: -78, x2: -22, y2: 2 }),
      'grid-label': Object.freeze({ x: 0, y: 98 }),
      'grid-power': Object.freeze({ x: 6, y: 114 }),
      'grid-guide': Object.freeze({ x1: -15, y1: 58, x2: -15, y2: 88 }),
      'load-label': Object.freeze({ x: 32, y: -137 }),
      'load-power': Object.freeze({ x: 32, y: -114 }),
      'load-guide': Object.freeze({ x1: 32, y1: -95, x2: -6, y2: -75 }),
      'battery-label': Object.freeze({ x: 2, y: 106 }),
      'battery-power': Object.freeze({ x: -1, y: 121 }),
      'battery-pct': Object.freeze({ x: 46, y: 77 }),
      'battery-status': Object.freeze({ x: 42, y: 92 }),
      'battery-guide': Object.freeze({ x1: 2, y1: 62, x2: 2, y2: 92 }),
      'ev-label': Object.freeze({ x: 17, y: -93 }),
      'ev-power': Object.freeze({ x: 22, y: -75 }),
      'ev-pct': Object.freeze({ x: 44, y: -15 }),
      'ev-guide': Object.freeze({ x1: 13, y1: -68, x2: 13, y2: -26 }),
      'ev2-label': Object.freeze({ x: -13, y: -90 }),
      'ev2-power': Object.freeze({ x: -8, y: -72 }),
      'ev2-pct': Object.freeze({ x: 21, y: -28 }),
      'ev2-guide': Object.freeze({ x1: -18, y1: -68, x2: -18, y2: -28 })
    })
  });

  // Legacy scene aliases without anchors keep their original geometry when no
  // heat pump is configured.
  const ORIGINAL_SCENE_COMPONENT_OVERRIDES = Object.freeze({
    "image2.png": Object.freeze({
      "grid-label": Object.freeze({"x":4,"y":-14}),
      "grid-power": Object.freeze({"x":4,"y":8}),
      "grid-guide": Object.freeze({"x1":4,"y1":26,"x2":4,"y2":64}),
      "load-label": Object.freeze({"x":-32,"y":-64}),
      "load-power": Object.freeze({"x":-32,"y":-42}),
      "load-guide": Object.freeze({"x1":-32,"y1":-6,"x2":-32,"y2":68})
    }),
    "image.png": Object.freeze({
      "load-label": Object.freeze({"x":-32,"y":-20}),
      "load-power": Object.freeze({"x":-12,"y":2}),
      "load-guide": Object.freeze({"x1":-32,"y1":2,"x2":-32,"y2":66})
    })
  });
  // Where the scene paths meet the artwork, identical in the renders with and
  // without heat pump:
  //   home      end of line-junction-home-load (left edge of the distribution
  //             box, which is the four-pane window block without a heat pump)
  //   battery   start of line-battery-load (top-right corner of the battery)
  //   gridCable point on line-grid-load, on the visible ground cable, high
  //             enough to leave room for a guide and text below it
  //   ev, ev2   end of line-wallbox-ev / line-wallbox-ev2 (the car's plug)
  // The guides are derived from these so each one drops vertically onto its
  // object.
  const SCENE_ANCHORS = Object.freeze({
    'scene_day_clear_idle.png': Object.freeze({ home: [408, 324], battery: [310, 348], gridCable: [397, 390], ev: [182, 344], ev2: [112, 316] }),
    'scene_day_clear_charging.png': Object.freeze({ home: [408, 324], battery: [310, 348], gridCable: [397, 390], ev: [182, 344], ev2: [112, 316] }),
    'scene_day_clear_dual_charging.png': Object.freeze({ home: [456, 325], battery: [355, 347], gridCable: [439, 390], ev: [220, 340], ev2: [126, 315], dual: true }),
    'scene_day_rain_idle.png': Object.freeze({ home: [410, 318], battery: [310, 342], gridCable: [397, 390], ev: [182, 344], ev2: [112, 308] }),
    'scene_day_rain_charging.png': Object.freeze({ home: [438, 302], battery: [336, 324], gridCable: [464, 378], ev: [188, 314], ev2: [106, 292] }),
    'scene_day_rain_dual_charging.png': Object.freeze({ home: [458, 324], battery: [354, 348], gridCable: [436, 390], ev: [216, 345], ev2: [128, 322], dual: true }),
    'scene_night_clear_idle.png': Object.freeze({ home: [408, 324], battery: [310, 348], gridCable: [397, 390], ev: [182, 344], ev2: [112, 318] }),
    'scene_night_clear_charging.png': Object.freeze({ home: [434, 310], battery: [336, 330], gridCable: [478, 390], ev: [206, 326], ev2: [118, 300] }),
    'scene_night_clear_dual_charging.png': Object.freeze({ home: [458, 323], battery: [353, 346], gridCable: [435, 390], ev: [221, 341], ev2: [127, 317], dual: true }),
    'scene_night_rain_idle.png': Object.freeze({ home: [406, 312], battery: [310, 330], gridCable: [422, 390], ev: [184, 334], ev2: [110, 306] }),
    'scene_night_rain_charging.png': Object.freeze({ home: [410, 320], battery: [310, 348], gridCable: [397, 390], ev: [182, 332], ev2: [112, 308] }),
    'scene_night_rain_dual_charging.png': Object.freeze({ home: [458, 323], battery: [355, 347], gridCable: [446, 390], ev: [223, 338], ev2: [129, 317], dual: true })
  });
  // Node group origins from the card markup (translate(...) of each node).
  const FLOW_LAYOUT_ORIGINS = Object.freeze({
    load: Object.freeze({ x: 465, y: 247 }),
    battery: Object.freeze({ x: 314, y: 330 }),
    grid: Object.freeze({ x: 448, y: 336 }),
    ev: Object.freeze({ x: 184, y: 332 }),
    ev2: Object.freeze({ x: 106, y: 316 })
  });
  // Vertical rhythm shared by every derived text block.
  const LAYOUT_LINE_GAP = 22;
  const LAYOUT_GUIDE_TEXT_GAP = 12;

  const layoutPoint = (x, y) => Object.freeze({ x: Math.round(x), y: Math.round(y) });
  const layoutSegment = (x1, y1, x2, y2) => Object.freeze({
    x1: Math.round(x1), y1: Math.round(y1), x2: Math.round(x2), y2: Math.round(y2)
  });
  // The dual-charging renders show the house ~8% larger.
  const anchorScale = (anchors) => (anchors.dual ? 1.08 : 1);

  // Text block above a vertical guide that ends just above the target point.
  // Coordinates are absolute scene units; `origin` converts them to the node.
  function textAboveTarget(prefix, origin, x, targetY, guideLength) {
    const guideBottom = targetY - origin.y;
    const guideTop = guideBottom - guideLength;
    const powerY = guideTop - LAYOUT_GUIDE_TEXT_GAP;
    const localX = x - origin.x;
    return {
      [`${prefix}-label`]: layoutPoint(localX, powerY - LAYOUT_LINE_GAP),
      [`${prefix}-power`]: layoutPoint(localX, powerY),
      [`${prefix}-guide`]: layoutSegment(localX, guideTop, localX, guideBottom)
    };
  }

  // Battery: text below the battery, guide centred on it and reaching up into
  // its lower face.
  function batteryAnchoredComponents(anchors) {
    const s = anchorScale(anchors);
    const o = FLOW_LAYOUT_ORIGINS;
    const battX = anchors.battery[0] - 13 * s - o.battery.x;
    const battBottom = anchors.battery[1] + 54 * s - o.battery.y;
    return {
      'battery-label': layoutPoint(battX, battBottom + 20),
      'battery-power': layoutPoint(battX - 8, battBottom + 38),
      'battery-guide': layoutSegment(battX, battBottom - 14, battX, battBottom + 6)
    };
  }

  // Grid: text below the ground cable, guide rising vertically onto it.
  function gridAnchoredComponents(anchors) {
    const o = FLOW_LAYOUT_ORIGINS;
    const x = anchors.gridCable[0] - o.grid.x;
    const y = anchors.gridCable[1] - o.grid.y;
    return {
      'grid-label': layoutPoint(x, y + 34),
      'grid-power': layoutPoint(x, y + 34 + LAYOUT_LINE_GAP - 4),
      'grid-guide': layoutSegment(x, y + 3, x, y + 22)
    };
  }

  // Top of the gable window in the heat-pump night renders where it is lit and
  // reaches under EV 1's value row.
  const HEAT_PUMP_LIT_WINDOW_TOP = Object.freeze({
    'scene_night_clear_charging.png': 194,
    'scene_night_clear_dual_charging.png': 192,
    'scene_night_rain_dual_charging.png': 192
  });

  // EV 1 and EV 2: guides drop onto each car's plug. The plugs are only
  // 70-95 units apart, so the blocks are stacked: EV 2 sits just above its
  // plug, below the gable window that is lit at night, and EV 1 sits above
  // it, right of that window. EV 1's guide stays right of EV 2's text.
  function evAnchoredComponents(anchors, litWindowTop) {
    const o = FLOW_LAYOUT_ORIGINS;
    const ev2 = textAboveTarget('ev2', o.ev2, anchors.ev2[0], anchors.ev2[1] - 6, 12);
    const ev2LabelY = ev2['ev2-label'].y + o.ev2.y;
    // Where EV 1's value row would clip the lit window, lift it above.
    const ev1PowerY = Math.min(ev2LabelY - LAYOUT_LINE_GAP - 12, (litWindowTop ?? Infinity) - 6);
    const ev1GuideTop = ev1PowerY + LAYOUT_GUIDE_TEXT_GAP;
    const ev1Length = (anchors.ev[1] - 6) - ev1GuideTop;
    return { ...ev2, ...textAboveTarget('ev', o.ev, anchors.ev[0], anchors.ev[1] - 6, ev1Length) };
  }

  // Home: vertical guide down onto the centre of the four-pane window block
  // (scenes without heat pump) or onto the distribution box (heat-pump scenes).
  function homeAnchoredComponents(anchors, heatPump) {
    const s = anchorScale(anchors);
    const x = anchors.home[0] + (heatPump ? 10 : 23) * s;
    const top = anchors.home[1] - (heatPump ? 13 : 33) * s;
    return textAboveTarget('load', FLOW_LAYOUT_ORIGINS.load, x, top - 2, heatPump ? 64 : 44);
  }

  // Solar text sits a little lower than the hand-placed originals, closer to
  // the roof; the guide keeps its end on the panels.
  const SOLAR_TEXT_DROP = 20;
  function loweredSolarComponents(profile) {
    const label = profile['solar-label'];
    const power = profile['solar-power'];
    const guide = profile['solar-guide'];
    if (!label || !power || !guide) return {};
    const topAttr = guide.y1 <= guide.y2 ? 'y1' : 'y2';
    return {
      'solar-label': layoutPoint(label.x, label.y + SOLAR_TEXT_DROP),
      'solar-power': layoutPoint(power.x, power.y + SOLAR_TEXT_DROP),
      'solar-guide': Object.freeze({ ...guide, [topAttr]: guide[topAttr] + SOLAR_TEXT_DROP })
    };
  }

  function sceneAnchoredComponents(scene, heatPump, profile) {
    const anchors = SCENE_ANCHORS[scene];
    if (!anchors) return {};
    return {
      ...loweredSolarComponents(profile),
      ...batteryAnchoredComponents(anchors),
      ...gridAnchoredComponents(anchors),
      ...evAnchoredComponents(anchors, heatPump ? HEAT_PUMP_LIT_WINDOW_TOP[scene] : undefined),
      ...homeAnchoredComponents(anchors, heatPump)
    };
  }

  const STANDARD_SCENE_FLOW_COMPONENT_MAP = Object.freeze(Object.fromEntries(
    Object.entries(SCENE_FLOW_COMPONENT_MAP).map(([scene, profile]) => [
      scene, Object.freeze({
        ...profile,
        ...(ORIGINAL_SCENE_COMPONENT_OVERRIDES[scene] || {}),
        ...sceneAnchoredComponents(scene, false, profile)
      })
    ])
  ));

  // Heat pump artwork box relative to its node origin (see #heat-pump-icon).
  const HEAT_PUMP_ICON = Object.freeze({ right: 35, top: -54 });
  // The label sits beside the unit on the open ground. Above the unit it would
  // cross the high-contrast roof eave in most renders.
  const HEAT_PUMP_COMPONENTS = Object.freeze({
    'heat-pump-label': Object.freeze({ x: 80, y: -38 }),
    'heat-pump-power': Object.freeze({ x: 80, y: -20 }),
    'heat-pump-guide': Object.freeze({ x1: 38, y1: -27, x2: 48, y2: -27 })
  });
  // The dual-charging frames leave too little room right of the unit, so the
  // text sits above it with a vertical guide. It is nudged right at runtime
  // just far enough to clear the home guide dropping onto the distribution
  // box on the unit's left (see _fitHeatPumpTextToViewBox).
  const HEAT_PUMP_DUAL_COMPONENTS = Object.freeze({
    'heat-pump-label': Object.freeze({ x: 10, y: -86 }),
    'heat-pump-power': Object.freeze({ x: 10, y: -68 }),
    'heat-pump-guide': Object.freeze({ x1: 10, y1: -62, x2: 10, y2: -50 })
  });
  const HEAT_PUMP_SCENE_COMPONENT_OVERRIDES = Object.freeze({
    'scene_day_clear_dual_charging.png': HEAT_PUMP_DUAL_COMPONENTS,
    'scene_day_rain_dual_charging.png': HEAT_PUMP_DUAL_COMPONENTS,
    'scene_night_clear_dual_charging.png': HEAT_PUMP_DUAL_COMPONENTS,
    'scene_night_rain_dual_charging.png': HEAT_PUMP_DUAL_COMPONENTS
  });

  const SCENE_COMPONENTS_WITH_HEAT_PUMP = Object.freeze(Object.fromEntries(
    Object.entries(SCENE_FLOW_COMPONENT_MAP).map(([scene, components]) => [
      scene, Object.freeze({
        ...components,
        ...sceneAnchoredComponents(scene, true, components),
        ...HEAT_PUMP_COMPONENTS,
        ...(HEAT_PUMP_SCENE_COMPONENT_OVERRIDES[scene] || {})
      })
    ])
  ));

  const POSITION_EDITOR_SCENES = Object.freeze(
    Object.keys(SCENE_COMPONENTS_WITH_HEAT_PUMP)
      .filter((key) => key.startsWith('scene_'))
      .map((key) => Object.freeze({
        key,
        label: key.replace(/^scene_/, '').replace(/\.png$/, '').replace(/_/g, ' ')
      }))
  );

  const POSITION_EDITOR_GROUPS = Object.freeze([
    Object.freeze({ title: 'Solar', node: 'solar', label: 'solar-label', power: 'solar-power', guide: 'solar-guide' }),
    Object.freeze({ title: 'Grid', node: 'grid', label: 'grid-label', power: 'grid-power', guide: 'grid-guide' }),
    Object.freeze({ title: 'Home', node: 'load', label: 'load-label', power: 'load-power', guide: 'load-guide' }),
    Object.freeze({ title: 'Battery', node: 'battery', label: 'battery-label', power: 'battery-power', guide: 'battery-guide' }),
    Object.freeze({ title: 'EV 1', node: 'ev', label: 'ev-label', power: 'ev-power', guide: 'ev-guide', scene: 'charging' }),
    Object.freeze({ title: 'EV 2', node: 'ev2', label: 'ev2-label', power: 'ev2-power', guide: 'ev2-guide', scene: 'dual_charging' }),
    Object.freeze({ title: 'Heat Pump', node: 'heat-pump', label: 'heat-pump-label', power: 'heat-pump-power', guide: 'heat-pump-guide' })
  ]);

  // Nodes whose label and value the card centres on the guide's x1
  // (see GUIDE_ALIGNED_TEXT_PAIRS).
  const POSITION_EDITOR_ALIGNED_NODES = new Set(['solar', 'grid', 'load', 'ev', 'ev2']);

  const POSITION_EDITOR_GROUP_I18N_KEYS = Object.freeze({
    solar: 'card.node.solar',
    grid: 'card.node.grid',
    load: 'card.node.home',
    battery: 'card.node.battery',
    ev: 'card.node.ev',
    ev2: 'card.node.ev',
    'heat-pump': 'card.node.heat_pump'
  });

  const POSITION_EDITOR_NODE_ORIGINS = Object.freeze({
    solar: Object.freeze({ x: 286, y: 155 }),
    grid: Object.freeze({ x: 448, y: 336 }),
    load: Object.freeze({ x: 465, y: 247 }),
    battery: Object.freeze({ x: 314, y: 330 }),
    ev: Object.freeze({ x: 184, y: 332 }),
    ev2: Object.freeze({ x: 106, y: 316 }),
    'heat-pump': Object.freeze({ x: 445, y: 365 })
  });

  // The dual-charging renders are 1376x768 (vs 1536x1024 for every other scene)
  // AND use a wider camera, so the house sits further right and ~8% larger in
  // frame. The heat pump therefore needs its own origin in those scenes —
  // without this it lands mid-driveway and its feed line starts at the battery
  // instead of the distribution box.
  const HEAT_PUMP_DEFAULT_ORIGIN = POSITION_EDITOR_NODE_ORIGINS['heat-pump'];
  // Placed by matching the unit's offset from the house's right-hand corner in
  // the default framing (corner 461.9,350.4 / origin 445,365) and rescaling by
  // the 8.1% the house is larger in the dual frame (corner 513.5,349.2).
  const HEAT_PUMP_DUAL_ORIGIN = Object.freeze({ x: 495, y: 365 });
  // These two are 1536x1024 like the default scenes but use a tighter camera:
  // the house sits higher and further right, so the unit needs its own origin.
  const HEAT_PUMP_DAY_RAIN_CHARGING_ORIGIN = Object.freeze({ x: 477, y: 342 });
  const HEAT_PUMP_NIGHT_CLEAR_CHARGING_ORIGIN = Object.freeze({ x: 476, y: 348 });
  const HEAT_PUMP_SCENE_ORIGINS = Object.freeze({
    'scene_day_clear_dual_charging.png': HEAT_PUMP_DUAL_ORIGIN,
    'scene_day_rain_dual_charging.png': HEAT_PUMP_DUAL_ORIGIN,
    'scene_night_clear_dual_charging.png': HEAT_PUMP_DUAL_ORIGIN,
    'scene_night_rain_dual_charging.png': HEAT_PUMP_DUAL_ORIGIN,
    'scene_day_rain_charging.png': HEAT_PUMP_DAY_RAIN_CHARGING_ORIGIN,
    'scene_night_clear_charging.png': HEAT_PUMP_NIGHT_CLEAR_CHARGING_ORIGIN,
    'scene_day_rain_idle.png': Object.freeze({ x: 433, y: 358 }),
    'scene_night_rain_idle.png': Object.freeze({ x: 437, y: 346 }),
    'scene_night_rain_charging.png': Object.freeze({ x: 442, y: 365 })
  });

  function heatPumpOrigin(sceneKey) {
    return HEAT_PUMP_SCENE_ORIGINS[sceneKey] || HEAT_PUMP_DEFAULT_ORIGIN;
  }
    return {
      sceneFlowPathMap: SCENE_FLOW_PATH_MAP,
      standardSceneFlowPathMap: STANDARD_SCENE_FLOW_PATH_MAP,
      sceneFlowComponentMap: SCENE_COMPONENTS_WITH_HEAT_PUMP,
      standardSceneFlowComponentMap: STANDARD_SCENE_FLOW_COMPONENT_MAP,
      nodeOrigins: POSITION_EDITOR_NODE_ORIGINS,
      layoutOrigins: FLOW_LAYOUT_ORIGINS,
      heatPumpSceneOrigins: HEAT_PUMP_SCENE_ORIGINS,
      heatPumpDefaultOrigin: HEAT_PUMP_DEFAULT_ORIGIN
    };
  })();


  const NODE_GROUP_IDS = Object.freeze({
    solar: 'solar-node-group',
    grid: 'grid-node-group',
    load: 'load-node-group',
    battery: 'battery-node-group',
    ev: 'ev-node-group',
    ev2: 'ev2-node-group',
    'heat-pump': 'heat-pump-node-group',
    inverter: 'inverter-node-group'
  });

  function backgroundPreserveAspectRatio(fit) {
    return String(fit || 'meet').toLowerCase() === 'slice'
      ? 'xMidYMid slice'
      : 'xMidYMid meet';
  }

  function sceneMapFallbackKeys(sceneKey) {
    const key = String(sceneKey || '');
    const pngKey = key.replace(/\.jpe?g$/i, '.png');
    const jpgKey = key.replace(/\.png$/i, '.jpg');
    return [key, pngKey, jpgKey, '*', 'default'].filter((value, index, all) => value && all.indexOf(value) === index);
  }

  function resolveSceneMapEntry(map, sceneKey) {
    if (!map || typeof map !== 'object') return null;
    for (const key of sceneMapFallbackKeys(sceneKey)) {
      if (map[key] && typeof map[key] === 'object') return map[key];
    }
    return null;
  }

  function resolveSceneComponentProfile(map, sceneKey) {
    const src = map || {};
    const pngKey = String(sceneKey || '').replace(/\.jpe?g$/i, '.png');
    // Shared "*" must win last so charging/night scenes don't keep stale offsets.
    return {
      ...(src['scene_day_clear_idle.png'] || {}),
      ...(src[pngKey] || {}),
      ...(src[sceneKey] || {}),
      ...(src['*'] || src.default || {})
    };
  }

  function resolveNodeOrigin(config, nodeKey, sceneKey) {
    const map = (config && config.scene_node_map) || {};
    for (const key of sceneMapFallbackKeys(sceneKey)) {
      const scene = map[key];
      const override = scene && scene[nodeKey];
      const ox = override ? parseFloat(override.x) : NaN;
      const oy = override ? parseFloat(override.y) : NaN;
      if (override && Number.isFinite(ox) && Number.isFinite(oy)) {
        return { x: ox, y: oy };
      }
    }
    if (nodeKey === 'heat-pump') return heatPumpOrigin(sceneKey, config);
    const origins = layoutFor(config).nodeOrigins;
    return origins[nodeKey] || POSITION_EDITOR_NODE_ORIGINS[nodeKey] || Object.freeze({ x: 0, y: 0 });
  }

  function resolveScenePathProfile(config, sceneKey) {
    const cfg = config || {};
    const configProfile = profileFromConfigPaths(cfg.paths);
    const layout = layoutFor(cfg);
    const defaults = cfg.entities && cfg.entities.heat_pump_power
      ? layout.sceneFlowPathMap
      : layout.standardSceneFlowPathMap;
    const userMap = cfg.scene_path_map || {};
    const pngKey = String(sceneKey || '').replace(/\.jpe?g$/i, '.png');
    const shared = userMap['*'] || userMap.default || {};
    const hasUserLayout = Object.keys(shared).length > 0
      || Object.keys(userMap[pngKey] || {}).length > 0
      || Object.keys(userMap[sceneKey] || {}).length > 0;
    const sceneDefaults = defaults[pngKey] || defaults[sceneKey] || {};
    // Original cards let the scene profile win over the fallback `paths:`
    // block. Heat-pump scenes differ from those fallbacks, so the scene
    // geometry has to stay on top.
    if (resolveSceneStyle(cfg) !== 'photoreal') {
      const sceneProfile = {
        ...sceneDefaults,
        ...shared,
        ...(userMap[pngKey] || {}),
        ...(userMap[sceneKey] || {})
      };
      return Object.keys(sceneProfile).length
        ? { ...configProfile, ...sceneProfile }
        : configProfile;
    }
    // Sample-house wires come from the scene profile. A leftover original-house
    // fallback must not cover them. A path the user actually changed still wins.
    const customProfile = {};
    Object.entries(configProfile).forEach(([pathId, d]) => {
      const configKey = FLOW_PATH_KEYS[pathId];
      if (d !== DEFAULT_CONFIG.paths[configKey] && d !== PHOTOREAL_STOCK_PATHS[configKey]) {
        customProfile[pathId] = d;
      }
    });
    const profile = {
      ...((!hasUserLayout && sceneDefaults) || {}),
      ...customProfile,
      ...shared,
      ...(userMap[pngKey] || {}),
      ...(userMap[sceneKey] || {})
    };
    return orientHubFirstProfile(profile);
  }

  // Stock solar/grid/battery paths were drawn device → junction. The card and
  // the visual editor treat point 0 as the inverter and the last point as the
  // device, so those three stock strings are reversed. A saved custom path is
  // left as the user drew it.
  const HUB_FIRST_PATH_IDS = new Set(['line-solar-load', 'line-grid-load', 'line-battery-load']);
  let stockDeviceFirstPaths = null;

  function stockDeviceFirstPathSet() {
    if (stockDeviceFirstPaths) return stockDeviceFirstPaths;
    const set = new Set();
    const add = (profile) => {
      if (!profile) return;
      HUB_FIRST_PATH_IDS.forEach((id) => {
        if (typeof profile[id] === 'string') set.add(`${id}\n${profile[id]}`);
      });
    };
    Object.values(SCENE_FLOW_PATH_MAP).forEach(add);
    Object.values(STANDARD_SCENE_FLOW_PATH_MAP).forEach(add);
    Object.values(ORIGINAL_SCENE_PATH_OVERRIDES).forEach(add);
    add({
      'line-solar-load': DEFAULT_CONFIG.paths.line_solar_load,
      'line-grid-load': DEFAULT_CONFIG.paths.line_grid_load,
      'line-battery-load': DEFAULT_CONFIG.paths.line_battery_load
    });
    stockDeviceFirstPaths = set;
    return set;
  }

  function fmtPathNum(n) {
    const v = Number(n);
    return Number.isInteger(v) ? String(v) : String(Number(v.toFixed(2)));
  }

  function reverseSvgPath(d) {
    const { tokens } = parsePathHandles(d);
    const segs = [];
    let cx = 0;
    let cy = 0;
    let i = 0;
    while (i < tokens.length) {
      if (tokens[i].type !== 'cmd') {
        i += 1;
        continue;
      }
      const cmd = tokens[i].value.toUpperCase();
      i += 1;
      const nums = [];
      while (tokens[i]?.type === 'num') {
        nums.push(tokens[i].value);
        i += 1;
      }
      if (cmd === 'M' || cmd === 'L') {
        for (let k = 0; k + 1 < nums.length; k += 2) {
          const x = nums[k];
          const y = nums[k + 1];
          segs.push({ cmd: segs.length ? 'L' : 'M', x, y });
          cx = x;
          cy = y;
        }
      } else if (cmd === 'Q') {
        for (let k = 0; k + 3 < nums.length; k += 4) {
          const cpx = nums[k];
          const cpy = nums[k + 1];
          const x = nums[k + 2];
          const y = nums[k + 3];
          segs.push({ cmd: 'Q', cpx, cpy, x, y, x0: cx, y0: cy });
          cx = x;
          cy = y;
        }
      } else {
        return d;
      }
    }
    if (segs.length < 2) return d;
    const last = segs[segs.length - 1];
    let out = `M ${fmtPathNum(last.x)} ${fmtPathNum(last.y)}`;
    for (let s = segs.length - 1; s >= 1; s -= 1) {
      const seg = segs[s];
      if (seg.cmd === 'Q') {
        out += ` Q ${fmtPathNum(seg.cpx)} ${fmtPathNum(seg.cpy)} ${fmtPathNum(seg.x0)} ${fmtPathNum(seg.y0)}`;
      } else {
        const prev = segs[s - 1];
        out += ` L ${fmtPathNum(prev.x)} ${fmtPathNum(prev.y)}`;
      }
    }
    return out;
  }

  function orientHubFirstProfile(profile) {
    const stock = stockDeviceFirstPathSet();
    const out = { ...(profile || {}) };
    HUB_FIRST_PATH_IDS.forEach((id) => {
      const d = out[id];
      if (typeof d === 'string' && stock.has(`${id}\n${d}`)) out[id] = reverseSvgPath(d);
    });
    return out;
  }

  function pathsConfigFromSceneMap(scenePathMap) {
    const shared = (scenePathMap && (scenePathMap['*'] || scenePathMap.default)) || {};
    const out = {};
    Object.entries(FLOW_PATH_KEYS).forEach(([pathId, configKey]) => {
      const d = shared[pathId];
      if (typeof d === 'string' && d.trim()) out[configKey] = d;
    });
    return out;
  }

  // Absolute M/L/Q path point handles for the visual path editor.
  function parsePathHandles(d) {
    const source = String(d || '');
    const tokens = [];
    const re = /([MmLlHhVvCcSsQqTtAaZz])|([+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?)/g;
    let match;
    while ((match = re.exec(source))) {
      if (match[1]) tokens.push({ type: 'cmd', value: match[1] });
      else tokens.push({ type: 'num', value: parseFloat(match[2]) });
    }
    const handles = [];
    let i = 0;
    while (i < tokens.length) {
      const token = tokens[i];
      if (token.type !== 'cmd') {
        i += 1;
        continue;
      }
      const cmd = token.value.toUpperCase();
      i += 1;
      if (cmd === 'Z') continue;
      const takePoint = () => {
        if (tokens[i]?.type !== 'num' || tokens[i + 1]?.type !== 'num') return null;
        const handle = { xIndex: i, yIndex: i + 1, x: tokens[i].value, y: tokens[i + 1].value };
        i += 2;
        return handle;
      };
      if (cmd === 'M' || cmd === 'L' || cmd === 'T') {
        const point = takePoint();
        if (point) handles.push(point);
        while (tokens[i]?.type === 'num' && tokens[i + 1]?.type === 'num') {
          const extra = takePoint();
          if (extra) handles.push(extra);
          else break;
        }
      } else if (cmd === 'Q' || cmd === 'S') {
        const c1 = takePoint();
        const end = takePoint();
        if (c1) handles.push(c1);
        if (end) handles.push(end);
        while (tokens[i]?.type === 'num' && tokens[i + 1]?.type === 'num') {
          const nextC = takePoint();
          const nextEnd = takePoint();
          if (nextC) handles.push(nextC);
          if (nextEnd) handles.push(nextEnd);
          else break;
        }
      } else if (cmd === 'C') {
        const c1 = takePoint();
        const c2 = takePoint();
        const end = takePoint();
        if (c1) handles.push(c1);
        if (c2) handles.push(c2);
        if (end) handles.push(end);
      } else if (cmd === 'H' || cmd === 'V') {
        // Skip single-axis commands — not used by stock paths.
        while (tokens[i]?.type === 'num') i += 1;
      } else if (cmd === 'A') {
        while (tokens[i]?.type === 'num') i += 1;
      }
    }
    return { tokens, handles };
  }

  function serializePathTokens(tokens) {
    let out = '';
    tokens.forEach((token) => {
      if (token.type === 'cmd') {
        out += (out ? ' ' : '') + token.value;
      } else {
        const n = Number(token.value);
        out += ' ' + (Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/\.?0+$/, ''));
      }
    });
    return out.trim();
  }


  const FLOW_COMPONENT_BINDINGS = Object.freeze({
    'solar-label': Object.freeze({ id: 'flow-solar-label', attrs: Object.freeze(['x', 'y']) }),
    'solar-power': Object.freeze({ id: 'flow-solar-power', attrs: Object.freeze(['x', 'y']) }),
    'solar-guide': Object.freeze({ id: 'flow-solar-guide', attrs: Object.freeze(['x1', 'y1', 'x2', 'y2']) }),
    'grid-label': Object.freeze({ id: 'flow-grid-label', attrs: Object.freeze(['x', 'y']) }),
    'grid-power': Object.freeze({ id: 'flow-grid-power', attrs: Object.freeze(['x', 'y']) }),
    'grid-guide': Object.freeze({ id: 'flow-grid-guide', attrs: Object.freeze(['x1', 'y1', 'x2', 'y2']) }),
    'load-label': Object.freeze({ id: 'flow-load-label', attrs: Object.freeze(['x', 'y']) }),
    'load-power': Object.freeze({ id: 'flow-load-power', attrs: Object.freeze(['x', 'y']) }),
    'load-guide': Object.freeze({ id: 'flow-load-guide', attrs: Object.freeze(['x1', 'y1', 'x2', 'y2']) }),
    'battery-label': Object.freeze({ id: 'flow-battery-label', attrs: Object.freeze(['x', 'y']) }),
    'battery-power': Object.freeze({ id: 'flow-battery-power', attrs: Object.freeze(['x', 'y']) }),
    'battery-arrow': Object.freeze({ id: 'flow-battery-arrow', attrs: Object.freeze(['x', 'y']) }),
    'battery-pct': Object.freeze({ id: 'flow-battery-pct', attrs: Object.freeze(['x', 'y']) }),
    'battery-status': Object.freeze({ id: 'flow-battery-status', attrs: Object.freeze(['x', 'y']) }),
    'battery-guide': Object.freeze({ id: 'flow-battery-guide', attrs: Object.freeze(['x1', 'y1', 'x2', 'y2']) }),
    'ev-label': Object.freeze({ id: 'flow-ev-label', attrs: Object.freeze(['x', 'y']) }),
    'ev-power': Object.freeze({ id: 'flow-ev-power', attrs: Object.freeze(['x', 'y']) }),
    'ev-arrow': Object.freeze({ id: 'flow-ev-arrow', attrs: Object.freeze(['x', 'y']) }),
    'ev-pct': Object.freeze({ id: 'flow-ev-pct', attrs: Object.freeze(['x', 'y']) }),
    'ev-guide': Object.freeze({ id: 'flow-ev-guide', attrs: Object.freeze(['x1', 'y1', 'x2', 'y2']) }),
    'ev2-label': Object.freeze({ id: 'flow-ev2-label', attrs: Object.freeze(['x', 'y']) }),
    'ev2-power': Object.freeze({ id: 'flow-ev2-power', attrs: Object.freeze(['x', 'y']) }),
    'ev2-arrow': Object.freeze({ id: 'flow-ev2-arrow', attrs: Object.freeze(['x', 'y']) }),
    'ev2-pct': Object.freeze({ id: 'flow-ev2-pct', attrs: Object.freeze(['x', 'y']) }),
    'ev2-guide': Object.freeze({ id: 'flow-ev2-guide', attrs: Object.freeze(['x1', 'y1', 'x2', 'y2']) }),
    'roof-a-label': Object.freeze({ id: 'flow-roof-a-label', attrs: Object.freeze(['x', 'y']) }),
    'roof-a-power': Object.freeze({ id: 'flow-roof-a-power', attrs: Object.freeze(['x', 'y']) }),
    'roof-a-voltage': Object.freeze({ id: 'flow-roof-a-voltage', attrs: Object.freeze(['x', 'y']) }),
    'roof-a-current': Object.freeze({ id: 'flow-roof-a-current', attrs: Object.freeze(['x', 'y']) }),
    'roof-b-label': Object.freeze({ id: 'flow-roof-b-label', attrs: Object.freeze(['x', 'y']) }),
    'roof-b-power': Object.freeze({ id: 'flow-roof-b-power', attrs: Object.freeze(['x', 'y']) }),
    'roof-b-voltage': Object.freeze({ id: 'flow-roof-b-voltage', attrs: Object.freeze(['x', 'y']) }),
    'roof-b-current': Object.freeze({ id: 'flow-roof-b-current', attrs: Object.freeze(['x', 'y']) }),
    'heat-pump-label': Object.freeze({ id: 'flow-heat-pump-label', attrs: Object.freeze(['x', 'y']) }),
    'heat-pump-power': Object.freeze({ id: 'flow-heat-pump-power', attrs: Object.freeze(['x', 'y']) }),
    'heat-pump-guide': Object.freeze({ id: 'flow-heat-pump-guide', attrs: Object.freeze(['x1', 'y1', 'x2', 'y2']) })
  });

  // Tesla app hues. Each wire keeps its own colour; edit them in the card config.
  const DEFAULT_WIRE_COLORS = Object.freeze({
    home: '#3d6bf6',
    battery: '#2ebe4a',
    solar: '#f6c445',
    vehicle: '#e10600',
    grid: '#a3a3a3',
    heat_pump: '#fb923c'
  });

  function escapeHtml(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function safePreserveAspectRatio(value) {
    const raw = String(value || 'none').trim();
    if (/^(none|(?:xMin|xMid|xMax)(?:YMin|YMid|YMax))(?: meet| slice)?$/.test(raw)) return raw;
    return 'none';
  }

  const TANK_OVERLAY_BASE = '/local/community/tesla-style-energy-flow/overlays';

  function cssHexColor(value, fallback) {
    const raw = String(value || '').trim();
    const match = raw.match(/^#([0-9a-fA-F]{6})$/);
    if (match) return `#${match[1].toLowerCase()}`;
    const short = raw.match(/^#([0-9a-fA-F]{3})$/);
    if (short) {
      const h = short[1];
      return `#${h[0]}${h[0]}${h[1]}${h[1]}${h[2]}${h[2]}`.toLowerCase();
    }
    return fallback;
  }

  function layoutExtrasEnabled(config) {
    return !!(config && config.layout_extras === true);
  }

  const LAYOUT_EXTRA_KEYS = Object.freeze([
    'scene_frame_width',
    'scene_frame_height',
    'scene_pad_top',
    'scene_pad_bottom',
    'scene_matte_color',
    'wire_colors',
    'node_actions',
    'scene_overlays',
    'show_heat_pump_icon',
    'inactive_label_opacity'
  ]);

  function isLayoutExtraPath(path) {
    const root = String(path || '').split('.')[0];
    return root === 'layout_extras' || LAYOUT_EXTRA_KEYS.includes(root);
  }

  function stripIgnoredLayoutExtras(config, keepPath) {
    const keepRoot = String(keepPath || '').split('.')[0];
    LAYOUT_EXTRA_KEYS.forEach((key) => {
      if (key && key === keepRoot) return;
      delete config[key];
    });
    return config;
  }

  function resolveWireColors(config) {
    const src = layoutExtrasEnabled(config) ? ((config && config.wire_colors) || {}) : {};
    const out = {};
    Object.keys(DEFAULT_WIRE_COLORS).forEach((key) => {
      out[key] = cssHexColor(src[key], DEFAULT_WIRE_COLORS[key]);
    });
    return out;
  }

  function wireColorVars(config) {
    const c = resolveWireColors(config);
    return [
      `--wire-home:${c.home}`,
      `--wire-battery:${c.battery}`,
      `--wire-solar:${c.solar}`,
      `--wire-vehicle:${c.vehicle}`,
      `--wire-grid:${c.grid}`,
      `--wire-heat:${c.heat_pump}`
    ].join(';');
  }

  const DEFAULT_CONFIG = Object.freeze({
    type: `custom:${CARD_TYPE}`,
    title: 'Tesla Style Energy Flow',
    language: 'auto',
    background: '/local/community/tesla-style-energy-flow/backgrounds/scene_day_clear_idle.png',
    dynamic_background: true,
    background_dim: 1,
    background_asset_base: '/local/community/tesla-style-energy-flow/backgrounds',
    scene_style: 'classic',
    show_header: true,
    show_labels: true,
    power_unit_mode: 'auto',
    font_scale: 1,
    // Opacity for idle/offline node name + kW (0 = invisible, 1 = full).
    inactive_label_opacity: 0.62,
    ev_hide_when_idle: false,
    scene_scale: 1,
    // Signed matte/crop in design units (−150…180):
    //   >0 = solid matte band (picture+labels scale into what's left)
    //   <0 = crop into the picture (cut sky/ground)
    // The shipped pictures are 4:3. Pads stay at 0 so the whole house is visible.
    scene_pad_top: 0,
    scene_pad_bottom: 0,
    // Solid colour for positive matte (empty = card background / dark grey).
    scene_matte_color: '#1c1c1c',
    wire_colors: DEFAULT_WIRE_COLORS,
    // Outer card / viewBox size. Content layout stays 600×460; this sets the
    // window aspect. Match your photo (e.g. 1536×1024 → height ≈ 400).
    scene_frame_width: 600,
    scene_frame_height: 460,
    // Kept for older configs; ignored (full picture is always shown).
    background_fit: 'meet',
    grid_invert: false,
    battery_invert: false,
    // Set to true when the load_power sensor already INCLUDES the EV's
    // consumption (typical for whole-home smart meters like SMA SHM 2.0
    // or SolarEdge total_consumption when the wallbox is on the house
    // circuit). The card will subtract ev_power from load_power before
    // allocating solar/grid flow so the battery does not get "starved"
    // by double-counted EV draw. Same for ev2_in_load.
    ev_in_load: false,
    ev2_in_load: false,
    // When EV 2 is the only active vehicle, keep it at its dual-scene
    // position instead of moving it onto the EV 1 spot of the single scene.
    ev2_keep_position: false,
    // Opt-in: keep each configured car's label and battery percent visible
    // when that car is away. Off, the current hide rules stay unchanged.
    ev_show_when_away: false,
    // Same idea as ev_in_load, but for a heat pump on the main circuit.
    heat_pump_in_load: false,
    // Photoreal pictures already include the outdoor unit. Classic pictures
    // still draw the sprite unless this is set false.
    // Tesla-style EWMA smoothing on solar / grid / battery / load values to
    // tame the visual jumpiness caused by clouds, EV regulation, etc.
    // 0 = off (raw live values). Typical: 10. Range: 0–60 seconds.
    // EV power is intentionally NOT smoothed — charging start/stop should
    // be visible immediately.
    smoothing_seconds: 0,
    ev_label: '',
    ev2_label: '',
    heat_pump_label: '',
    battery_label: '',
    roof_a_label: 'ARRAY A',
    roof_b_label: 'ARRAY B',
    ev_min_w: 150,
    thresholds: {
      solar_min_w: 50,
      grid_min_w: 50,
      battery_min_w: 50,
      heat_pump_min_w: 50
    },
    entities: {
      solar_power: '',
      roof_a_power: '',
      roof_a_voltage: '',
      roof_a_current: '',
      roof_b_power: '',
      roof_b_voltage: '',
      roof_b_current: '',
      grid_power: '',
      grid_import_power: '',
      grid_export_power: '',
      battery_power: '',
      battery_charge_power: '',
      battery_discharge_power: '',
      load_power: '',
      battery_level: '',
      heat_pump_power: '',
      ev_power: '',
      ev_battery: '',
      ev_charge_switch: '',
      ev_presence: '',
      ev2_power: '',
      ev2_battery: '',
      ev2_charge_switch: '',
      ev2_presence: '',
      weather: '',
      sun: 'sun.sun'
    },
    background_map: {
      default: '',
      day_default: '',
      night_default: '',
      day_clear: '',
      day_cloudy: '',
      day_rain: '',
      day_snow: '',
      day_storm: '',
      night_clear: '',
      night_cloudy: '',
      night_rain: '',
      night_snow: '',
      night_storm: '',
      morning_default: '',
      afternoon_default: '',
      evening_default: '',
      morning: '',
      afternoon: '',
      evening: '',
      night: '',
      morning_clear_idle: '',
      morning_clear_charging: '',
      morning_cloudy_idle: '',
      morning_cloudy_charging: '',
      morning_rain_idle: '',
      morning_rain_charging: '',
      morning_storm_idle: '',
      morning_storm_charging: '',
      afternoon_clear_idle: '',
      afternoon_clear_charging: '',
      afternoon_cloudy_idle: '',
      afternoon_cloudy_charging: '',
      afternoon_rain_idle: '',
      afternoon_rain_charging: '',
      afternoon_storm_idle: '',
      afternoon_storm_charging: '',
      evening_clear_idle: '',
      evening_clear_charging: '',
      evening_cloudy_idle: '',
      evening_cloudy_charging: '',
      evening_rain_idle: '',
      evening_rain_charging: '',
      evening_storm_idle: '',
      evening_storm_charging: '',
      day_clear_idle: '',
      day_clear_charging: '',
      day_clear_ev2_only: '',
      night_clear_idle: '',
      night_clear_charging: '',
      night_clear_ev2_only: ''
    },
    scene_component_map: {},
    scene_node_map: {},
    scene_path_map: {},
    // Transparent scene overlays (e.g. water-tank fill frames). Each entry:
    // { id, entity, x, y, width, height, mode:'frames'| 'clip', frames:[{max,image}],
    //   image, tap_action, double_tap_action }
    scene_overlays: [],
    // Per-node click actions. Keys: solar|grid|load|battery|ev|ev2|heat-pump
    // { tap_action: {action:'more-info'| 'navigate'| 'url'| 'none', entity?, navigation_path?, url_path?},
    //   double_tap_action: { ... } }
    node_actions: {},
    wire_hub_links: { ...DEFAULT_WIRE_HUB_LINKS },
    paths: {
      line_solar_load: 'M 351 292 L 352 338 L 352 338',
      line_grid_load: 'M 434 402 Q 434 402 351 375 Q 352 340 351 341',
      line_battery_load: 'M 310 348 Q 353 339 352 338',
      line_junction_home_load: 'M 354 338 Q 386 330 408 324',
      line_wallbox_ev: 'M 164 322 Q 160 368 182 344',
      line_wallbox_ev2: 'M 148 312 Q 126 310 112 316',
      line_solar_grid: 'M 350 292 L 352 374 L 434 402',
      line_solar_battery: 'M 350 292 L 352 338 L 312 348',
      line_grid_battery: 'M 352 340 L 312 348',
      line_heat_pump: 'M 352 345 L 447 323'
    }
  });

  function deepMerge(base, extra) {
    const out = { ...base };
    Object.keys(extra || {}).forEach((k) => {
      const bv = out[k];
      const ev = extra[k];
      if (bv && ev && typeof bv === 'object' && typeof ev === 'object' && !Array.isArray(bv) && !Array.isArray(ev)) {
        out[k] = deepMerge(bv, ev);
      } else {
        out[k] = ev;
      }
    });
    return out;
  }

  function clamp(v, min, max) {
    return Math.min(max, Math.max(min, v));
  }

  function safeNum(value, fallback = 0) {
    const n = parseFloat(value);
    return Number.isFinite(n) ? n : fallback;
  }

  function toWatt(entityState) {
    if (!entityState) return 0;
    const raw = safeNum(entityState.state, 0);
    const unit = String(
      entityState.attributes?.unit_of_measurement ||
      entityState.attributes?.unit ||
      'W'
    ).trim();
    if (unit.toLowerCase() === 'kw') return raw * 1000;
    if (unit === 'MW') return raw * 1000000;
    if (unit === 'mW') return raw / 1000;
    return raw;
  }

  // Reads a battery percentage from an entity's ATTRIBUTES only (never its
  // .state). Used for entities whose state is not a percentage — e.g. an EV
  // power sensor (whose state is watts) that nonetheless exposes a
  // battery_level attribute. Returns NaN when no usable attribute is present.
  function pctFromAttributes(entityState) {
    const attrs = entityState?.attributes;
    if (!attrs) return Number.NaN;
    const candidates = [
      attrs.battery_level,
      attrs.battery,
      attrs.battery_percent,
      attrs.battery_percentage,
      attrs.raw_soc,
      attrs.percentage,
      attrs.level,
      attrs.usable_battery_level
    ];
    for (const candidate of candidates) {
      const parsed = safeNum(candidate, Number.NaN);
      if (Number.isFinite(parsed)) return clamp(parsed, 0, 100);
    }
    return Number.NaN;
  }

  function toPct(entityState, fallback = 0) {
    if (!entityState) return fallback;
    const fromState = safeNum(entityState.state, Number.NaN);
    if (Number.isFinite(fromState)) return clamp(fromState, 0, 100);
    const fromAttrs = pctFromAttributes(entityState);
    if (Number.isFinite(fromAttrs)) return fromAttrs;
    return clamp(fallback, 0, 100);
  }

  function joinAsset(base, file) {
    const b = String(base || '').trim().replace(/\/+$/, '');
    const f = String(file || '').trim();
    if (!f) return '';
    if (f.startsWith('/') || /^https?:\/\//i.test(f)) return f;
    return b ? `${b}/${f.replace(/^\/+/, '')}` : f;
  }

  function sceneFileName(urlOrFile) {
    const value = String(urlOrFile || '').trim();
    if (!value) return '';
    const clean = value.split('#')[0].split('?')[0];
    const parts = clean.split('/');
    return parts[parts.length - 1] || '';
  }

  function sceneProfileKey(urlOrFile) {
    const file = sceneFileName(urlOrFile);
    const standardFile = file.replace(/_heat_pump\.png$/, '.png');
    return BUILT_IN_SCENE_FILES.has(standardFile) ? standardFile : file;
  }

  function configuredSceneUrl(url, base, heatPumpConfigured) {
    if (!heatPumpConfigured) return url;
    const file = sceneFileName(url);
    if (!BUILT_IN_SCENE_FILES.has(file) || url !== joinAsset(base, file)) return url;
    return joinAsset(base, heatPumpSceneFile(file));
  }

  const STOCK_BACKGROUND_BASE = '/local/community/tesla-style-energy-flow/backgrounds';
  const PHOTOREAL_BACKGROUND_BASE = `${STOCK_BACKGROUND_BASE}/photoreal`;

  function pathPointsAtPhotoreal(value) {
    const clean = String(value || '').trim().replace(/\\/g, '/').replace(/\/+$/, '');
    return /(^|\/)photoreal(\/|$)/.test(clean);
  }

  function usesPhotorealFolder(config) {
    // A folder path may stop at `/photoreal` with no trailing slash. The
    // sample house is on when either the asset base or the picture URL
    // points at that folder.
    return pathPointsAtPhotoreal(config?.background_asset_base) || pathPointsAtPhotoreal(config?.background);
  }

  function resolveSceneStyle(config) {
    // v0.40 wrote scene_style into saved cards, then v0.40.1 ignored it and
    // showed the original house again. A later upgrade must not turn those
    // leftover keys back into the sample house. The sample is on only when
    // the card is actually pointed at the photoreal folder.
    return usesPhotorealFolder(config) ? 'photoreal' : 'classic';
  }

  function isStockBackgroundBase(value) {
    const base = String(value || '').trim().replace(/\/+$/, '');
    return !base || base === STOCK_BACKGROUND_BASE || base === PHOTOREAL_BACKGROUND_BASE;
  }

  function isStockBackgroundUrl(value) {
    const url = String(value || '').trim();
    if (!url) return true;
    return url === `${STOCK_BACKGROUND_BASE}/scene_day_clear_idle.png`
      || url === `${PHOTOREAL_BACKGROUND_BASE}/scene_day_clear_idle.png`;
  }

  function heatPumpIconBase(base) {
    const clean = String(base || STOCK_BACKGROUND_BASE).trim().replace(/\/+$/, '');
    return clean.endsWith('/photoreal') ? clean.slice(0, -'/photoreal'.length) : clean;
  }

  function heatPumpIconVisible(config) {
    // v0.40.1 ignores a leftover show_heat_pump_icon key. Honor it only after
    // the new layout options are turned on.
    if (layoutExtrasEnabled(config) && config && Object.prototype.hasOwnProperty.call(config, 'show_heat_pump_icon')) {
      return !!config.show_heat_pump_icon;
    }
    return resolveSceneStyle(config) !== 'photoreal';
  }

  const PHOTOREAL_STOCK_PATHS = Object.freeze({
    line_solar_load: 'M 392 200 L 426 322',
    line_grid_load: 'M 530 362 Q 480 348 426 322',
    line_battery_load: 'M 390 328 L 426 322',
    line_junction_home_load: 'M 426 322 Q 150 -120 100 240',
    line_wallbox_ev: 'M 426 322 Q 280 360 155 375',
    line_wallbox_ev2: 'M 426 322 Q 455 350 470 368',
    line_solar_grid: 'M 392 200 L 426 322 L 530 362',
    line_solar_battery: 'M 392 200 L 426 322 L 390 328',
    line_grid_battery: 'M 426 322 L 390 328',
    line_heat_pump: 'M 426 322 L 460 348'
  });

  function retargetStockPaths(paths, style) {
    const stock = style === 'photoreal' ? PHOTOREAL_STOCK_PATHS : DEFAULT_CONFIG.paths;
    const next = { ...(paths || {}) };
    Object.keys(stock).forEach((key) => {
      const value = String(next[key] || '').trim();
      if (!value || value === DEFAULT_CONFIG.paths[key] || value === PHOTOREAL_STOCK_PATHS[key]) {
        next[key] = stock[key];
      }
    });
    return next;
  }

  function normalizeCardConfig(merged, incoming) {
    const source = incoming || {};
    const cfg = { ...(merged || {}) };
    const style = resolveSceneStyle({ ...cfg, ...source });
    cfg.scene_style = style;
    cfg.layout_extras = source.layout_extras === true;
    if (!cfg.entities || typeof cfg.entities !== 'object' || Array.isArray(cfg.entities)) {
      cfg.entities = { ...(DEFAULT_CONFIG.entities || {}) };
    }
    if (style === 'photoreal' && isStockBackgroundBase(source.background_asset_base ?? cfg.background_asset_base)) {
      cfg.background_asset_base = PHOTOREAL_BACKGROUND_BASE;
    } else if (style === 'classic' && isStockBackgroundBase(source.background_asset_base ?? cfg.background_asset_base)) {
      cfg.background_asset_base = STOCK_BACKGROUND_BASE;
    }
    if (isStockBackgroundUrl(source.background ?? cfg.background)) {
      cfg.background = `${cfg.background_asset_base}/scene_day_clear_idle.png`;
    }
    if (source.scene_frame_height === undefined || source.scene_frame_height === null || source.scene_frame_height === '') {
      cfg.scene_frame_height = style === 'photoreal' ? 450 : 460;
    }
    // Stock installs pick up the wire geometry for the chosen house. A custom
    // background folder, or a path the user already changed, stays as saved.
    if (isStockBackgroundBase(cfg.background_asset_base)) {
      cfg.paths = retargetStockPaths(cfg.paths, style);
    }
    return cfg;
  }

  function layoutFor(config) {
    return resolveSceneStyle(config) === 'photoreal' ? PHOTOREAL_LAYOUT : CLASSIC_LAYOUT;
  }

  function compactStringMap(map) {
    const out = {};
    Object.entries(map || {}).forEach(([key, value]) => {
      if (typeof value !== 'string') return;
      const trimmed = value.trim();
      if (!trimmed) return;
      out[key] = trimmed;
    });
    return out;
  }

  function profileFromConfigPaths(pathsConfig) {
    const src = pathsConfig || {};
    const profile = {};
    Object.entries(FLOW_PATH_KEYS).forEach(([pathId, configKey]) => {
      const d = src[configKey];
      if (typeof d === 'string' && d.trim()) {
        profile[pathId] = d;
      }
    });
    return profile;
  }

  function normalizeLanguageCode(value) {
    const tag = String(value || '')
      .trim()
      .toLowerCase()
      .replace(/_/g, '-');
    if (!tag || tag === 'auto') return tag;
    // Regional bundles (pt-br, pt-pt) must survive normalization, so the
    // full tag is tried before falling back to the bare base tag.
    if (SUPPORTED_LANGS.includes(tag)) return tag;
    if (LANGUAGE_ALIASES.has(tag)) return LANGUAGE_ALIASES.get(tag);
    const base = tag.split('-')[0];
    if (SUPPORTED_LANGS.includes(base)) return base;
    return LANGUAGE_ALIASES.get(base) || base;
  }

  function resolveLanguage(preferred, hass) {
    const pref = normalizeLanguageCode(preferred);
    if (pref && pref !== 'auto' && SUPPORTED_LANGS.includes(pref)) return pref;

    const candidates = [
      hass?.locale?.language,
      hass?.language,
      typeof document !== 'undefined' ? document.documentElement?.lang : '',
      typeof navigator !== 'undefined' ? navigator.language : ''
    ];

    for (const candidate of candidates) {
      const code = normalizeLanguageCode(candidate);
      if (SUPPORTED_LANGS.includes(code)) return code;
    }
    return DEFAULT_LANG;
  }

  function getByPath(obj, path) {
    if (!obj || !path) return undefined;
    const parts = String(path).split('.');
    let cur = obj;
    for (const p of parts) {
      cur = cur?.[p];
      if (cur == null) break;
    }
    return cur;
  }

  function tLang(lang, key, fallback = '') {
    const normalized = normalizeLanguageCode(lang);
    const source = I18N[normalized] || I18N[DEFAULT_LANG];
    const value = getByPath(source, key);
    if (typeof value === 'string' && value.length) return value;

    const defaultValue = getByPath(I18N[DEFAULT_LANG], key);
    if (typeof defaultValue === 'string' && defaultValue.length) return defaultValue;
    return fallback || key;
  }

  function isTruthyPresenceState(entityState) {
    if (!entityState) return false;
    const state = String(entityState.state || '').trim().toLowerCase();
    if (!state || ['unknown', 'unavailable', 'none', 'null'].includes(state)) return false;
    if (['on', 'home', 'present', 'true', 'occupied', 'detected'].includes(state)) return true;
    if (['off', 'not_home', 'away', 'false', 'clear', 'idle'].includes(state)) return false;
    // device_tracker / person: only explicit "home" counts (zone names ≠ home).
    const entityId = String(entityState.entity_id || '');
    const domain = entityId.split('.')[0];
    if (domain === 'device_tracker' || domain === 'person') return false;
    const numeric = Number(state);
    if (Number.isFinite(numeric)) return numeric > 0;
    return true;
  }

  function friendlyEntityName(entityState) {
    const name = String(entityState?.attributes?.friendly_name || '').trim();
    return name || '';
  }

  class EnergyFlowProCard extends HTMLElement {
    static getConfigElement() {
      return document.createElement(`${CARD_TYPE}-editor`);
    }

    static getStubConfig() {
      return deepMerge(DEFAULT_CONFIG, {
        entities: {
          solar_power: 'sensor.solar_power',
          roof_a_power: 'sensor.roof_array_a_power',
          roof_a_voltage: 'sensor.roof_array_a_voltage',
          roof_a_current: 'sensor.roof_array_a_current',
          roof_b_power: 'sensor.roof_array_b_power',
          roof_b_voltage: 'sensor.roof_array_b_voltage',
          roof_b_current: 'sensor.roof_array_b_current',
          grid_power: 'sensor.grid_power',
          battery_power: 'sensor.battery_power',
          load_power: 'sensor.home_load_power',
          battery_level: 'sensor.battery_level',
          ev_power: 'sensor.ev_charging_power',
          ev_battery: 'sensor.ev_battery_level',
          ev_charge_switch: 'switch.ev_charge',
          ev_presence: 'binary_sensor.ev_presence',
          ev2_power: 'sensor.ev2_charging_power',
          ev2_battery: 'sensor.ev2_battery_level',
          ev2_charge_switch: 'switch.ev2_charge',
          ev2_presence: 'binary_sensor.ev2_presence',
          weather: 'weather.home',
          sun: 'sun.sun'
        }
      });
    }

    constructor() {
      super();
      this.attachShadow({ mode: 'open' });
      this._config = deepMerge(DEFAULT_CONFIG, {});
      this._hass = null;
      this._initialized = false;
      this._renderLang = DEFAULT_LANG;
      this._lastAppliedSceneFlowProfile = '';
      this._lastAppliedSceneFlowComponentProfile = '';
      this._bgCacheKey = '';
      this._bgCacheValue = '';
      this._warnedGridInvertIgnored = false;
      this._warnedBatteryInvertIgnored = false;
      this._smoothState = {};
      this._pathLastActive = {};
      this._lastDominant = {};
      this._evSolarOnlyActive = false;
      this._elCache = new Map();
      this._flowLinesCache = null;
      this._syncedFlowAnimations = new WeakSet();
      this._trackedIdsCache = null;
      this._sceneFlowPathMapCache = null;
      this._sceneFlowComponentMapCache = null;
      this._nodeClickTimers = {};
      this._overlayClickTimers = {};
      this._overlayFrameCache = {};
    }

    setConfig(config) {
      this._config = normalizeCardConfig(deepMerge(DEFAULT_CONFIG, config || {}), config || {});
      this._initialized = false;
      this._lastAppliedSceneFlowProfile = '';
      this._lastAppliedSceneFlowComponentProfile = '';
      this._bgCacheKey = '';
      this._bgCacheValue = '';
      this._warnedGridInvertIgnored = false;
      this._warnedBatteryInvertIgnored = false;
      this._warnedBatterySign = false;
      this._smoothState = {};
      this._pathLastActive = {};
      this._lastDominant = {};
      this._evSolarOnlyActive = false;
      this._nodeClickTimers = {};
      this._overlayClickTimers = {};
      this._overlayFrameCache = {};
      // Config-derived caches — invalidate so the next render rebuilds them.
      this._elCache = new Map();
      this._flowLinesCache = null;
      this._syncedFlowAnimations = new WeakSet();
      this._trackedIdsCache = null;
      this._sceneFlowPathMapCache = null;
      this._sceneFlowComponentMapCache = null;
      this._render();
    }

    set hass(hass) {
      const prevHass = this._hass;
      this._hass = hass;
      // HA fires set hass() on every state update in the whole instance, even for
      // entities this card does not read. Skip re-rendering when nothing we
      // actually use has changed. HA reuses the state object reference when an
      // entity's state did not change, so a strict !== check is sufficient and
      // O(N) over the ~24 tracked entity IDs.
      if (!prevHass || this._hasTrackedHassChange(prevHass, hass)) {
        this._render();
      }
    }

    _trackedEntityIds() {
      // Cached: set hass() fires on every state change in the whole instance,
      // so this runs far more often than render. The id list only depends on
      // config, which resets the cache in setConfig().
      if (this._trackedIdsCache) return this._trackedIdsCache;
      const e = (this._config && this._config.entities) || {};
      this._trackedIdsCache = [
        e.solar_power,
        e.grid_power, e.grid_import_power, e.grid_export_power,
        e.battery_power, e.battery_charge_power, e.battery_discharge_power, e.battery_level,
        e.roof_a_power, e.roof_a_voltage, e.roof_a_current,
        e.roof_b_power, e.roof_b_voltage, e.roof_b_current,
        e.load_power, e.heat_pump_power,
        e.ev_power, e.ev_battery, e.ev_charge_switch, e.ev_presence,
        e.ev2_power, e.ev2_battery, e.ev2_charge_switch, e.ev2_presence,
        e.weather,
        e.sun || 'sun.sun',
      ].filter(Boolean);
      const overlays = layoutExtrasEnabled(this._config) && Array.isArray(this._config?.scene_overlays)
        ? this._config.scene_overlays
        : [];
      overlays.forEach((overlay) => {
        const id = String(overlay?.entity || '').trim();
        if (id) this._trackedIdsCache.push(id);
      });
      return this._trackedIdsCache;
    }

    _hasTrackedHassChange(prev, next) {
      if (prev === next) return false;
      if (!prev || !next) return true;
      if (prev.language !== next.language) return true;
      if (prev.locale?.language !== next.locale?.language) return true;
      const ids = this._trackedEntityIds();
      for (const id of ids) {
        if (prev.states[id] !== next.states[id]) return true;
      }
      return false;
    }

    getCardSize() {
      return 6;
    }

    // Sections view: height follows the scene aspect (no forced grey letterbox).
    // Users can still pin rows via the card Layout tab / grid_options.
    getGridOptions() {
      const grid = this._config?.grid_options || {};
      const rows = grid.rows != null ? grid.rows : 'auto';
      const columns = grid.columns != null ? grid.columns : 12;
      return {
        columns,
        rows,
        min_rows: grid.min_rows != null ? grid.min_rows : 3,
        min_columns: grid.min_columns != null ? grid.min_columns : 6
      };
    }

    connectedCallback() {
      if (typeof IntersectionObserver === 'undefined') return;
      if (this._visibilityObserver) return;
      this._visibilityObserver = new IntersectionObserver((entries) => {
        for (const entry of entries) {
          this.classList.toggle('flow-offscreen', !entry.isIntersecting);
        }
      }, { threshold: 0 });
      this._visibilityObserver.observe(this);
    }

    disconnectedCallback() {
      if (this._visibilityObserver) {
        this._visibilityObserver.disconnect();
        this._visibilityObserver = null;
      }
      this.classList.remove('flow-offscreen');
    }

    _entityState(entityId) {
      if (!entityId || !this._hass) return null;
      return this._hass.states[entityId] || null;
    }

    _resolvedLang() {
      return resolveLanguage(this._config.language, this._hass);
    }

    _t(key, fallback = '') {
      return tLang(this._resolvedLang(), key, fallback);
    }

    _formatKW(watt) {
      const value = Math.abs(safeNum(watt, 0));
      const mode = String(this._config.power_unit_mode || 'auto').toLowerCase();
      if (mode === 'w') return `${Math.round(value)} W`;
      if (mode === 'kw') return `${(value / 1000).toFixed(1)} kW`;
      if (value < 1000) return `${Math.round(value)} W`;
      return `${(value / 1000).toFixed(1)} kW`;
    }

    // Memoized shadow-DOM lookup. The static SVG is only (re)built in
    // _renderStatic(), which clears this cache, so cached element refs stay
    // valid for the lifetime of one rendered tree. Missing elements are not
    // cached (re-queried each call), which is fine for the hot path.
    _query(selector) {
      if (!this._elCache) this._elCache = new Map();
      const cached = this._elCache.get(selector);
      if (cached && cached.isConnected) return cached;
      const el = this.shadowRoot.querySelector(selector);
      if (el) this._elCache.set(selector, el);
      return el;
    }

    _setText(id, value) {
      const el = this._query(id);
      if (el && el.textContent !== value) el.textContent = value;
    }

    _toggleNode(id, active) {
      const el = this._query(id);
      if (!el) return;
      const isActive = !!active;
      el.classList.toggle('active', isActive);
      const group = el.closest('.flow-node') || el.closest('g');
      if (group) group.classList.toggle('inactive', !isActive);
    }

    _dominantFlowClass(id, solarW, batteryW, gridW, fallback) {
      const values = { 'flow-solar': solarW, 'flow-green': batteryW, 'flow-broken': gridW };
      let raw = fallback || 'flow-solar';
      let max = -Infinity;
      for (const cls of Object.keys(values)) {
        if (values[cls] > max) { max = values[cls]; raw = cls; }
      }
      const STICK_MARGIN = 1.15;
      const last = this._lastDominant[id];
      if (!last || last === raw || values[raw] > values[last] * STICK_MARGIN) {
        this._lastDominant[id] = raw;
        return raw;
      }
      return last;
    }

    _activatePath(id, cls, watt, minW = FLOW_MIN_W, reverse = false) {
      const key = id + '|' + cls;
      if (watt <= 0) {
        delete this._pathLastActive[key];
        return;
      }
      // Hysteresis: once a path is active, keep it active until the value drops
      // below half the activation threshold. Prevents on/off flicker for flows
      // hovering near the minW boundary (e.g. battery at 60 W with minW 50 W).
      const wasActive = !!this._pathLastActive[key];
      const threshold = wasActive ? minW * 0.5 : minW;
      if (watt < threshold) {
        delete this._pathLastActive[key];
        return;
      }
      const el = this._query(`#${id}`);
      if (!el) return;
      el.classList.add('active', cls);
      el.classList.toggle('flow-reverse', !!reverse);
      const trail = this._query(`[data-flow-path="${id}"]`);
      if (trail) {
        trail.classList.add('active', cls);
        trail.classList.toggle('flow-reverse', !!reverse);
      }
      this._pathLastActive[key] = true;
    }

    _syncFlowTrailAnimations() {
      // Newly activated routes join the current pulse; existing routes keep their
      // clock, including while offscreen. No per-frame JavaScript is needed.
      const animations = Array.from(this.shadowRoot.querySelectorAll('.flow-trail-group.active'))
        .flatMap((group) => typeof group.getAnimations === 'function'
          ? group.getAnimations({ subtree: true }) : []);
      const reference = animations.find((animation) =>
        this._syncedFlowAnimations.has(animation) && animation.currentTime != null) || animations[0];
      const phase = reference?.currentTime ?? 0;
      animations.forEach((animation) => {
        if (!this._syncedFlowAnimations.has(animation)) {
          animation.currentTime = phase;
          this._syncedFlowAnimations.add(animation);
        }
      });
    }

    // Time-based EWMA. Called once per render per smoothed channel. Since the
    // hass setter only re-renders on tracked-entity change (perf optimization
    // elsewhere), dt reflects the actual HA update cadence. The exponential
    // formula gives correct smoothing regardless of variable update intervals.
    _smooth(name, current) {
      const tau = Math.max(0, safeNum(this._config.smoothing_seconds, 0));
      if (tau <= 0) return current;
      const now = (typeof performance !== 'undefined' ? performance.now() : Date.now());
      const prev = this._smoothState[name];
      if (!prev) {
        this._smoothState[name] = { value: current, ts: now };
        return current;
      }
      const dtSec = Math.max(0.001, (now - prev.ts) / 1000);
      const alpha = 1 - Math.exp(-dtSec / tau);
      const next = prev.value + alpha * (current - prev.value);
      this._smoothState[name] = { value: next, ts: now };
      return next;
    }

    _flowThreshold(key, fallback = FLOW_MIN_W) {
      const value = safeNum(this._config.thresholds?.[key], fallback);
      return Math.max(0, value);
    }

    _isEvCharging(evData) {
      const evMinW = Math.max(0, safeNum(this._config.ev_min_w, 150));
      const vehicles = Array.isArray(evData?.vehicles) ? evData.vehicles : [];
      // Decide per vehicle: one with a power sensor counts as charging when it
      // draws above the threshold, a switch-only one when its switch is on. A
      // single global power/switch split (the old behaviour) let a switch-only
      // EV2 be ignored whenever ANY other vehicle exposed a power sensor.
      return vehicles.some((vehicle) => (
        vehicle.hasPowerEntity ? vehicle.power > evMinW : vehicle.switchOn
      ));
    }

    _collectEvData() {
      const evSlots = [
        {
          key: 'ev1',
          powerEntity: this._config.entities.ev_power,
          batteryEntity: this._config.entities.ev_battery,
          chargeSwitchEntity: this._config.entities.ev_charge_switch,
          presenceEntity: this._config.entities.ev_presence,
          customLabel: this._config.ev_label
        },
        {
          key: 'ev2',
          powerEntity: this._config.entities.ev2_power,
          batteryEntity: this._config.entities.ev2_battery,
          chargeSwitchEntity: this._config.entities.ev2_charge_switch,
          presenceEntity: this._config.entities.ev2_presence,
          customLabel: this._config.ev2_label
        }
      ];

      const vehicles = evSlots
        .map((slot) => {
          const configured = !!(slot.powerEntity || slot.batteryEntity || slot.chargeSwitchEntity || slot.presenceEntity);
          const powerState = this._entityState(slot.powerEntity);
          const batteryState = this._entityState(slot.batteryEntity);
          const switchState = this._entityState(slot.chargeSwitchEntity);
          const presenceState = this._entityState(slot.presenceEntity);
          // Only the dedicated battery entity may use its .state as a percentage.
          // For power / presence / switch entities read battery_level-style
          // ATTRIBUTES only — otherwise an EV power sensor reading e.g. 6200 W
          // would be clamped to a bogus 100 % SoC.
          const batteryPct = [
            toPct(batteryState, Number.NaN),
            pctFromAttributes(powerState),
            pctFromAttributes(presenceState),
            pctFromAttributes(switchState)
          ].find((value) => Number.isFinite(value));
          const derivedLabel = (
            friendlyEntityName(powerState) ||
            friendlyEntityName(batteryState) ||
            friendlyEntityName(presenceState) ||
            friendlyEntityName(switchState)
          );
          return {
            key: slot.key,
            configured,
            hasPowerEntity: !!powerState,
            hasBatteryEntity: Number.isFinite(batteryPct) || !!batteryState,
            power: Math.max(0, toWatt(powerState)),
            battery: Number.isFinite(batteryPct) ? batteryPct : 0,
            switchOn: switchState?.state === 'on',
            present: isTruthyPresenceState(presenceState),
            customLabel: String(slot.customLabel || '').trim(),
            derivedLabel
          };
        })
        .filter((vehicle) => vehicle.configured);

      const hasConfiguredSecondaryEv = vehicles.some((vehicle) => vehicle.key === 'ev2');
      const hasPresenceEntities = evSlots.some((slot) => !!slot.presenceEntity);
      const normalized = vehicles.map((vehicle) => ({
        ...vehicle,
        labelText: vehicle.customLabel || vehicle.derivedLabel || (vehicle.key === 'ev2'
          ? 'EV 2'
          : (hasConfiguredSecondaryEv ? 'EV 1' : this._t('card.node.ev', 'EV'))),
        batteryText: vehicle.hasBatteryEntity ? `${Math.round(vehicle.battery)}%` : '--%'
      }));
      const activeVehicles = normalized.filter((vehicle) => vehicle.present || vehicle.power > 0 || vehicle.switchOn);
      const presenceVehicles = normalized.filter((vehicle) => vehicle.present);
      const chargingVehicles = normalized.filter((vehicle) => vehicle.power > 0 || vehicle.switchOn);

      return {
        vehicles: normalized,
        totalPower: normalized.reduce((sum, vehicle) => sum + vehicle.power, 0),
        hasConfiguredSecondaryEv,
        hasPresenceEntities,
        activeVehicles,
        presenceVehicles,
        chargingVehicles
      };
    }

    _weatherGroup(weatherState) {
      const s = String(weatherState || '').toLowerCase();
      if (s === 'lightning') return 'storm';
      if (s === 'rainy' || s === 'pouring' || s === 'lightning-rainy') return 'rain';
      if (s === 'snowy' || s === 'snowy-rainy' || s === 'hail') return 'snow';
      if (s === 'cloudy' || s === 'partlycloudy' || s === 'fog' || s === 'windy' || s === 'windy-variant') return 'cloudy';
      return 'clear';
    }

    _scenePeriod(weatherState) {
      const sunEntity = this._entityState(this._config.entities.sun || 'sun.sun');
      const sunState = String(sunEntity?.state || '').toLowerCase();
      if (sunState === 'above_horizon') return 'day';
      if (sunState === 'below_horizon') return 'night';

      const ws = String(weatherState || '').toLowerCase();
      if (ws === 'clear-night') return 'night';

      const hour = new Date().getHours();
      return hour >= 7 && hour < 19 ? 'day' : 'night';
    }

    _sceneTimeSlot(period) {
      if (period === 'night') return 'night';
      const hour = new Date().getHours();
      if (hour >= 5 && hour < 11) return 'morning';
      if (hour >= 17 && hour < 21) return 'evening';
      return 'afternoon';
    }

    _setSceneTone(timeSlot, weatherGroup) {
      const wrap = this.shadowRoot.querySelector('.wrap');
      if (!wrap) return;
      const stormy = weatherGroup === 'rain' || weatherGroup === 'storm' || weatherGroup === 'snow';
      wrap.dataset.sceneTone = stormy ? 'storm' : (timeSlot || 'afternoon');
      wrap.dataset.sceneStyle = resolveSceneStyle(this._config);
    }

    _defaultBackgroundMap() {
      const base = this._config.background_asset_base || '/local/community/tesla-style-energy-flow/backgrounds';
      const fileForConfig = (file) => this._config.entities.heat_pump_power
        ? heatPumpSceneFile(file)
        : file;
      const out = {};
      Object.entries(SCENE_IMAGE_MAP).forEach(([k, v]) => {
        out[k] = joinAsset(base, fileForConfig(v));
      });
      Object.entries(DUAL_CHARGING_SCENE_IMAGE_MAP).forEach(([k, v]) => {
        out[k] = joinAsset(base, fileForConfig(v));
      });

      out.day_default = out.day_clear_idle || joinAsset(base, fileForConfig('scene_day_clear_idle.png'));
      out.night_default = out.night_clear_idle || joinAsset(base, fileForConfig('scene_night_clear_idle.png'));
      out.default = out.day_clear_idle || joinAsset(base, fileForConfig('scene_day_clear_idle.png'));

      // Alias senza charging state
      out.day_clear = out.day_clear_idle;
      out.day_cloudy = out.day_cloudy_idle;
      out.day_rain = out.day_rain_idle;
      out.day_snow = out.day_snow_idle;
      out.day_storm = out.day_storm_idle;
      out.night_clear = out.night_clear_idle;
      out.night_cloudy = out.night_cloudy_idle;
      out.night_rain = out.night_rain_idle;
      out.night_snow = out.night_snow_idle;
      out.night_storm = out.night_storm_idle;
      return out;
    }

    // Both maps only depend on the (immutable-per-config) scene overrides, yet
    // they are read on every dynamic render. deepMerge rebuilds hundreds of
    // nested objects each call, so memoize and invalidate in setConfig().
    _sceneFlowPathMap() {
      if (!this._sceneFlowPathMapCache) {
        const layout = layoutFor(this._config);
        const defaults = this._config.entities.heat_pump_power
          ? layout.sceneFlowPathMap
          : layout.standardSceneFlowPathMap;
        this._sceneFlowPathMapCache = deepMerge(defaults, this._config.scene_path_map || {});
      }
      return this._sceneFlowPathMapCache;
    }

    _sceneFlowComponentMap() {
      if (!this._sceneFlowComponentMapCache) {
        const layout = layoutFor(this._config);
        const defaults = this._config.entities.heat_pump_power
          ? layout.sceneFlowComponentMap
          : layout.standardSceneFlowComponentMap;
        this._sceneFlowComponentMapCache = deepMerge(defaults, this._config.scene_component_map || {});
      }
      return this._sceneFlowComponentMapCache;
    }

    _resolveBackground(evCharging, hasSecondaryEv = false, ev2Only = false) {
      const cfg = this._config;
      if (!cfg.dynamic_background) {
        return configuredSceneUrl(cfg.background, cfg.background_asset_base, !!cfg.entities.heat_pump_power);
      }

      // Memoize: this is called every dynamic render but only changes when
      // weather/sun/EV state changes. The map composition and ~7 trim/lookup
      // ops in _computeBackground are otherwise repeated identically each frame.
      const weatherState = this._entityState(cfg.entities.weather)?.state || '';
      const sunState = this._entityState(cfg.entities.sun || 'sun.sun')?.state || '';
      // period and timeSlot are derived from the clock (when the sun entity is
      // unavailable) and drive morning/afternoon/evening + day/night scene
      // lookups, so they MUST be part of the cache key — otherwise the cached
      // background stays stale across a slot/period boundary until weather, sun
      // or EV state happens to change.
      const period = this._scenePeriod(weatherState);
      const timeSlot = this._sceneTimeSlot(period);
      const cacheKey = `${weatherState}|${sunState}|${period}|${timeSlot}|${evCharging ? 1 : 0}|${hasSecondaryEv ? 1 : 0}|${ev2Only ? 1 : 0}`;
      if (this._bgCacheKey === cacheKey) return this._bgCacheValue;

      const result = this._computeBackground(evCharging, hasSecondaryEv, weatherState, ev2Only);
      this._bgCacheKey = cacheKey;
      this._bgCacheValue = result;
      return result;
    }

    _computeBackground(evCharging, hasSecondaryEv, weatherState, ev2Only = false) {
      const cfg = this._config;
      const period = this._scenePeriod(weatherState);
      const timeSlot = this._sceneTimeSlot(period);
      const weatherGroup = this._weatherGroup(weatherState);
      const chargeState = evCharging ? 'charging' : 'idle';
      const map = {
        ...this._defaultBackgroundMap(),
        ...compactStringMap(cfg.background_map || {})
      };

      if (ev2Only && evCharging) {
        for (const key of [
          `${timeSlot}_${weatherGroup}_ev2_only`,
          `${period}_${weatherGroup}_ev2_only`,
          `${period}_clear_ev2_only`
        ]) {
          const url = String(map[key] || '').trim();
          if (url) return url;
        }
      }

      if (hasSecondaryEv && evCharging) {
        const dualExactKey = `${period}_${weatherGroup}_dual_charging`;
        const dualExactUrl = String(map[dualExactKey] || '').trim();
        if (dualExactUrl) return dualExactUrl;

        const dualClearKey = `${period}_clear_dual_charging`;
        const dualClearUrl = String(map[dualClearKey] || '').trim();
        if (dualClearUrl) return dualClearUrl;
      }

      const timeExactKey = `${timeSlot}_${weatherGroup}_${chargeState}`;
      const timeExactUrl = String(map[timeExactKey] || '').trim();
      if (timeExactUrl) return timeExactUrl;

      const timeClearKey = `${timeSlot}_clear_${chargeState}`;
      const timeClearUrl = String(map[timeClearKey] || '').trim();
      if (timeClearUrl) return timeClearUrl;

      const timeWeatherKey = `${timeSlot}_${weatherGroup}`;
      const timeWeatherUrl = String(map[timeWeatherKey] || '').trim();
      if (timeWeatherUrl) return timeWeatherUrl;

      const timeDefaultKey = `${timeSlot}_default`;
      const timeDefaultKeyUrl = String(map[timeDefaultKey] || '').trim();
      if (timeDefaultKeyUrl) return timeDefaultKeyUrl;

      const timeDefaultUrl = String(map[timeSlot] || '').trim();
      if (timeDefaultUrl) return timeDefaultUrl;

      const exactKey = `${period}_${weatherGroup}_${chargeState}`;
      const exactUrl = String(map[exactKey] || '').trim();
      const exactFile = sceneFileName(exactUrl);
      const isNightLegacy = period === 'night' && LEGACY_SCENE_IMAGES.has(exactFile);
      if (exactUrl && !isNightLegacy) return exactUrl;

      const clearKey = `${period}_clear_${chargeState}`;
      const clearUrl = String(map[clearKey] || '').trim();
      if (clearUrl) return clearUrl;

      const periodDefault = String(map[`${period}_default`] || '').trim();
      if (periodDefault) return periodDefault;

      const defaultUrl = String(map.default || '').trim();
      if (defaultUrl) return defaultUrl;

      const fallbackFile = chargeState === 'charging'
        ? (hasSecondaryEv ? DUAL_CHARGING_SCENE_IMAGE_MAP.day_clear_dual_charging : SCENE_IMAGE_MAP.day_clear_charging)
        : SCENE_IMAGE_MAP.day_clear_idle;
      const legacyFallback = joinAsset(
        cfg.background_asset_base || '/local/community/tesla-style-energy-flow/backgrounds',
        cfg.entities.heat_pump_power ? heatPumpSceneFile(fallbackFile) : fallbackFile
      );
      if (legacyFallback) return legacyFallback;

      return cfg.background;
    }

    _setBackground(url) {
      const img = this.shadowRoot.querySelector('#flow-scene-image');
      if (!img || !url) return;
      if (img.getAttribute('href') !== url) {
        img.setAttribute('href', url);
      }
    }

    _applyBackgroundFit() {
      const img = this.shadowRoot.querySelector('#flow-scene-image');
      if (!img) return;
      // Fill the card box (no letterbox bars). Crop only if cell aspect differs.
      const next = 'xMidYMid slice';
      if (img.getAttribute('preserveAspectRatio') !== next) {
        img.setAttribute('preserveAspectRatio', next);
      }
      if (img.getAttribute('width') !== '600') img.setAttribute('width', '600');
      if (img.getAttribute('height') !== '460') img.setAttribute('height', '460');
      // Frame / matte / crop are applied in _renderStatic via nested SVG.
    }

    _isEntityOnline(entityId) {
      if (!entityId) return false;
      const st = this._entityState(entityId);
      if (!st) return false;
      const state = String(st.state || '').trim().toLowerCase();
      return !!state && state !== 'unavailable' && state !== 'unknown';
    }

    _isBatteryOnline() {
      const e = this._config?.entities || {};
      const ids = [
        e.battery_level,
        e.battery_power,
        e.battery_charge_power,
        e.battery_discharge_power
      ].filter(Boolean);
      if (!ids.length) return false;
      return ids.some((id) => this._isEntityOnline(id));
    }

    _applySceneNodeOrigins(sceneHref) {
      const sceneKey = sceneProfileKey(sceneHref);
      Object.entries(NODE_GROUP_IDS).forEach(([nodeKey, groupId]) => {
        const group = this.shadowRoot.querySelector(`#${groupId}`);
        if (!group) return;
        const origin = resolveNodeOrigin(this._config, nodeKey, sceneKey);
        const next = `translate(${origin.x}, ${origin.y})`;
        if (group.getAttribute('transform') !== next) {
          group.setAttribute('transform', next);
        }
      });
    }


    _setHeatPumpIcon(url) {
      const img = this.shadowRoot.querySelector('#heat-pump-icon');
      if (!img || !url) return;
      if (img.getAttribute('href') !== url) {
        img.setAttribute('href', url);
      }
    }

    _resolveScenePathProfile(sceneKey) {
      return resolveScenePathProfile(this._config, sceneKey);
    }

    _initialPathProfile() {
      return resolveScenePathProfile(this._config, sceneProfileKey(this._config.background));
    }

    _applyPathProfile(profile, marker) {
      if (!profile || typeof profile !== 'object') return false;
      let applied = false;
      Object.keys(FLOW_PATH_KEYS).forEach((pathId) => {
        const d = profile[pathId];
        if (typeof d !== 'string' || !d.trim()) return;
        const path = this.shadowRoot.querySelector(`#${pathId}`);
        if (!path) return;
        if (path.getAttribute('d') !== d) {
          path.setAttribute('d', d);
          this._query(`[data-flow-path="${pathId}"]`)?.querySelectorAll('.flow-trail').forEach((trail) => {
            trail.setAttribute('d', d);
          });
        }
        applied = true;
      });
      if (applied && marker) this._lastAppliedSceneFlowProfile = marker;
      return applied;
    }

    _layoutSignature() {
      const cfg = this._config || {};
      return JSON.stringify({
        scale: cfg.scene_scale,
        frameH: cfg.scene_frame_height,
        padT: cfg.scene_pad_top,
        padB: cfg.scene_pad_bottom,
        nodes: cfg.scene_node_map || {},
        paths: cfg.scene_path_map || {},
        components: cfg.scene_component_map || {},
        basePaths: cfg.paths || {}
      });
    }

    _applySceneFlowPaths(sceneHref) {
      const sceneKey = sceneProfileKey(sceneHref);
      const sceneProfile = this._resolveScenePathProfile(sceneKey);
      const marker = `${sceneKey}:${this._layoutSignature()}`;
      if (this._lastAppliedSceneFlowProfile === marker) return;
      this._applyPathProfile(sceneProfile, marker);
    }

    _hasUserComponentLayout() {
      const comps = (this._config && this._config.scene_component_map) || {};
      const shared = comps['*'] || comps.default;
      return !!(shared && typeof shared === 'object' && Object.keys(shared).length);
    }

    _applyComponentProfile(profile, marker) {
      if (!profile || typeof profile !== 'object') return false;
      let applied = false;
      Object.keys(FLOW_COMPONENT_BINDINGS).forEach((componentKey) => {
        const binding = FLOW_COMPONENT_BINDINGS[componentKey];
        const values = profile[componentKey];
        if (!binding || !values || typeof values !== 'object') return;
        const target = this.shadowRoot.querySelector(`#${binding.id}`);
        if (!target) return;
        const attrs = {};
        binding.attrs.forEach((attr) => {
          if (!Object.prototype.hasOwnProperty.call(values, attr)) return;
          attrs[attr] = values[attr];
        });
        if (this._setSvgAttrs(target, attrs)) applied = true;
      });
      // Always keep % / arrow glued beside kW. Skip the other auto-fitters when
      // the user has a custom layout so guides and label stacks stay put.
      if (this._alignCompactValueRows()) applied = true;
      if (!this._hasUserComponentLayout()) {
        if (this._alignLabelPowerColumns()) applied = true;
        if (this._fitTextBlocksToViewBox()) applied = true;
        if (this._alignCompactValueRows()) applied = true;
        if (this._alignGuideTextClearance()) applied = true;
      }
      if (applied && marker) this._lastAppliedSceneFlowComponentProfile = marker;
      return applied;
    }

    _setSvgAttrs(targetOrSelector, attrs) {
      const target = typeof targetOrSelector === 'string'
        ? this.shadowRoot.querySelector(targetOrSelector)
        : targetOrSelector;
      if (!target || !attrs || typeof attrs !== 'object') return false;
      let applied = false;
      Object.entries(attrs).forEach(([attr, value]) => {
        if (value === undefined || value === null) return;
        const nextValue = String(value);
        if (target.getAttribute(attr) === nextValue) return;
        target.setAttribute(attr, nextValue);
        applied = true;
      });
      return applied;
    }

    _alignCompactValueRow(powerSelector, arrowSelector, percentSelector) {
      const power = this.shadowRoot.querySelector(powerSelector);
      if (!power) return false;
      const powerX = safeNum(power.getAttribute('x'), -8);
      const powerY = safeNum(power.getAttribute('y'), 97);
      const arrowApplied = this._setSvgAttrs(arrowSelector, { x: powerX + COMPACT_VALUE_ROW.arrowOffsetX, y: powerY });
      const percentApplied = this._setSvgAttrs(percentSelector, { x: powerX + COMPACT_VALUE_ROW.percentOffsetX, y: powerY });
      return arrowApplied || percentApplied;
    }

    _alignCompactValueRows() {
      let applied = false;
      [
        ['#flow-battery-power', '#flow-battery-arrow', '#flow-battery-pct'],
        ['#flow-ev-power', '#flow-ev-arrow', '#flow-ev-pct'],
        ['#flow-ev2-power', '#flow-ev2-arrow', '#flow-ev2-pct']
      ].forEach(([powerSelector, arrowSelector, percentSelector]) => {
        if (this._alignCompactValueRow(powerSelector, arrowSelector, percentSelector)) applied = true;
      });
      return applied;
    }

    _alignLabelPowerColumns() {
      let applied = false;
      GUIDE_ALIGNED_TEXT_PAIRS.forEach(([labelSelector, powerSelector, guideSelector]) => {
        const label = this.shadowRoot.querySelector(labelSelector);
        const power = this.shadowRoot.querySelector(powerSelector);
        if (!label || !power) return;
        const guide = this.shadowRoot.querySelector(guideSelector);
        const targetX = guide?.getAttribute('x1') ?? power.getAttribute('x');
        if (targetX === null) return;
        if (this._setSvgAttrs(label, { x: targetX })) applied = true;
        if (this._setSvgAttrs(power, { x: targetX })) applied = true;
      });
      return applied;
    }

    _sceneViewBox() {
      const sceneScale = clamp(safeNum(this._config.scene_scale, 1), 0.6, 1.4);
      return {
        minX: 300 - (300 / sceneScale),
        maxX: 300 + (300 / sceneScale),
        minY: 230 - (230 / sceneScale),
        maxY: 230 + (230 / sceneScale)
      };
    }

    // The heat pump text sits right of the unit, and several scenes place the
    // unit close to the right edge. Long translations or custom labels would
    // run off the card there, so pull the text left just enough to fit. When
    // even that would put it on the artwork, move it above the unit instead.
    _fitHeatPumpTextToViewBox(sceneKey, origin) {
      const label = this._query('#flow-heat-pump-label');
      const power = this._query('#flow-heat-pump-power');
      const guide = this._query('#flow-heat-pump-guide');
      if (!label || !power || !guide || typeof label.getBBox !== 'function') return;
      const fitKey = `${sceneKey}|${label.textContent}|${power.textContent}`;
      if (this._heatPumpFitKey === fitKey) return;
      const map = this._sceneFlowComponentMap();
      const profile = map[sceneKey] || map['scene_day_clear_idle.png'] || {};
      const base = (key, fallback) => ({ ...fallback, ...(profile[key] || {}) });
      const baseLabel = base('heat-pump-label', HEAT_PUMP_COMPONENTS['heat-pump-label']);
      const basePower = base('heat-pump-power', HEAT_PUMP_COMPONENTS['heat-pump-power']);
      const baseGuide = base('heat-pump-guide', HEAT_PUMP_COMPONENTS['heat-pump-guide']);
      let labelWidth = 0;
      let powerWidth = 0;
      try {
        labelWidth = label.getBBox().width;
        powerWidth = power.getBBox().width;
      } catch (_) {
        return;
      }
      // Hidden or not yet laid out; try again on the next render.
      if (!labelWidth && !powerWidth) return;
      const maxX = this._sceneViewBox().maxX - 4 - origin.x;
      const halfWidth = Math.max(labelWidth, powerWidth) / 2;
      const besideUnit = basePower.y > HEAT_PUMP_ICON.top;
      const shiftToFit = (x) => Math.min(x, maxX - halfWidth);
      // Beside the unit the text must start right of the artwork; move it
      // right for long labels, left near the edge, as far as the card allows.
      const sideGuide = baseGuide.y1 === baseGuide.y2;
      // Preferred: text right of a short sideways guide. Tighter: text right
      // against the artwork without the guide. Otherwise: above the unit.
      const withGuideX = (sideGuide ? baseGuide.x1 + 6 : HEAT_PUMP_ICON.right + 3) + halfWidth;
      const bareX = HEAT_PUMP_ICON.right + halfWidth;
      const besideX = shiftToFit(Math.max(basePower.x, withGuideX));
      const bareBesideX = shiftToFit(Math.max(basePower.x, bareX));
      // Above the unit the text is centred as far as the home guide allows:
      // that guide drops onto the distribution box just left of the unit.
      const homeGuide = profile['load-guide'];
      const homeGuideX = homeGuide ? homeGuide.x1 + FLOW_LAYOUT_ORIGINS.load.x - origin.x : -Infinity;
      const aboveLayout = (above) => {
        const x = shiftToFit(Math.max(0, homeGuideX + 4 + halfWidth));
        const guideX = clamp(x, -HEAT_PUMP_ICON.right + 10, HEAT_PUMP_ICON.right - 10);
        const guide = above['heat-pump-guide'];
        return {
          label: { x, y: above['heat-pump-label'].y },
          power: { x, y: above['heat-pump-power'].y },
          guide: { x1: guideX, y1: guide.y1, x2: guideX, y2: guide.y2 },
          guideVisible: true
        };
      };
      let next;
      if (!besideUnit) {
        next = aboveLayout({ 'heat-pump-label': baseLabel, 'heat-pump-power': basePower, 'heat-pump-guide': baseGuide });
      } else if (besideX >= withGuideX || bareBesideX >= bareX) {
        const targetX = besideX >= withGuideX ? besideX : bareBesideX;
        const shift = targetX - basePower.x;
        const textLeft = targetX - halfWidth;
        next = {
          label: { ...baseLabel, x: baseLabel.x + shift },
          power: { ...basePower, x: basePower.x + shift },
          // A sideways guide ends just short of the text.
          guide: sideGuide ? { ...baseGuide, x2: textLeft - 2 } : baseGuide,
          guideVisible: besideX >= withGuideX
        };
      } else {
        next = aboveLayout(HEAT_PUMP_DUAL_COMPONENTS);
      }
      const round = (v) => Number(v.toFixed(2));
      this._setSvgAttrs(label, { x: round(next.label.x), y: round(next.label.y) });
      this._setSvgAttrs(power, { x: round(next.power.x), y: round(next.power.y) });
      this._setSvgAttrs(guide, {
        x1: round(next.guide.x1), y1: round(next.guide.y1),
        x2: round(next.guide.x2), y2: round(next.guide.y2),
        visibility: next.guideVisible ? 'visible' : 'hidden'
      });
      this._heatPumpFitKey = fitKey;
    }

    _elementSceneY(el) {
      if (!el) return 0;
      let y = safeNum(el.getAttribute('y'), 0);
      let node = el.parentElement;
      while (node && node.tagName?.toLowerCase() !== 'svg') {
        const transform = node.getAttribute?.('transform') || '';
        const match = transform.match(/translate\(\s*[-\d.]+(?:[,\s]+([-\d.]+))?/);
        if (match) y += safeNum(match[1], 0);
        node = node.parentElement;
      }
      return y;
    }

    _shiftTextY(targets, delta) {
      let applied = false;
      targets.forEach((target) => {
        const y = safeNum(target.getAttribute('y'), 0);
        if (this._setSvgAttrs(target, { y: Number((y + delta).toFixed(2)) })) applied = true;
      });
      return applied;
    }

    _shiftGuideY(guide, delta) {
      const y1 = safeNum(guide.getAttribute('y1'), 0);
      const y2 = safeNum(guide.getAttribute('y2'), y1);
      return this._setSvgAttrs(guide, {
        y1: Number((y1 + delta).toFixed(2)),
        y2: Number((y2 + delta).toFixed(2))
      });
    }

    _fitTextBlockToViewBox(selectors, viewBox) {
      const targets = selectors
        .map((selector) => this.shadowRoot.querySelector(selector))
        .filter(Boolean);
      if (!targets.length) return false;
      const baselines = targets.map((target) => this._elementSceneY(target));
      const top = Math.min(...baselines);
      const bottom = Math.max(...baselines);
      const minY = viewBox.minY + VIEWBOX_TEXT_FIT.margin;
      const maxY = viewBox.maxY - VIEWBOX_TEXT_FIT.margin;
      let delta = 0;
      if (top < minY) delta = minY - top;
      if (bottom + delta > maxY) delta = maxY - bottom;
      if (!delta) return false;
      return this._shiftTextY(targets, delta);
    }

    _fitGuideTextPairToViewBox(label, power, guide, viewBox) {
      const bottom = Math.max(this._elementSceneY(label), this._elementSceneY(power));
      const maxY = viewBox.maxY - VIEWBOX_TEXT_FIT.margin;
      if (bottom <= maxY) return false;
      const y1 = safeNum(guide.getAttribute('y1'), 0);
      const y2 = safeNum(guide.getAttribute('y2'), y1);
      const guideTop = Math.min(y1, y2);
      const powerY = safeNum(power.getAttribute('y'), 0);
      const labelY = safeNum(label.getAttribute('y'), powerY - VIEWBOX_TEXT_FIT.labelPowerGap);
      const gap = Math.abs(powerY - labelY) || VIEWBOX_TEXT_FIT.labelPowerGap;
      const nextPowerY = guideTop - this._guideTextGap();
      const nextLabelY = nextPowerY - gap;
      let applied = false;
      if (this._setSvgAttrs(label, { y: nextLabelY })) applied = true;
      if (this._setSvgAttrs(power, { y: nextPowerY })) applied = true;
      const fitted = this._fitTextBlockToViewBox([`#${label.id}`, `#${power.id}`], viewBox);
      return applied || fitted;
    }

    _fitBatteryBlockToViewBox(viewBox) {
      const label = this.shadowRoot.querySelector('#flow-battery-label');
      const power = this.shadowRoot.querySelector('#flow-battery-power');
      const guide = this.shadowRoot.querySelector('#flow-battery-guide');
      if (!label || !power || !guide) return false;
      const baselines = [label, power].map((target) => this._elementSceneY(target));
      const top = Math.min(...baselines);
      const bottom = Math.max(...baselines);
      const minY = viewBox.minY + VIEWBOX_TEXT_FIT.margin;
      const maxY = viewBox.maxY - VIEWBOX_TEXT_FIT.margin;
      let delta = 0;
      if (top < minY) delta = minY - top;
      if (bottom + delta > maxY) delta = maxY - bottom;
      if (!delta) return false;
      let applied = false;
      if (this._shiftTextY([label, power], delta)) applied = true;
      if (this._shiftGuideY(guide, delta)) applied = true;
      return applied;
    }

    _fitTextBlocksToViewBox() {
      const viewBox = this._sceneViewBox();
      let applied = false;
      GUIDE_ALIGNED_TEXT_PAIRS.forEach(([labelSelector, powerSelector, guideSelector]) => {
        const label = this.shadowRoot.querySelector(labelSelector);
        const power = this.shadowRoot.querySelector(powerSelector);
        const guide = this.shadowRoot.querySelector(guideSelector);
        if (!label || !power || !guide) return;
        if (this._fitGuideTextPairToViewBox(label, power, guide, viewBox)) applied = true;
        if (this._fitTextBlockToViewBox([labelSelector, powerSelector], viewBox)) applied = true;
      });
      if (this._fitBatteryBlockToViewBox(viewBox)) applied = true;
      return applied;
    }

    _guideTextGap() {
      const fontScale = clamp(safeNum(this._config.font_scale, 1), 0.75, 1.35);
      return GUIDE_TEXT_CLEARANCE.base + ((fontScale - 1) * GUIDE_TEXT_CLEARANCE.scaleExtra);
    }

    _moveGuideEndpoint(guide, attr, value) {
      return this._setSvgAttrs(guide, { [attr]: Number(value.toFixed(2)) });
    }

    _alignGuideTextClearance() {
      const gap = this._guideTextGap();
      let applied = false;
      GUIDE_CLEARANCE_TEXT_PAIRS.forEach(([labelSelector, powerSelector, guideSelector]) => {
        const label = this.shadowRoot.querySelector(labelSelector);
        const power = this.shadowRoot.querySelector(powerSelector);
        const guide = this.shadowRoot.querySelector(guideSelector);
        if (!label || !power || !guide) return;

        const labelY = safeNum(label.getAttribute('y'), 0);
        const powerY = safeNum(power.getAttribute('y'), labelY);
        const textTop = Math.min(labelY, powerY);
        const textBottom = Math.max(labelY, powerY);
        const y1 = safeNum(guide.getAttribute('y1'), 0);
        const y2 = safeNum(guide.getAttribute('y2'), y1);
        const guideTop = Math.min(y1, y2);
        const guideBottom = Math.max(y1, y2);
        const textCenter = (textTop + textBottom) / 2;
        const guideCenter = (guideTop + guideBottom) / 2;

        if (textCenter <= guideCenter) {
          const nearAttr = y1 <= y2 ? 'y1' : 'y2';
          const nearValue = nearAttr === 'y1' ? y1 : y2;
          const nextNear = Math.max(nearValue, textBottom + gap);
          if (this._moveGuideEndpoint(guide, nearAttr, nextNear)) applied = true;
        } else {
          const nearAttr = y1 >= y2 ? 'y1' : 'y2';
          const nearValue = nearAttr === 'y1' ? y1 : y2;
          const nextNear = Math.min(nearValue, textTop - gap);
          if (this._moveGuideEndpoint(guide, nearAttr, nextNear)) applied = true;
        }
      });
      return applied;
    }

    _resolveSceneComponentProfile(sceneKey) {
      return resolveSceneComponentProfile(this._sceneFlowComponentMap(), sceneKey);
    }

    _applySceneFlowComponents(sceneHref) {
      const sceneKey = sceneProfileKey(sceneHref);
      const sceneProfile = resolveSceneComponentProfile(this._sceneFlowComponentMap(), sceneKey);
      if (!sceneProfile || !Object.keys(sceneProfile).length) return;
      const marker = `${sceneKey}:${JSON.stringify(sceneProfile)}`;
      if (this._lastAppliedSceneFlowComponentProfile === marker) return;
      this._applyComponentProfile(sceneProfile, marker);
    }

    _hasUserHeatPumpLayout() {
      const nodes = (this._config && this._config.scene_node_map) || {};
      const comps = (this._config && this._config.scene_component_map) || {};
      if (nodes['*']?.['heat-pump'] || nodes.default?.['heat-pump']) return true;
      const shared = comps['*'] || comps.default || {};
      return !!(shared['heat-pump-label'] || shared['heat-pump-power'] || shared['heat-pump-guide']);
    }

    _renderStatic() {
      const cfg = this._config;
      const p = this._initialPathProfile();
      const initialBackground = configuredSceneUrl(cfg.background, cfg.background_asset_base, !!cfg.entities.heat_pump_power);
      const showLabelsClass = cfg.show_labels ? '' : 'hide-labels';
      const titleText = String(cfg.title || '');
      const titleHtml = (cfg.show_header !== false && titleText) ? `<div class="card-title">${titleText}</div>` : '';
      const sceneScale = clamp(safeNum(cfg.scene_scale, 1), 0.6, 1.4);
      const fontScale = clamp(safeNum(cfg.font_scale, 1), 0.75, 1.35);
      const backgroundDim = clamp(safeNum(cfg.background_dim, 1), 0, 1);
      const extrasOn = layoutExtrasEnabled(cfg);
      const inactiveOpacity = extrasOn
        ? clamp(safeNum(cfg.inactive_label_opacity, 0.62), 0.15, 1)
        : 0.45;
      // Layout coords for nodes/overlays stay 600×460. Outer frame aspect is adjustable.
      const designW = 600;
      const designH = 460;
      const classicHouse = resolveSceneStyle(cfg) !== 'photoreal';
      // Leftover v0.40 frame keys stay ignored until the new layout options
      // are turned on. The original house keeps the 600×460 window. The
      // optional sample pictures use 450.
      const frameW = extrasOn ? clamp(safeNum(cfg.scene_frame_width, 600), 400, 900) : 600;
      const frameH = extrasOn
        ? clamp(safeNum(cfg.scene_frame_height, classicHouse ? 460 : 450), 280, 640)
        : (classicHouse ? 460 : 450);
      let padTop = extrasOn ? clamp(safeNum(cfg.scene_pad_top, 0), -150, 180) : 0;
      let padBottom = extrasOn ? clamp(safeNum(cfg.scene_pad_bottom, 0), -150, 180) : 0;
      // Positive = solid matte inset in the outer frame; negative = crop into design space.
      const cropTop = Math.max(0, -padTop);
      const cropBottom = Math.max(0, -padBottom);
      let matteTop = Math.max(0, padTop);
      let matteBottom = Math.max(0, padBottom);
      const maxMatte = frameH - 100;
      if (matteTop + matteBottom > maxMatte) {
        const s = maxMatte / (matteTop + matteBottom);
        matteTop = Math.floor(matteTop * s);
        matteBottom = Math.floor(matteBottom * s);
      }
      const maxCrop = designH - 120;
      let contentY = cropTop;
      let contentH = designH - cropTop - cropBottom;
      if (contentH < 120) {
        contentY = Math.min(contentY, designH - 120);
        contentH = 120;
      }
      if (contentH > maxCrop + 120) {
        contentH = designH - contentY - Math.min(cropBottom, designH - contentY - 120);
      }
      const innerY = matteTop;
      const innerH = Math.max(100, frameH - matteTop - matteBottom);
      const matteColor = (extrasOn && cssHexColor(cfg.scene_matte_color, ''))
        || 'var(--ha-card-background, var(--card-background-color, #1c1c1c))';
      const pathD = (id, configKey) => p[id] || cfg.paths?.[configKey] || DEFAULT_CONFIG.paths[configKey];
      const layoutSceneKey = sceneProfileKey(cfg.background);
      const nodeAt = (key) => resolveNodeOrigin(cfg, key, layoutSceneKey);
      const solarAt = nodeAt('solar');
      const gridAt = nodeAt('grid');
      const loadAt = nodeAt('load');
      const batteryAt = nodeAt('battery');
      const evAt = nodeAt('ev');
      const ev2At = nodeAt('ev2');
      const heatPumpAt = nodeAt('heat-pump');
      this._lastAppliedSceneFlowProfile = '';
      this._lastAppliedSceneFlowComponentProfile = '';
      this._heatPumpFitKey = '';
      // The previous element tree is about to be replaced — drop cached refs.
      this._elCache = new Map();
      this._flowLinesCache = null;
      this._syncedFlowAnimations = new WeakSet();
      const vbX = (frameW / 2) - ((frameW / 2) / sceneScale);
      const vbY = (frameH / 2) - ((frameH / 2) / sceneScale);
      const vbW = frameW / sceneScale;
      const vbH = frameH / sceneScale;

      this.shadowRoot.innerHTML = `
        <style>
          :host {
            display: block;
            width: 100%;
            height: auto;
            background: transparent;
            --flow-inactive-opacity: ${inactiveOpacity};
            ${wireColorVars(cfg)};
          }
          ha-card {
            display: block;
            width: 100%;
            height: auto;
            overflow: hidden;
            background: transparent !important;
            padding: 0 !important;
            margin: 0 !important;
            box-shadow: none;
            border: 0 !important;
            border-radius: 12px;
          }
          .wrap {
            display: flex;
            flex-direction: column;
            width: 100%;
            height: auto;
            box-sizing: border-box;
            padding: 0;
            --flow-font-scale: ${fontScale};
            background: transparent;
            line-height: 0;
          }
          .card-title {
            flex: 0 0 auto;
            font-size: calc(14px * var(--flow-font-scale));
            font-weight: 600;
            letter-spacing: 0.04em;
            padding: 14px 14px 8px;
            color: var(--primary-text-color);
            line-height: 1.3;
          }
          .scene {
            flex: 0 0 auto;
            padding: 0;
            margin: 0;
            width: 100%;
            aspect-ratio: ${frameW} / ${frameH};
            line-height: 0;
          }
          svg {
            width: 100%;
            height: 100%;
            display: block;
            border-radius: 12px;
            border: 0;
            background: transparent;
          }
          .scene-matte {
            fill: ${matteColor};
          }
          .flow-scene-dim {
            fill: #020817;
            opacity: 0.34;
          }
          .flow-sky-dim {
            fill: url(#flow-sky-fade);
            opacity: 0.55;
          }
          .flow-bottom-dim {
            fill: url(#flow-bottom-fade);
            opacity: 0.42;
          }
          .flow-vignette {
            fill: url(#flow-vignette);
            opacity: 0.5;
          }
          .wrap[data-scene-tone="morning"] .flow-scene-dim {
            fill: #08213c;
            opacity: 0.36;
          }
          .wrap[data-scene-tone="morning"] .flow-sky-dim {
            opacity: 0.45;
          }
          .wrap[data-scene-tone="afternoon"] .flow-scene-dim {
            fill: #06111f;
            opacity: 0.28;
          }
          .wrap[data-scene-tone="afternoon"] .flow-sky-dim {
            opacity: 0.4;
          }
          .wrap[data-scene-tone="evening"] .flow-scene-dim {
            fill: #080f1c;
            opacity: 0.48;
          }
          .wrap[data-scene-tone="evening"] .flow-sky-dim {
            opacity: 0.58;
          }
          .wrap[data-scene-tone="night"] .flow-scene-dim,
          .wrap[data-scene-tone="storm"] .flow-scene-dim {
            fill: #020712;
            opacity: 0.58;
          }
          .wrap[data-scene-tone="storm"] .flow-sky-dim {
            opacity: 0.72;
          }
          .flow-node-bg {
            fill: rgba(255,255,255,0.08);
            transition: fill 0.2s ease, filter 0.2s ease;
            display: none;
          }
          .flow-node-bg.active {
            fill: rgba(255,255,255,0.72);
            filter: drop-shadow(0 0 6px rgba(255,255,255,0.35));
          }
          /* Inverter hub is editor-only — never show a marker on the live card. */
          .flow-node-bg.inverter-hub,
          #inverter-node-group {
            display: none !important;
          }
          .wrap[data-layout-extras="on"] .flow-node[data-node-action],
          .scene-overlay-hit {
            cursor: pointer;
          }
          /* Overlay art is mostly transparent but SVG <image> still hits the
             full box — keep images inert and only use a tight hit rect. */
          .scene-overlay,
          .scene-overlay image {
            pointer-events: none;
          }
          .scene-overlay-hit {
            pointer-events: auto;
            fill: transparent;
          }
          .flow-node-guide {
            stroke: rgba(214, 218, 224, 0.48);
            stroke-width: 1.15;
            stroke-linecap: round;
            opacity: 0.8;
          }
          .flow-label,
          .flow-power,
          .flow-pct,
          .flow-arrow,
          .flow-status {
            fill: #f8fafc;
            text-shadow: 0 1px 2px rgba(2, 6, 23, 0.58);
            text-anchor: middle;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
            filter: drop-shadow(0 0 3px rgba(0, 0, 0, 0.95))
                    drop-shadow(0 0 10px rgba(0, 0, 0, 0.78));
          }
          .flow-label {
            font-size: calc(10px * var(--flow-font-scale));
            font-weight: 700;
            letter-spacing: 0.06em;
            text-transform: uppercase;
            fill: rgba(198, 202, 208, 0.78);
          }
          .flow-power {
            font-size: calc(15.5px * var(--flow-font-scale));
            font-weight: 600;
          }
          .flow-pct {
            font-size: calc(14px * var(--flow-font-scale));
            font-weight: 600;
          }
          .flow-arrow {
            fill: #2ee89b;
            font-size: calc(9px * var(--flow-font-scale));
            font-weight: 800;
          }
          #flow-battery-power,
          #flow-ev-power,
          #flow-ev2-power {
            text-anchor: end;
          }
          #flow-battery-arrow,
          #flow-ev-arrow,
          #flow-ev2-arrow {
            text-anchor: middle;
          }
          #flow-battery-pct,
          #flow-ev-pct,
          #flow-ev2-pct {
            text-anchor: start;
          }
          .flow-status {
            font-size: calc(8.5px * var(--flow-font-scale));
            font-weight: 600;
            opacity: 0.9;
            display: none;
          }
          .roof-meta {
            fill: #f8fafc;
            text-shadow: 0 1px 2px rgba(2, 6, 23, 0.55);
            text-anchor: middle;
            font-family: sans-serif;
            filter: drop-shadow(0 0 3px rgba(0, 0, 0, 0.82))
                    drop-shadow(0 0 9px rgba(0, 0, 0, 0.62));
          }
          .roof-meta-label {
            font-size: calc(9px * var(--flow-font-scale));
            font-weight: 700;
            letter-spacing: 0.05em;
            text-transform: uppercase;
          }
          .roof-meta-value {
            font-size: calc(8px * var(--flow-font-scale));
            font-weight: 600;
          }
          #flow-battery-status {
            display: inline;
            font-size: calc(9px * var(--flow-font-scale));
            letter-spacing: 0.05em;
          }
          .flow-node.inactive .flow-label,
          .flow-node.inactive .flow-power,
          .flow-node.inactive .flow-pct,
          .flow-node.inactive .flow-arrow,
          .flow-node.inactive .flow-status {
            fill: rgba(148, 163, 184, 0.72) !important;
            opacity: 0.45;
            text-shadow: none;
            filter: none;
          }
          .flow-node.inactive .flow-node-guide {
            opacity: 0.48;
          }
          .flow-node.inactive #flow-battery-arrow {
            fill: #2ee89b !important;
            opacity: 0.95;
            filter: drop-shadow(0 0 5px rgba(46, 232, 155, 0.46));
          }
          .flow-node.inactive #flow-battery-pct {
            fill: #f8fafc !important;
            opacity: 0.95;
            text-shadow: 0 1px 2px rgba(2, 6, 23, 0.55);
            filter: drop-shadow(0 0 4px rgba(0, 0, 0, 0.95))
                    drop-shadow(0 0 10px rgba(0, 0, 0, 0.78))
                    drop-shadow(0 0 16px rgba(0, 0, 0, 0.52));
          }
          .wrap[data-layout-extras="on"] .flow-node.inactive .flow-label,
          .wrap[data-layout-extras="on"] .flow-node.inactive .flow-power,
          .wrap[data-layout-extras="on"] .flow-node.inactive .flow-pct,
          .wrap[data-layout-extras="on"] .flow-node.inactive .flow-arrow,
          .wrap[data-layout-extras="on"] .flow-node.inactive .flow-status {
            fill: rgba(203, 213, 225, 0.95) !important;
            opacity: var(--flow-inactive-opacity, 0.62);
            text-shadow: 0 1px 2px rgba(2, 6, 23, 0.45);
            filter: drop-shadow(0 0 2px rgba(0, 0, 0, 0.55));
          }
          .wrap[data-layout-extras="on"] .flow-node.inactive .flow-node-guide {
            opacity: calc(var(--flow-inactive-opacity, 0.62) * 0.85);
          }
          /* With the new layout options on, the battery stays readable while idle. */
          .wrap[data-layout-extras="on"] #battery-node-group.inactive .flow-label,
          .wrap[data-layout-extras="on"] #battery-node-group.inactive .flow-power,
          .wrap[data-layout-extras="on"] #battery-node-group.inactive .flow-pct,
          .wrap[data-layout-extras="on"] #battery-node-group.inactive .flow-arrow {
            fill: #f8fafc !important;
            opacity: 0.95;
            text-shadow: 0 1px 2px rgba(2, 6, 23, 0.55);
            filter: drop-shadow(0 0 4px rgba(0, 0, 0, 0.95))
                    drop-shadow(0 0 10px rgba(0, 0, 0, 0.78))
                    drop-shadow(0 0 16px rgba(0, 0, 0, 0.52));
          }
          .wrap[data-layout-extras="on"] #battery-node-group.inactive .flow-arrow {
            fill: #2ee89b !important;
            filter: drop-shadow(0 0 5px rgba(46, 232, 155, 0.46));
          }
          .wrap[data-layout-extras="on"] #battery-node-group.inactive .flow-label {
            fill: rgba(198, 202, 208, 0.78) !important;
          }
          .ev-hidden {
            display: none;
          }
          .battery-hidden {
            display: none;
          }
          .roof-hidden {
            display: none;
          }
          .heat-pump-hidden {
            display: none;
          }
          .flow-line {
            fill: none;
            stroke: rgba(190, 190, 190, 0.22);
            stroke-width: 1.95;
            opacity: 0;
            stroke-linecap: round;
            stroke-linejoin: round;
            transition: opacity 0.18s ease;
          }
          .flow-line.active {
            opacity: 0.7;
          }
          .flow-trail-group {
            display: none;
            pointer-events: none;
          }
          .flow-trail-group.active {
            display: block;
            color: #ffe066;
            --flow-speed: 2s;
            filter: blur(0.25px);
          }
          .flow-trail {
            fill: none;
            stroke: currentColor;
            stroke-width: 3;
            stroke-linecap: butt;
            stroke-linejoin: round;
            stroke-dasharray: 5 195;
            stroke-dashoffset: var(--trail-start);
            opacity: var(--trail-opacity);
          }
          .flow-trail-group.active .flow-trail {
            animation: flowStream var(--flow-speed) linear infinite;
          }
          .flow-trail-group.active.flow-reverse .flow-trail {
            animation-name: flowStreamReverse;
            opacity: var(--trail-opacity-reverse);
          }
          .flow-trail-group.active.flow-solar { color: #ffe066; }
          .flow-trail-group.active.flow-green { color: #4ade80; }
          .flow-trail-group.active.flow-broken { color: #ff5d73; }
          .flow-trail-group.active.flow-amber { color: #fb923c; }
          .flow-trail-group.active.flow-home { color: #ffe066; }
          .flow-trail-group.active.flow-grid { color: #ff5d73; }
          .flow-trail-group.active.flow-vehicle { color: #ff5d73; }
          /* Wire colours recolour only the moving trail, and only after the
             new layout options are on. The guide stays muted so the flow
             remains the bright part of the line. */
          .wrap[data-layout-extras="on"] .flow-trail-group.active.flow-solar { color: var(--wire-solar); }
          .wrap[data-layout-extras="on"] .flow-trail-group.active.flow-green { color: var(--wire-battery); }
          .wrap[data-layout-extras="on"] .flow-trail-group.active.flow-home { color: var(--wire-home); }
          .wrap[data-layout-extras="on"] .flow-trail-group.active.flow-grid,
          .wrap[data-layout-extras="on"] .flow-trail-group.active.flow-broken { color: var(--wire-grid); }
          .wrap[data-layout-extras="on"] .flow-trail-group.active.flow-vehicle { color: var(--wire-vehicle); }
          .wrap[data-layout-extras="on"] .flow-trail-group.active.flow-amber { color: var(--wire-heat); }
          .hide-labels .flow-label,
          .hide-labels .flow-power,
          .hide-labels .flow-pct,
          .hide-labels .flow-status {
            display: none;
          }
          /* Pause CSS animations when the card is scrolled out of view.
             Toggled by an IntersectionObserver on the host element. */
          :host(.flow-offscreen) .flow-trail-group.active .flow-trail {
            animation-play-state: paused;
          }
          @keyframes flowStream {
            from { stroke-dashoffset: var(--trail-start); }
            to { stroke-dashoffset: var(--trail-end); }
          }
          @keyframes flowStreamReverse {
            from { stroke-dashoffset: var(--trail-start); }
            to { stroke-dashoffset: var(--trail-reverse-end); }
          }
          @media (prefers-reduced-motion: reduce) {
            .flow-trail-group.active { display: none; }
            .flow-line.active { opacity: 0.85; }
            .flow-line.active.flow-solar { stroke: #ffe066; }
            .flow-line.active.flow-green { stroke: #4ade80; }
            .flow-line.active.flow-broken { stroke: #ff5d73; }
            .flow-line.active.flow-amber { stroke: #fb923c; }
            .flow-line.active.flow-home { stroke: #ffe066; }
            .flow-line.active.flow-grid,
            .flow-line.active.flow-vehicle { stroke: #ff5d73; }
            .wrap[data-layout-extras="on"] .flow-line.active.flow-solar { stroke: var(--wire-solar); }
            .wrap[data-layout-extras="on"] .flow-line.active.flow-green { stroke: var(--wire-battery); }
            .wrap[data-layout-extras="on"] .flow-line.active.flow-home { stroke: var(--wire-home); }
            .wrap[data-layout-extras="on"] .flow-line.active.flow-grid,
            .wrap[data-layout-extras="on"] .flow-line.active.flow-broken { stroke: var(--wire-grid); }
            .wrap[data-layout-extras="on"] .flow-line.active.flow-vehicle { stroke: var(--wire-vehicle); }
            .wrap[data-layout-extras="on"] .flow-line.active.flow-amber { stroke: var(--wire-heat); }
          }
        </style>
        <ha-card>
          <div class="wrap ${showLabelsClass}" data-scene-tone="afternoon" data-scene-style="${resolveSceneStyle(cfg)}" data-layout-extras="${extrasOn ? 'on' : 'off'}" style="--scene-aspect: ${frameW} / ${frameH};">
            ${titleHtml}
            <div class="scene">
              <svg viewBox="${vbX} ${vbY} ${vbW} ${vbH}">
                <rect class="scene-matte" x="0" y="0" width="${frameW}" height="${frameH}"></rect>
                <svg x="0" y="${innerY}" width="${frameW}" height="${innerH}" viewBox="0 ${contentY} ${designW} ${contentH}" preserveAspectRatio="xMidYMid meet">
                <defs>
                  <linearGradient id="flow-sky-fade" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="#020817" stop-opacity="0.9"></stop>
                    <stop offset="62%" stop-color="#020817" stop-opacity="0.28"></stop>
                    <stop offset="100%" stop-color="#020817" stop-opacity="0"></stop>
                  </linearGradient>
                  <linearGradient id="flow-bottom-fade" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="#020817" stop-opacity="0"></stop>
                    <stop offset="56%" stop-color="#020817" stop-opacity="0.18"></stop>
                    <stop offset="100%" stop-color="#020817" stop-opacity="0.74"></stop>
                  </linearGradient>
                  <radialGradient id="flow-vignette" cx="50%" cy="43%" r="72%">
                    <stop offset="54%" stop-color="#020817" stop-opacity="0"></stop>
                    <stop offset="100%" stop-color="#020817" stop-opacity="0.78"></stop>
                  </radialGradient>
                </defs>
                <image id="flow-scene-image" href="${initialBackground}" x="0" y="0" width="${designW}" height="${designH}" preserveAspectRatio="xMidYMid slice"></image>
                <g class="flow-background-dim" opacity="${backgroundDim}">
                  <rect class="flow-scene-dim" x="0" y="0" width="${designW}" height="${designH}"></rect>
                  <rect class="flow-sky-dim" x="0" y="0" width="${designW}" height="${designH * 0.565}"></rect>
                  <rect class="flow-bottom-dim" x="0" y="${designH * 0.5}" width="${designW}" height="${designH * 0.5}"></rect>
                  <rect class="flow-vignette" x="0" y="0" width="${designW}" height="${designH}"></rect>
                </g>

                ${flowPathMarkup('line-solar-load', pathD('line-solar-load', 'line_solar_load'))}
                ${flowPathMarkup('line-grid-load', pathD('line-grid-load', 'line_grid_load'))}
                ${flowPathMarkup('line-battery-load', pathD('line-battery-load', 'line_battery_load'))}
                ${flowPathMarkup('line-junction-home-load', pathD('line-junction-home-load', 'line_junction_home_load'))}
                ${flowPathMarkup('line-wallbox-ev', pathD('line-wallbox-ev', 'line_wallbox_ev'))}
                ${(resolveSceneStyle(cfg) === 'classic' || cfg.entities.ev2_power || cfg.entities.ev2_battery || cfg.entities.ev2_charge_switch || cfg.entities.ev2_presence || cfg.ev2_label)
                  ? flowPathMarkup('line-wallbox-ev2', pathD('line-wallbox-ev2', 'line_wallbox_ev2'))
                  : ''}
                ${(resolveSceneStyle(cfg) === 'classic' || cfg.entities.heat_pump_power)
                  ? flowPathMarkup('line-heat-pump', pathD('line-heat-pump', 'line_heat_pump'))
                  : ''}
                ${resolveSceneStyle(cfg) === 'classic' ? `
                ${flowPathMarkup('line-solar-grid', pathD('line-solar-grid', 'line_solar_grid'))}
                ${flowPathMarkup('line-solar-battery', pathD('line-solar-battery', 'line_solar_battery'))}
                ${flowPathMarkup('line-grid-battery', pathD('line-grid-battery', 'line_grid_battery'))}
                ` : ''}

                <g class="flow-node heat-pump-hidden" id="heat-pump-node-group" data-node-action="heat-pump" transform="translate(${heatPumpAt.x}, ${heatPumpAt.y})">
                  <image id="heat-pump-icon" href="${joinAsset(heatPumpIconBase(cfg.background_asset_base), 'heat_pump_icon_day.png')}" x="-35" y="-54" width="70" height="54" preserveAspectRatio="xMidYMax meet"></image>
                  <circle class="flow-node-bg" id="node-heat-pump-bg" cx="0" cy="0" r="5"></circle>
                  <line class="flow-node-guide" id="flow-heat-pump-guide" x1="38" y1="-27" x2="48" y2="-27"></line>
                  <text class="flow-label" id="flow-heat-pump-label" x="80" y="-38">${this._t('card.node.heat_pump', 'Heat Pump')}</text>
                  <text class="flow-power" id="flow-heat-pump-power" x="80" y="-20">0.0 kW</text>
                  <text class="flow-status" id="flow-heat-pump-status" x="0" y="-62"></text>
                </g>

                <g class="flow-node" id="solar-node-group" data-node-action="solar" transform="translate(${solarAt.x}, ${solarAt.y})">
                  <circle class="flow-node-bg" id="node-solar-bg" cx="0" cy="0" r="5"></circle>
                  <line class="flow-node-guide" id="flow-solar-guide" x1="0" y1="-92" x2="0" y2="-12"></line>
                  <text class="flow-label" id="flow-solar-label" x="0" y="-96">${this._t('card.node.solar', 'Solare')}</text>
                  <text class="flow-power" id="flow-solar-power" x="0" y="-78">0.0 kW</text>
                  <text class="flow-status" id="flow-solar-status" x="0" y="-62">${this._t('card.status.inactive', 'INATTIVO')}</text>
                </g>

                <g id="roof-array-a-group">
                  <text class="roof-meta roof-meta-label" id="flow-roof-a-label" x="238" y="124">ARRAY A</text>
                  <text class="roof-meta roof-meta-value" id="flow-roof-a-power" x="238" y="136">0.0 kW</text>
                  <text class="roof-meta roof-meta-value" id="flow-roof-a-voltage" x="238" y="147">0 V</text>
                  <text class="roof-meta roof-meta-value" id="flow-roof-a-current" x="238" y="158">0 A</text>
                </g>

                <g id="roof-array-b-group">
                  <text class="roof-meta roof-meta-label" id="flow-roof-b-label" x="334" y="214">ARRAY B</text>
                  <text class="roof-meta roof-meta-value" id="flow-roof-b-power" x="334" y="226">0.0 kW</text>
                  <text class="roof-meta roof-meta-value" id="flow-roof-b-voltage" x="334" y="237">0 V</text>
                  <text class="roof-meta roof-meta-value" id="flow-roof-b-current" x="334" y="248">0 A</text>
                </g>

                <g class="flow-node" id="grid-node-group" data-node-action="grid" transform="translate(${gridAt.x}, ${gridAt.y})">
                  <circle class="flow-node-bg" id="node-grid-bg" cx="0" cy="0" r="5"></circle>
                  <line class="flow-node-guide" id="flow-grid-guide" x1="0" y1="12" x2="0" y2="42"></line>
                  <text class="flow-label" id="flow-grid-label" x="6" y="67">${this._t('card.node.grid', 'Rete')}</text>
                  <text class="flow-power" id="flow-grid-power" x="6" y="85">0.0 kW</text>
                  <text class="flow-status" id="flow-grid-status" x="6" y="100">${this._t('card.status.connected', 'CONNESSA')}</text>
                </g>

                <g class="flow-node" id="load-node-group" data-node-action="load" transform="translate(${loadAt.x}, ${loadAt.y})">
                  <circle class="flow-node-bg" id="node-load-bg" cx="0" cy="0" r="5"></circle>
                  <line class="flow-node-guide" id="flow-load-guide" x1="0" y1="-84" x2="0" y2="-12"></line>
                  <text class="flow-label" id="flow-load-label" x="0" y="-96">${this._t('card.node.home', 'Casa')}</text>
                  <text class="flow-power" id="flow-load-power" x="0" y="-78">0.0 kW</text>
                  <text class="flow-status" id="flow-load-status" x="0" y="-62">${this._t('card.status.consuming', 'IN CONSUMO')}</text>
                </g>

                <g class="flow-node" id="battery-node-group" data-node-action="battery" transform="translate(${batteryAt.x}, ${batteryAt.y})">
                  <circle class="flow-node-bg" id="node-battery-bg" cx="0" cy="0" r="5"></circle>
                  <line class="flow-node-guide" id="flow-battery-guide" x1="0" y1="12" x2="0" y2="42"></line>
                  <text class="flow-label" id="flow-battery-label" x="0" y="67">${escapeHtml(this._config.battery_label || this._t('card.node.battery', 'Batteria'))}</text>
                  <text class="flow-power" id="flow-battery-power" x="-8" y="97" text-anchor="end">0.0 kW</text>
                  <text class="flow-arrow" id="flow-battery-arrow" x="0" y="97" text-anchor="middle"></text>
                  <text class="flow-pct" id="flow-battery-pct" x="8" y="97" text-anchor="start">--%</text>
                  <text class="flow-status" id="flow-battery-status" x="0" y="118">${this._t('card.status.waiting', 'IN ATTESA')}</text>
                </g>

                <g class="flow-node" id="ev-node-group" data-node-action="ev" transform="translate(${evAt.x}, ${evAt.y})">
                  <circle class="flow-node-bg" id="node-ev-bg" cx="0" cy="0" r="5"></circle>
                  <line class="flow-node-guide" id="flow-ev-guide" x1="0" y1="12" x2="0" y2="42"></line>
                  <text class="flow-label" id="flow-ev-label" x="0" y="61">${this._t('card.node.ev', 'EV')}</text>
                  <text class="flow-power" id="flow-ev-power" x="0" y="79" text-anchor="end">0.0 kW</text>
                  <text class="flow-arrow" id="flow-ev-arrow" x="8" y="79" text-anchor="middle"></text>
                  <text class="flow-pct" id="flow-ev-pct" x="16" y="79" text-anchor="start">--%</text>
                  <text class="flow-status" id="flow-ev-status" x="0" y="110">${this._t('card.status.off', 'OFF')}</text>
                </g>

                <g class="flow-node ev-hidden" id="ev2-node-group" data-node-action="ev2" transform="translate(${ev2At.x}, ${ev2At.y})">
                  <circle class="flow-node-bg" id="node-ev2-bg" cx="0" cy="0" r="5"></circle>
                  <line class="flow-node-guide" id="flow-ev2-guide" x1="0" y1="-18" x2="0" y2="12"></line>
                  <text class="flow-label" id="flow-ev2-label" x="0" y="-26">EV 2</text>
                  <text class="flow-power" id="flow-ev2-power" x="0" y="-8" text-anchor="end">0.0 kW</text>
                  <text class="flow-arrow" id="flow-ev2-arrow" x="8" y="-8" text-anchor="middle"></text>
                  <text class="flow-pct" id="flow-ev2-pct" x="16" y="-8" text-anchor="start">--%</text>
                  <text class="flow-status" id="flow-ev2-status" x="0" y="24">${this._t('card.status.off', 'OFF')}</text>
                </g>

                ${this._overlayMarkup(cfg)}
                </svg>
              </svg>
            </div>
          </div>
        </ha-card>
      `;
      this._initialized = true;
      this._bindInteractiveActions();
      this._updateOverlays();
    }

    _setSvgImageHref(img, url) {
      if (!img) return;
      const next = String(url || '');
      if (!next) {
        img.removeAttribute('href');
        img.removeAttributeNS('http://www.w3.org/1999/xlink', 'href');
        return;
      }
      if (img.getAttribute('href') !== next) img.setAttribute('href', next);
      // Safari / older WebKit still resolve SVG <image> via xlink:href.
      try {
        if (img.getAttributeNS('http://www.w3.org/1999/xlink', 'href') !== next) {
          img.setAttributeNS('http://www.w3.org/1999/xlink', 'href', next);
        }
      } catch (_) { /* ignore */ }
    }

    _overlayHitBox(raw, x, y, w, h) {
      // Explicit hit box wins; otherwise map the tank content region inside the
      // 1344×756 frame overlays (approx opaque bbox) into the placed image box.
      if (raw?.hit_x != null || raw?.hit_y != null || raw?.hit_width != null || raw?.hit_height != null) {
        return {
          x: safeNum(raw.hit_x, x),
          y: safeNum(raw.hit_y, y),
          width: Math.max(8, safeNum(raw.hit_width, 40)),
          height: Math.max(8, safeNum(raw.hit_height, 40))
        };
      }
      const fx = clamp(safeNum(raw?.hit_norm_x, 1000 / 1344), 0, 1);
      const fy = clamp(safeNum(raw?.hit_norm_y, 388 / 756), 0, 1);
      const fw = clamp(safeNum(raw?.hit_norm_width, 97 / 1344), 0.01, 1);
      const fh = clamp(safeNum(raw?.hit_norm_height, 106 / 756), 0.01, 1);
      const padX = w * 0.01;
      const padY = h * 0.01;
      return {
        x: x + (w * fx) - padX,
        y: y + (h * fy) - padY,
        width: (w * fw) + (padX * 2),
        height: (h * fh) + (padY * 2)
      };
    }

    _overlayMarkup(cfg) {
      if (!layoutExtrasEnabled(cfg)) return '';
      const overlays = Array.isArray(cfg?.scene_overlays) ? cfg.scene_overlays : [];
      if (!overlays.length) return '';
      return overlays.map((raw) => {
        const id = String(raw?.id || 'overlay').replace(/[^a-zA-Z0-9_-]/g, '_') || 'overlay';
        const x = safeNum(raw?.x, 0);
        const y = safeNum(raw?.y, 0);
        // Default box matches the scene viewBox. Callers can override x/y/w/h
        // when overlay art uses a different framing than the live background.
        const w = safeNum(raw?.width, 600);
        const h = safeNum(raw?.height, 460);
        const fit = safePreserveAspectRatio(raw?.preserve_aspect_ratio);
        const clickable = !!(raw?.tap_action || raw?.double_tap_action || raw?.entity);
        const level = this._overlayLevelPercent(raw);
        const initialHref = this._pickOverlayFrame(raw, level);
        const hrefAttr = initialHref ? ` href="${escapeHtml(initialHref)}"` : '';
        const hit = clickable ? this._overlayHitBox(raw, x, y, w, h) : null;
        const hitMarkup = hit
          ? `<rect class="scene-overlay-hit" data-overlay-action="${id}" x="${hit.x}" y="${hit.y}" width="${hit.width}" height="${hit.height}"></rect>`
          : '';
        return `
                <g class="scene-overlay" id="scene-overlay-${id}" data-overlay-id="${id}">
                  <image id="scene-overlay-image-${id}"${hrefAttr} x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="${escapeHtml(fit)}"></image>
                  ${hitMarkup}
                </g>`;
      }).join('');
    }

    _bindInteractiveActions() {
      const root = this.shadowRoot;
      if (!root || !layoutExtrasEnabled(this._config)) return;
      root.querySelectorAll('[data-node-action]').forEach((el) => {
        el.addEventListener('click', (ev) => this._onNodeActionClick(ev, 'tap'));
        el.addEventListener('dblclick', (ev) => this._onNodeActionClick(ev, 'double_tap'));
      });
      root.querySelectorAll('[data-overlay-action]').forEach((el) => {
        el.addEventListener('click', (ev) => this._onOverlayActionClick(ev, 'tap'));
        el.addEventListener('dblclick', (ev) => this._onOverlayActionClick(ev, 'double_tap'));
      });
    }

    _onNodeActionClick(ev, kind) {
      const group = ev.currentTarget;
      const nodeKey = group?.getAttribute?.('data-node-action');
      if (!nodeKey) return;
      ev.stopPropagation();
      if (kind === 'double_tap') {
        clearTimeout(this._nodeClickTimers[nodeKey]);
        delete this._nodeClickTimers[nodeKey];
        this._runNodeAction(nodeKey, 'double_tap');
        return;
      }
      clearTimeout(this._nodeClickTimers[nodeKey]);
      this._nodeClickTimers[nodeKey] = setTimeout(() => {
        delete this._nodeClickTimers[nodeKey];
        this._runNodeAction(nodeKey, 'tap');
      }, 280);
    }

    _onOverlayActionClick(ev, kind) {
      const group = ev.currentTarget;
      const overlayId = group?.getAttribute?.('data-overlay-action');
      if (!overlayId) return;
      ev.preventDefault();
      ev.stopPropagation();
      if (kind === 'double_tap') {
        clearTimeout(this._overlayClickTimers[overlayId]);
        delete this._overlayClickTimers[overlayId];
        this._runOverlayAction(overlayId, 'double_tap');
        return;
      }
      clearTimeout(this._overlayClickTimers[overlayId]);
      this._overlayClickTimers[overlayId] = setTimeout(() => {
        delete this._overlayClickTimers[overlayId];
        this._runOverlayAction(overlayId, 'tap');
      }, 280);
    }

    _defaultEntityForNode(nodeKey) {
      const e = this._config?.entities || {};
      switch (nodeKey) {
        case 'solar': return e.solar_power || '';
        case 'grid': return e.grid_power || e.grid_import_power || '';
        case 'load': return e.load_power || '';
        case 'battery': return e.battery_level || e.battery_power || '';
        case 'ev': return e.ev_battery || e.ev_power || '';
        case 'ev2': return e.ev2_battery || e.ev2_power || '';
        case 'heat-pump': return e.heat_pump_power || '';
        default: return '';
      }
    }

    _defaultActionForNode(nodeKey, kind) {
      const entity = this._defaultEntityForNode(nodeKey);
      if (!entity) return { action: 'none' };
      if (kind === 'double_tap') {
        return {
          action: 'navigate',
          navigation_path: `/history?entity_id=${encodeURIComponent(entity)}`
        };
      }
      return { action: 'more-info', entity };
    }

    _resolveNodeAction(nodeKey, kind) {
      if (!layoutExtrasEnabled(this._config)) return { action: 'none' };
      const configured = this._config?.node_actions?.[nodeKey];
      const key = kind === 'double_tap' ? 'double_tap_action' : 'tap_action';
      if (configured && configured[key]) return configured[key];
      // Allow shorthand: node_actions.solar = { action: 'more-info', entity: '...' }
      if (configured && configured.action && kind === 'tap' && !configured.tap_action) {
        return configured;
      }
      // Clicks stay off until a node action is set. Turning the layout
      // options on does not start opening more-info by itself.
      if (!configured) return { action: 'none' };
      return this._defaultActionForNode(nodeKey, kind);
    }

    _runNodeAction(nodeKey, kind) {
      this._performAction(this._resolveNodeAction(nodeKey, kind), this._defaultEntityForNode(nodeKey));
    }

    _findOverlayConfig(overlayId) {
      const overlays = Array.isArray(this._config?.scene_overlays) ? this._config.scene_overlays : [];
      return overlays.find((o) => String(o?.id || '').replace(/[^a-zA-Z0-9_-]/g, '_') === overlayId) || null;
    }

    _runOverlayAction(overlayId, kind) {
      const overlay = this._findOverlayConfig(overlayId);
      if (!overlay) return;
      const key = kind === 'double_tap' ? 'double_tap_action' : 'tap_action';
      let action = overlay[key];
      if (!action && kind === 'tap' && overlay.entity) {
        action = { action: 'more-info', entity: overlay.entity };
      } else if (!action && kind === 'double_tap' && overlay.entity) {
        action = {
          action: 'navigate',
          navigation_path: `/history?entity_id=${encodeURIComponent(overlay.entity)}`
        };
      }
      if (!action) return;
      this._performAction(action, overlay.entity || '');
    }

    _performAction(actionCfg, fallbackEntity) {
      const action = String(actionCfg?.action || 'none').toLowerCase();
      if (!action || action === 'none') return;
      const entity = String(actionCfg?.entity || fallbackEntity || '').trim();
      if (action === 'more-info') {
        if (!entity) return;
        const event = new Event('hass-more-info', { bubbles: true, composed: true });
        event.detail = { entityId: entity };
        this.dispatchEvent(event);
        return;
      }
      if (action === 'navigate') {
        const path = String(actionCfg?.navigation_path || '').trim();
        if (!path) return;
        history.pushState(null, '', path);
        const event = new Event('location-changed', { bubbles: true, composed: true });
        event.detail = { replace: false };
        window.dispatchEvent(event);
        return;
      }
      if (action === 'fire-dom-event') {
        const event = new Event('ll-custom', { bubbles: true, composed: true });
        event.detail = { ...actionCfg };
        this.dispatchEvent(event);
        return;
      }
      if (action === 'url') {
        const url = String(actionCfg?.url_path || actionCfg?.url || '').trim();
        if (!url) return;
        let parsed;
        try {
          parsed = new URL(url, window.location.origin);
        } catch (err) {
          return;
        }
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return;
        window.open(parsed.href, String(actionCfg?.target || '_blank'));
      }
    }

    _overlayLevelPercent(overlay) {
      const entityId = String(overlay?.entity || '').trim();
      if (!entityId) return Number.NaN;
      const st = this._entityState(entityId);
      if (!st) return Number.NaN;
      let value = safeNum(st.state, Number.NaN);
      if (!Number.isFinite(value)) return Number.NaN;
      const unit = String(st.attributes?.unit_of_measurement || '').trim().toLowerCase();
      // A 0–1 reading is a fraction only for a ratio (or unitless) sensor.
      // Metres, litres and other units in that range stay as they are.
      const ratio = !unit || unit === '1' || unit.includes('ratio');
      if (ratio && !unit.includes('%') && value >= 0 && value <= 1.0001) value *= 100;
      return clamp(value, 0, 100);
    }

    _pickOverlayFrame(overlay, levelPct) {
      const frames = Array.isArray(overlay?.frames) ? overlay.frames.slice() : [];
      if (!frames.length) return String(overlay?.image || '');
      frames.sort((a, b) => safeNum(a?.max, 0) - safeNum(b?.max, 0));
      if (!Number.isFinite(levelPct)) return String(frames[0]?.image || '');
      let chosen = frames[0];
      for (const frame of frames) {
        chosen = frame;
        if (levelPct <= safeNum(frame?.max, 100)) break;
      }
      return String(chosen?.image || '');
    }

    _updateOverlays() {
      if (!layoutExtrasEnabled(this._config)) return;
      const overlays = Array.isArray(this._config?.scene_overlays) ? this._config.scene_overlays : [];
      if (!overlays.length) return;
      if (!this._overlayFrameCache) this._overlayFrameCache = {};
      overlays.forEach((overlay) => {
        const id = String(overlay?.id || 'overlay').replace(/[^a-zA-Z0-9_-]/g, '_') || 'overlay';
        const img = this._query(`#scene-overlay-image-${id}`);
        if (!img) return;
        const mode = String(overlay?.mode || 'frames').toLowerCase();
        const level = this._overlayLevelPercent(overlay);
        let href = '';
        if (mode === 'clip' && overlay?.image) {
          href = String(overlay.image);
          const fullH = safeNum(overlay.height, 337.5);
          const y0 = safeNum(overlay.y, 0);
          if (Number.isFinite(level)) {
            const visible = fullH * (level / 100);
            const clipY = y0 + (fullH - visible);
            img.setAttribute('y', String(clipY));
            img.setAttribute('height', String(Math.max(0.1, visible)));
            // Keep source top aligned inside the visible window via preserveAspectRatio.
          }
        } else {
          href = this._pickOverlayFrame(overlay, level);
        }
        if (this._overlayFrameCache[id] !== href) {
          this._overlayFrameCache[id] = href;
          this._setSvgImageHref(img, href);
        }
        const group = this._query(`#scene-overlay-${id}`);
        if (group) {
          group.style.opacity = href ? '1' : '0';
          group.style.display = href ? '' : 'none';
        }
      });
    }

    _renderDynamic() {
      const cfg = this._config;

      let solarPower = toWatt(this._entityState(cfg.entities.solar_power));
      const gridRaw = toWatt(this._entityState(cfg.entities.grid_power));
      let gridPower = cfg.grid_invert ? -gridRaw : gridRaw;
      // Separate import/export entities override the combined grid_power sensor.
      // import entity is always positive (watts coming from grid),
      // export entity is always positive (watts going to grid).
      if (cfg.entities.grid_import_power || cfg.entities.grid_export_power) {
        const importPower = Math.max(0, toWatt(this._entityState(cfg.entities.grid_import_power)));
        const exportPower = Math.max(0, toWatt(this._entityState(cfg.entities.grid_export_power)));
        gridPower = importPower - exportPower;
        if (cfg.grid_invert && !this._warnedGridInvertIgnored) {
          this._warnedGridInvertIgnored = true;
          console.warn('[tesla-style-energy-flow] grid_invert is ignored because grid_import_power / grid_export_power are configured. Remove grid_invert from your YAML.');
        }
      }
      const roofAPower = this._smooth('roof_a', toWatt(this._entityState(cfg.entities.roof_a_power)));
      const roofAVoltage = safeNum(this._entityState(cfg.entities.roof_a_voltage)?.state, 0);
      const roofACurrent = safeNum(this._entityState(cfg.entities.roof_a_current)?.state, 0);
      const roofBPower = this._smooth('roof_b', toWatt(this._entityState(cfg.entities.roof_b_power)));
      const roofBVoltage = safeNum(this._entityState(cfg.entities.roof_b_voltage)?.state, 0);
      const roofBCurrent = safeNum(this._entityState(cfg.entities.roof_b_current)?.state, 0);
      let batteryPower = toWatt(this._entityState(cfg.entities.battery_power));
      if (cfg.battery_invert) batteryPower *= -1;
      // Separate charge/discharge entities override the combined battery_power sensor.
      // charge entity is always positive (watts going into battery),
      // discharge entity is always positive (watts coming out of battery).
      if (cfg.entities.battery_charge_power || cfg.entities.battery_discharge_power) {
        const chargePower = Math.max(0, toWatt(this._entityState(cfg.entities.battery_charge_power)));
        const dischargePower = Math.max(0, toWatt(this._entityState(cfg.entities.battery_discharge_power)));
        batteryPower = chargePower - dischargePower;
        if (cfg.battery_invert && !this._warnedBatteryInvertIgnored) {
          this._warnedBatteryInvertIgnored = true;
          console.warn('[tesla-style-energy-flow] battery_invert is ignored because battery_charge_power / battery_discharge_power are configured. Remove battery_invert from your YAML.');
        }
      }
      let loadPower = toWatt(this._entityState(cfg.entities.load_power));
      let heatPumpPower = toWatt(this._entityState(cfg.entities.heat_pump_power));
      const heatPumpConfigured = !!cfg.entities.heat_pump_power;
      const batteryLevel = toPct(this._entityState(cfg.entities.battery_level), 0);
      const batteryConfigured = !!(
        cfg.entities.battery_power ||
        cfg.entities.battery_charge_power ||
        cfg.entities.battery_discharge_power ||
        cfg.entities.battery_level
      );
      const evData = this._collectEvData();

      // Whole-home meters (SMA SHM 2.0, SolarEdge total_consumption, …) usually
      // already include the wallbox draw in load_power. When the user also
      // configures ev_power / ev2_power, the card would double-count and starve
      // the battery in the allocation. Subtract the per-vehicle power (RAW
      // values here, so the corrected load is mathematically accurate) before
      // any smoothing is applied. Lookup by key (not by visibleVehicles order
      // which may reorder based on activity).
      if (cfg.ev_in_load || cfg.ev2_in_load) {
        const ev1Vehicle = evData.vehicles.find((v) => v.key === 'ev1');
        const ev2Vehicle = evData.vehicles.find((v) => v.key === 'ev2');
        if (cfg.ev_in_load) {
          loadPower = Math.max(0, loadPower - Math.max(0, ev1Vehicle?.power || 0));
        }
        if (cfg.ev2_in_load) {
          loadPower = Math.max(0, loadPower - Math.max(0, ev2Vehicle?.power || 0));
        }
      }
      // Same idea, for a heat pump already counted inside a whole-home meter.
      if (cfg.heat_pump_in_load) {
        loadPower = Math.max(0, loadPower - Math.max(0, heatPumpPower));
      }

      // EWMA smoothing applied AFTER all sign / unit / ev_in_load corrections.
      // EV power is also smoothed (per-vehicle) because EV regulation jitter
      // is the dominant source of allocation flicker — without this the
      // allocated solarToEv / solarToBattery / gridToLoad shift every render.
      // Trade-off: EV charge start/stop becomes visible over ~1.5 × tau.
      // Heat pump power IS smoothed (unlike EV): a modulating compressor is
      // closer to solar/grid's "noisy but continuous" character than EV's
      // "off, then a step" character, and it now shares a draw pool with EV
      // (see flexDraw below), so unsmoothed jitter here would also flicker
      // the EV line.
      solarPower = this._smooth('solar', solarPower);
      gridPower = this._smooth('grid', gridPower);
      batteryPower = this._smooth('battery', batteryPower);
      loadPower = this._smooth('load', loadPower);
      heatPumpPower = this._smooth('heat_pump', Math.max(0, heatPumpPower));
      evData.vehicles.forEach((v) => {
        v.power = this._smooth('ev_' + v.key, Math.max(0, v.power || 0));
      });
      evData.totalPower = evData.vehicles.reduce((sum, v) => sum + (v.power || 0), 0);
      const evPower = evData.totalPower;

      const solarMin = this._flowThreshold('solar_min_w', FLOW_MIN_W);
      const gridMin = this._flowThreshold('grid_min_w', FLOW_MIN_W);
      const batteryMin = this._flowThreshold('battery_min_w', FLOW_MIN_W);
      const heatPumpMin = this._flowThreshold('heat_pump_min_w', FLOW_MIN_W);
      const homeMin = Math.min(solarMin, gridMin, batteryMin);

      const evCharging = this._isEvCharging(evData);
      const sceneVehicles = evData.presenceVehicles.length ? evData.presenceVehicles : evData.chargingVehicles;
      const visibleVehicles = evData.activeVehicles.length ? evData.activeVehicles : evData.vehicles;
      const primaryVisibleVehicle = visibleVehicles[0] || null;
      const secondaryVisibleVehicle = visibleVehicles[1] || null;
      const evSceneActive = evData.hasPresenceEntities
        ? (evCharging || evData.presenceVehicles.length > 0)
        : evCharging;
      const useDualScene = evData.hasPresenceEntities
        ? (sceneVehicles.length > 1)
        : evData.hasConfiguredSecondaryEv;
      const ev2OnlyScene = evData.activeVehicles.length === 1 && evData.activeVehicles[0].key === 'ev2';
      // ev2_keep_position: a lone EV 2 stays in its own slot on the dual-scene
      // geometry instead of taking over the EV 1 spot of the single scene.
      const ev2KeepPosition = !!cfg.ev2_keep_position && ev2OnlyScene && evSceneActive;
      const evHideIdle = !!cfg.ev_hide_when_idle;
      const evShowAway = !!cfg.ev_show_when_away;
      const evNodeGroup = this._query('#ev-node-group');
      const ev2NodeGroup = this._query('#ev2-node-group');
      const batteryNodeGroup = this._query('#battery-node-group');
      const heatPumpNodeGroup = this._query('#heat-pump-node-group');
      const roofAGroup = this._query('#roof-array-a-group');
      const roofBGroup = this._query('#roof-array-b-group');
      const emptyEv = { power: 0, batteryText: '--%', labelText: this._t('card.node.ev', 'EV'), switchOn: false, configured: false, present: false };
      const emptyEv2 = { power: 0, batteryText: '--%', labelText: 'EV 2', switchOn: false, configured: false, present: false };
      const ev1ByKey = evData.vehicles.find((vehicle) => vehicle.key === 'ev1');
      const ev2ByKey = evData.vehicles.find((vehicle) => vehicle.key === 'ev2');
      const ev1 = evShowAway
        ? (ev1ByKey || emptyEv)
        : ((ev2KeepPosition ? null : primaryVisibleVehicle) || emptyEv);
      const ev2 = evShowAway
        ? (ev2ByKey || emptyEv2)
        : ((ev2KeepPosition ? primaryVisibleVehicle : secondaryVisibleVehicle) || emptyEv2);
      const evNodeHidden = (vehicle) => {
        if (!vehicle.configured) return true;
        if (evShowAway) return false;
        return evHideIdle && !(vehicle.power > 0 || vehicle.switchOn || vehicle.present);
      };
      if (evNodeGroup) {
        evNodeGroup.classList.toggle('ev-hidden', evNodeHidden(ev1));
      }
      if (ev2NodeGroup) {
        ev2NodeGroup.classList.toggle('ev-hidden', evNodeHidden(ev2));
      }
      if (batteryNodeGroup) {
        // Hide the whole battery stack only when offline / unconfigured —
        // idle or 100% full must still show name + kW.
        batteryNodeGroup.classList.toggle('battery-hidden', !batteryConfigured || !this._isBatteryOnline());
      }
      if (heatPumpNodeGroup) {
        heatPumpNodeGroup.classList.toggle('heat-pump-hidden', !heatPumpConfigured);
      }
      if (roofAGroup) {
        roofAGroup.classList.toggle('roof-hidden', !(roofAPower > 0 || roofAVoltage > 0 || roofACurrent > 0));
      }
      if (roofBGroup) {
        roofBGroup.classList.toggle('roof-hidden', !(roofBPower > 0 || roofBVoltage > 0 || roofBCurrent > 0));
      }
      const weatherState = this._entityState(cfg.entities.weather)?.state || '';
      const period = this._scenePeriod(weatherState);
      const weatherGroup = this._weatherGroup(weatherState);
      this._setSceneTone(this._sceneTimeSlot(period), weatherGroup);
      const sceneHref = this._resolveBackground(evSceneActive, useDualScene || ev2KeepPosition, ev2OnlyScene);
      // Paths and text follow the dual scene when EV 2 keeps its position, so a
      // custom ev2_only image drawn from the dual scene lines up.
      const layoutHref = ev2KeepPosition ? this._resolveBackground(evSceneActive, true, false) : sceneHref;
      this._setBackground(sceneHref);
      this._applyBackgroundFit();
      this._applySceneNodeOrigins(layoutHref);
      this._applySceneFlowPaths(layoutHref);
      this._applySceneFlowComponents(layoutHref);
      // Heat pump sprite. Rain covers storm/snow too since there's no separate
      // art for those. heat_pump_icon_night.png exists but is unused here —
      // it's too dark to read against the night background (near-black on
      // near-black); the rain variant's mid-dark tone stays visible at night
      // too, so it's reused for both.
      const heatPumpIconFile = period === 'night'
        ? 'heat_pump_icon_rain.png'
        : (weatherGroup === 'rain' || weatherGroup === 'storm' || weatherGroup === 'snow')
          ? 'heat_pump_icon_rain.png'
          : 'heat_pump_icon_day.png';
      this._setHeatPumpIcon(joinAsset(heatPumpIconBase(cfg.background_asset_base), heatPumpIconFile));
      const heatPumpIconEl = this.shadowRoot.querySelector('#heat-pump-icon');
      if (heatPumpIconEl) heatPumpIconEl.style.display = heatPumpIconVisible(cfg) ? '' : 'none';
      // Node placement comes from _applySceneNodeOrigins (scene_node_map + defaults).

      this._setText('#flow-solar-power', this._formatKW(solarPower));
      this._setText('#flow-grid-power', this._formatKW(gridPower));
      this._setText('#flow-roof-a-label', String(cfg.roof_a_label || 'ARRAY A'));
      this._setText('#flow-roof-a-power', this._formatKW(roofAPower));
      this._setText('#flow-roof-a-voltage', `${Math.round(roofAVoltage)} V`);
      this._setText('#flow-roof-a-current', `${roofACurrent.toFixed(1)} A`);
      this._setText('#flow-roof-b-label', String(cfg.roof_b_label || 'ARRAY B'));
      this._setText('#flow-roof-b-power', this._formatKW(roofBPower));
      this._setText('#flow-roof-b-voltage', `${Math.round(roofBVoltage)} V`);
      this._setText('#flow-roof-b-current', `${roofBCurrent.toFixed(1)} A`);
      this._setText('#flow-load-power', this._formatKW(loadPower));
      this._setText('#flow-battery-label', cfg.battery_label || this._t('card.node.battery', 'Battery'));
      this._setText('#flow-heat-pump-label', cfg.heat_pump_label || this._t('card.node.heat_pump', 'Heat Pump'));
      this._setText('#flow-heat-pump-power', heatPumpConfigured ? this._formatKW(heatPumpPower) : '');
      if (heatPumpConfigured && !this._hasUserHeatPumpLayout()) {
        const hpSceneKey = sceneProfileKey(layoutHref);
        this._fitHeatPumpTextToViewBox(hpSceneKey, resolveNodeOrigin(cfg, 'heat-pump', hpSceneKey));
      }
      this._setText('#flow-battery-power', batteryConfigured ? this._formatKW(batteryPower) : '');
      const batteryArrow = !batteryConfigured ? '' : (batteryPower > batteryMin ? '▲' : (batteryPower < -batteryMin ? '▼' : ''));
      this._setText('#flow-battery-arrow', batteryArrow);
      this._setText('#flow-battery-pct', batteryConfigured ? `${Math.round(batteryLevel)}%` : '');
      this._setText('#flow-ev-label', ev1.labelText || this._t('card.node.ev', 'EV'));
      this._setText('#flow-ev-power', this._formatKW(ev1.power || 0));
      const ev1Arrow = ((ev1.power || 0) > 0 || ev1.switchOn) ? '▲' : '';
      this._setText('#flow-ev-arrow', ev1Arrow);
      this._setText('#flow-ev-pct', ev1.batteryText || '--%');
      this._setText('#flow-ev2-label', ev2.labelText || 'EV 2');
      this._setText('#flow-ev2-power', this._formatKW(ev2.power || 0));
      const ev2Arrow = ((ev2.power || 0) > 0 || ev2.switchOn) ? '▲' : '';
      this._setText('#flow-ev2-arrow', ev2Arrow);
      this._setText('#flow-ev2-pct', ev2.batteryText || '--%');

      const batteryStatusEl = this._query('#flow-battery-status');
      if (batteryStatusEl) {
        // Charge/discharge direction is shown via the separate green arrow.
        // the textual status word is intentionally suppressed (Tesla-style).
        this._setText('#flow-battery-status', '');
        batteryStatusEl.style.display = 'none';
      }

      this._toggleNode('#node-solar-bg', solarPower > solarMin);
      this._toggleNode('#node-grid-bg', Math.abs(gridPower) > gridMin);
      this._toggleNode('#node-load-bg', loadPower > homeMin);
      this._toggleNode('#node-battery-bg', batteryConfigured && Math.abs(batteryPower) > batteryMin);
      this._toggleNode('#node-heat-pump-bg', heatPumpConfigured && heatPumpPower > heatPumpMin);
      this._toggleNode('#node-ev-bg', (ev1.power || 0) > 0 || ev1.switchOn || ev1.present);
      this._toggleNode('#node-ev2-bg', (ev2.power || 0) > 0 || ev2.switchOn || ev2.present);

      if (!this._flowLinesCache) {
        this._flowLinesCache = Array.from(this.shadowRoot.querySelectorAll('.flow-line, .flow-trail-group'));
      }
      this._flowLinesCache.forEach((line) => {
        line.classList.remove('active', 'flow-solar', 'flow-green', 'flow-home', 'flow-grid', 'flow-broken', 'flow-vehicle', 'flow-amber', 'flow-reverse');
      });

      const solarPos = Math.max(0, solarPower);
      const loadPos = Math.max(0, loadPower);
      const gridImport = Math.max(0, gridPower);
      const gridExport = Math.max(0, -gridPower);
      const batteryCharge = Math.max(0, batteryPower);
      const batteryDischarge = Math.max(0, -batteryPower);
      this._warnIfBatterySignLooksInverted(cfg, batteryPower, solarPower, gridPower, loadPower);
      const evDraw = evSceneActive ? Math.max(0, evPower) : 0;
      const ev1Draw = Math.max(0, ev1.power || 0);
      const ev2Draw = Math.max(0, ev2.power || 0);
      const heatPumpDraw = Math.max(0, heatPumpPower || 0);
      // Heat pump shares priority with EV charging: both draw from whatever
      // solar/battery/grid is left after the base home load, split
      // proportionally between them (same idea as the ev1Share/ev2Share
      // split below, one tier up).
      const flexDraw = evDraw + heatPumpDraw;

      const solarToLoad = Math.min(solarPos, loadPos);
      const remainingLoad = Math.max(0, loadPos - solarToLoad);

      let solarRemaining = Math.max(0, solarPos - solarToLoad);
      let battDischargeRemaining = batteryDischarge;
      let gridImportRemaining = gridImport;

      const solarToFlex = Math.min(flexDraw, solarRemaining);
      solarRemaining = Math.max(0, solarRemaining - solarToFlex);
      let flexRemaining = Math.max(0, flexDraw - solarToFlex);

      const battToFlex = Math.min(flexRemaining, battDischargeRemaining);
      battDischargeRemaining = Math.max(0, battDischargeRemaining - battToFlex);
      flexRemaining = Math.max(0, flexRemaining - battToFlex);

      const gridToFlex = Math.min(flexRemaining, gridImportRemaining);
      gridImportRemaining = Math.max(0, gridImportRemaining - gridToFlex);
      flexRemaining = Math.max(0, flexRemaining - gridToFlex);

      const battToLoad = Math.min(remainingLoad, battDischargeRemaining);
      battDischargeRemaining = Math.max(0, battDischargeRemaining - battToLoad);
      let loadRemaining = Math.max(0, remainingLoad - battToLoad);

      const gridToLoad = Math.min(loadRemaining, gridImportRemaining);
      gridImportRemaining = Math.max(0, gridImportRemaining - gridToLoad);
      loadRemaining = Math.max(0, loadRemaining - gridToLoad);

      let battChargeRemaining = batteryCharge;
      const solarToBattery = Math.min(battChargeRemaining, solarRemaining);
      battChargeRemaining = Math.max(0, battChargeRemaining - solarToBattery);
      solarRemaining = Math.max(0, solarRemaining - solarToBattery);

      const gridToBattery = Math.min(battChargeRemaining, gridImportRemaining);
      gridImportRemaining = Math.max(0, gridImportRemaining - gridToBattery);

      const solarExport = Math.min(gridExport, solarRemaining);
      const remainingGridExport = Math.max(0, gridExport - solarExport);
      const batteryToGrid = Math.min(remainingGridExport, battDischargeRemaining);

      let gridToLoadVisual = gridToLoad;
      const gridImportVisual = gridImport;
      const gridExportVisual = gridExport;
      // Fallback visuale: se il carico e sostenuto di fatto dalla rete ma il calcolo cade sotto soglia.
      if (
        !evCharging &&
        gridToLoadVisual < gridMin &&
        gridImport >= gridMin &&
        loadPos >= homeMin &&
        solarToLoad < solarMin &&
        battToLoad < batteryMin
      ) {
        gridToLoadVisual = Math.min(gridImport, loadPos);
      }

      const homeTotal = solarToLoad + battToLoad + gridToLoadVisual;
      if (resolveSceneStyle(this._config) === 'classic') {
        // Existing cards keep the v0.3.32 routes: separate solar, battery and
        // grid legs, with the trail carrying the colour.
        this._activatePath('line-solar-load', 'flow-solar', solarToLoad, solarMin);
        if (batteryToGrid >= Math.max(1, Math.min(gridMin, batteryMin)) && gridImportVisual < gridMin) {
          this._activatePath('line-grid-load', 'flow-green', batteryToGrid, Math.max(1, Math.min(gridMin, batteryMin)), true);
        } else {
          this._activatePath('line-grid-load', 'flow-broken', gridImportVisual, gridMin);
        }
        const battLoadThreshold = Math.max(1, Math.min(gridMin, batteryMin));
        // The battery cable also carries discharge that went to the EV or heat
        // pump. battToLoad alone stays dark when the house load is already covered.
        this._activatePath('line-battery-load', 'flow-green', Math.max(battToLoad + battToFlex, batteryToGrid), battLoadThreshold);
        const homeCls = this._dominantFlowClass('home', solarToLoad, battToLoad, gridToLoadVisual, 'flow-solar');
        this._activatePath('line-junction-home-load', homeCls, homeTotal, homeMin);
        this._activatePath('line-solar-battery', 'flow-solar', solarToBattery, batteryMin);
        this._activatePath('line-grid-battery', 'flow-broken', gridToBattery, batteryMin);
        this._activatePath('line-solar-grid', 'flow-solar', solarExport, Math.max(1, gridMin));
      } else {
        // Photoreal example: one cable per device, flow reverses on that wire.
        const battLoadThreshold = Math.max(1, Math.min(gridMin, batteryMin));
        const solarOntoBoard = solarToLoad + solarToFlex + solarToBattery + solarExport;
        this._activatePath('line-solar-load', 'flow-solar', solarOntoBoard, solarMin, true);

        const batteryOntoBoard = battToLoad + battToFlex + batteryToGrid;
        const batteryIntoBank = solarToBattery + gridToBattery;
        if (batteryIntoBank >= Math.max(batteryMin, batteryOntoBoard)) {
          this._activatePath('line-battery-load', 'flow-green', batteryIntoBank, batteryMin, false);
        } else {
          this._activatePath('line-battery-load', 'flow-green', batteryOntoBoard, battLoadThreshold, true);
        }

        const gridExportTotal = solarExport + batteryToGrid;
        if (gridExportTotal >= Math.max(1, gridMin) && gridImportVisual < gridMin) {
          this._activatePath('line-grid-load', 'flow-grid', gridExportTotal, Math.max(1, gridMin), false);
        } else {
          this._activatePath('line-grid-load', 'flow-grid', gridImportVisual, gridMin, true);
        }

        this._activatePath('line-junction-home-load', 'flow-home', homeTotal, homeMin);
      }

      // Split the combined flexDraw pool back out between EV and heat pump,
      // proportionally to how much each actually asked for.
      const evShareOfFlex = flexDraw > 0 ? evDraw / flexDraw : 0;
      const hpShareOfFlex = flexDraw > 0 ? heatPumpDraw / flexDraw : 0;
      const solarToEv = solarToFlex * evShareOfFlex;
      const battToEv = battToFlex * evShareOfFlex;
      const gridToEv = gridToFlex * evShareOfFlex;
      const evTotal = solarToEv + battToEv + gridToEv;
      const solarToHp = solarToFlex * hpShareOfFlex;
      const battToHp = battToFlex * hpShareOfFlex;
      const gridToHp = gridToFlex * hpShareOfFlex;
      const hpTotal = solarToHp + battToHp + gridToHp;
      const ev1Share = evDraw > 0 ? ev1Draw / evDraw : 0;
      const ev2Share = evDraw > 0 ? ev2Draw / evDraw : 0;
      if (resolveSceneStyle(this._config) === 'classic') {
        const evRenewableShare = evTotal > 0 ? (solarToEv + battToEv) / evTotal : 0;
        const evNonSolarShare = evTotal > 0 ? (battToEv + gridToEv) / evTotal : 1;
        const evSolarOnly = evTotal > 0 && evNonSolarShare < (this._evSolarOnlyActive ? 0.10 : 0.05);
        this._evSolarOnlyActive = evSolarOnly;
        const evCls = evSolarOnly
          ? 'flow-solar'
          : (evRenewableShare >= 0.8 && battToEv >= batteryMin)
            ? 'flow-green'
            : this._dominantFlowClass('ev', solarToEv, battToEv, gridToEv, 'flow-green');
        this._activatePath('line-wallbox-ev', evCls, evTotal * ev1Share, 1);
        this._activatePath('line-wallbox-ev2', evCls, evTotal * ev2Share, 1);
      } else {
        this._activatePath('line-wallbox-ev', 'flow-vehicle', evTotal * ev1Share, 1);
        this._activatePath('line-wallbox-ev2', 'flow-vehicle', evTotal * ev2Share, 1);
      }
      this._activatePath('line-heat-pump', 'flow-amber', hpTotal, heatPumpMin);
      this._syncFlowTrailAnimations();
      this._updateOverlays();
    }

    _warnIfBatterySignLooksInverted(cfg, batteryPower, solarPower, gridPower, loadPower) {
      if (this._warnedBatterySign || cfg?.battery_invert) return;
      if (cfg?.entities?.battery_charge_power || cfg?.entities?.battery_discharge_power) return;
      if (!cfg?.entities?.battery_power) return;
      const batteryMin = this._flowThreshold('battery_min_w', FLOW_MIN_W);
      const solarMin = this._flowThreshold('solar_min_w', FLOW_MIN_W);
      const gridMin = this._flowThreshold('grid_min_w', FLOW_MIN_W);
      const homeMin = Math.min(solarMin, gridMin, batteryMin);
      // Positive battery power with a house load and no solar or grid means the
      // card is reading discharge as charge. Nodes still light from the absolute
      // wattage, while the flow lines stay dark.
      if (!(batteryPower > batteryMin)) return;
      if (!(loadPower > homeMin)) return;
      if (solarPower > solarMin) return;
      if (Math.abs(gridPower) > gridMin) return;
      this._warnedBatterySign = true;
      console.warn('[tesla-style-energy-flow] Battery power is positive while the house is drawing and solar and grid are idle. The card treats positive battery power as charging, so the flow lines stay off even though the nodes light up. If this sensor reports discharge as positive, set battery_invert: true. A ▲ beside the battery value means the card currently reads it as charging.');
    }

    _render() {
      if (!this._config) return;
      const lang = this._resolvedLang();
      if (!this._initialized || this._renderLang !== lang) {
        this._renderStatic();
        this._renderLang = lang;
      }
      if (this._hass) this._renderDynamic();
    }
  }

  class EnergyFlowProCardEditor extends HTMLElement {
    constructor() {
      super();
      this.attachShadow({ mode: 'open' });
      this._config = deepMerge(DEFAULT_CONFIG, {});
      this._hass = null;
      this._lastRenderedHass = null;
      this._pendingEditorRender = false;
      this._configSignature = JSON.stringify(this._config);
      this._pendingEditorUpdate = null;
      this._editingPath = '';
      this._positionDrag = null;
      this._positionEditorOpen = false;
      this._positionPortal = null;
      this._positionRoot = null;
      // Empty so _selectedPositionScene() falls back to the user's configured
      // background — opening the editor lands on the scene they actually see.
      this._positionSceneKey = '';
      // Open with the inverter, labels, and every wire already on.
      this._editorLayers = { nodes: true, labels: true, guides: false };
      this._editorVisiblePaths = new Set(this._positionWiringPathIds());
      this._selectedPathId = '';
      this._selectedPathPoint = null;
      this._showAllPaths = true;
    }

    disconnectedCallback() {
      this._setCardEditorPreviewHidden(false);
    }

    _posRoot() {
      return this.shadowRoot;
    }

    // Hide HA's live card preview column while Edit Visually is open so the
    // editor can use the full dialog width (HA already owns the modal layer).
    _setCardEditorPreviewHidden(hidden) {
      if (!hidden) {
        (this._hiddenPreviewEls || []).forEach((el) => {
          try {
            if (el.dataset.befPrevDisplay !== undefined) {
              el.style.display = el.dataset.befPrevDisplay;
              delete el.dataset.befPrevDisplay;
            } else {
              el.style.display = '';
            }
          } catch (_) { /* ignore */ }
        });
        this._hiddenPreviewEls = [];
        if (this.style) {
          this.style.width = '';
          this.style.maxWidth = '';
          this.style.flex = '';
        }
        return;
      }
      this._hiddenPreviewEls = this._hiddenPreviewEls || [];
      const hideEl = (el) => {
        if (!el || this._hiddenPreviewEls.includes(el)) return;
        el.dataset.befPrevDisplay = el.style.display || '';
        el.style.display = 'none';
        this._hiddenPreviewEls.push(el);
      };
      const looksLikePreview = (el) => {
        if (!el || el === this || el.contains?.(this)) return false;
        const tag = String(el.localName || '').toLowerCase();
        const cls = String(el.className?.baseVal || el.className || '');
        if (tag.includes('preview')) return true;
        if (/\belement-preview\b|\bcard-preview\b|\bpreview\b/i.test(cls)) return true;
        if (el.getAttribute?.('slot') === 'preview') return true;
        return false;
      };
      let node = this;
      for (let depth = 0; depth < 16 && node; depth++) {
        const parent = node.parentElement;
        const root = node.getRootNode?.();
        const host = root && root !== document && root.host ? root.host : null;
        if (parent) {
          Array.from(parent.children).forEach((child) => {
            if (looksLikePreview(child)) hideEl(child);
          });
          if (parent.shadowRoot) {
            parent.shadowRoot.querySelectorAll('*').forEach((el) => {
              if (looksLikePreview(el)) hideEl(el);
            });
          }
        }
        if (host && host !== node) {
          if (host.shadowRoot) {
            host.shadowRoot.querySelectorAll('*').forEach((el) => {
              if (looksLikePreview(el)) hideEl(el);
            });
          }
          node = host;
        } else {
          node = parent;
        }
      }
      if (this.style) {
        this.style.width = '100%';
        this.style.maxWidth = '100%';
        this.style.flex = '1 1 auto';
      }
    }

    setConfig(config) {
      const incoming = { ...(config || {}) };
      if (
        (incoming.language === undefined || incoming.language === null || incoming.language === '') &&
        this._config?.language &&
        this._config.language !== 'auto'
      ) {
        incoming.language = this._config.language;
      }
      const nextConfig = normalizeCardConfig(deepMerge(DEFAULT_CONFIG, incoming), incoming);
      const nextSignature = JSON.stringify(nextConfig);
      if (nextSignature === this._configSignature) return;
      this._config = nextConfig;
      this._configSignature = nextSignature;
      if (this._isEditorBusy()) {
        this._pendingEditorRender = true;
        return;
      }
      this._render();
    }

    set hass(hass) {
      this._hass = hass;
      if (this._isEditorBusy()) return;
      if (this._pendingEditorRender || !this._lastRenderedHass || this._hasEntityOptionsChange(this._lastRenderedHass, hass)) {
        this._render();
      }
    }

    _hasEntityOptionsChange(prev, next) {
      if (!prev || !next) return true;
      if (prev.language !== next.language || prev.locale?.language !== next.locale?.language) return true;
      if (prev.states === next.states) return false;

      const isEditorEntity = (id) => EDITOR_ENTITY_DOMAINS.has(id.split('.')[0]);
      const previousIds = Object.keys(prev.states || {}).filter(isEditorEntity);
      const nextIds = Object.keys(next.states || {}).filter(isEditorEntity);
      if (previousIds.length !== nextIds.length) return true;
      const previousSet = new Set(previousIds);
      for (const id of nextIds) {
        if (!previousSet.has(id)) return true;
        const oldAttrs = prev.states[id]?.attributes || {};
        const newAttrs = next.states[id]?.attributes || {};
        if (oldAttrs.friendly_name !== newAttrs.friendly_name ||
            oldAttrs.unit_of_measurement !== newAttrs.unit_of_measurement ||
            oldAttrs.device_class !== newAttrs.device_class) return true;
      }
      return false;
    }

    _isEditorBusy() {
      return !!this._editingPath || !!this._pendingEditorUpdate || !!this._positionDrag || !!this._positionEditorOpen;
    }

    _emitConfig() {
      let config;
      try {
        config = JSON.parse(JSON.stringify(this._config));
      } catch (err) {
        config = this._config;
      }
      if (!config.type) config.type = `custom:${CARD_TYPE}`;
      this.dispatchEvent(new CustomEvent('config-changed', {
        detail: { config },
        bubbles: true,
        composed: true
      }));
    }

    // Do NOT call lovelace/config/save here. That races the open dashboard
    // editor and triggers "Dashboard updated in another session".
    // Push the layout into the card-editor draft; the user finishes with
    // Update / Done / Save in Home Assistant's own UI.
    _commitLayoutToEditor() {
      this._flushEditorUpdate();
      this._emitConfig();
      return true;
    }

    _applyEditorValue(path, value) {
      if (path === 'language') {
        const normalized = normalizeLanguageCode(value);
        value = (normalized === 'auto' || SUPPORTED_LANGS.includes(normalized)) ? normalized : 'auto';
      }
      const keys = path.split('.');
      const next = { ...this._config };
      let cur = next;
      for (let i = 0; i < keys.length - 1; i++) {
        const k = keys[i];
        cur[k] = { ...(cur[k] || {}) };
        cur = cur[k];
      }
      cur[keys[keys.length - 1]] = value;
      if (path === 'layout_extras') {
        if (value) {
          stripIgnoredLayoutExtras(next);
          next.layout_extras = true;
        } else {
          next.layout_extras = false;
        }
      } else if (isLayoutExtraPath(path) && next.layout_extras !== true) {
        // First change in a new section turns the options on. Leftover v0.40
        // values for the other sections stay dropped, so an old frame height
        // cannot resize the card just because a wire colour was edited.
        stripIgnoredLayoutExtras(next, path);
        next.layout_extras = true;
      }
      if (path === 'scene_style') {
        const height = Number(next.scene_frame_height);
        if (height === 450 || height === 460) delete next.scene_frame_height;
        const sample = String(value || '') === 'photoreal';
        if (isStockBackgroundBase(next.background_asset_base) || usesPhotorealFolder(next)) {
          next.background_asset_base = sample ? PHOTOREAL_BACKGROUND_BASE : STOCK_BACKGROUND_BASE;
        }
        if (isStockBackgroundUrl(next.background) || usesPhotorealFolder({ background: next.background })) {
          next.background = `${next.background_asset_base || (sample ? PHOTOREAL_BACKGROUND_BASE : STOCK_BACKGROUND_BASE)}/scene_day_clear_idle.png`;
        }
      }
      this._config = normalizeCardConfig(deepMerge(DEFAULT_CONFIG, next), next);
      this._configSignature = JSON.stringify(this._config);
      return path;
    }

    _update(path, value) {
      this._applyEditorValue(path, value);
      this._emitConfig();
      if (path === 'language') this._render();
    }

    _queueEditorUpdate(path, value) {
      this._applyEditorValue(path, value);
      if (this._pendingEditorUpdate) clearTimeout(this._pendingEditorUpdate);
      this._pendingEditorUpdate = setTimeout(() => {
        this._pendingEditorUpdate = null;
        this._emitConfig();
      }, EDITOR_UPDATE_DEBOUNCE_MS);
    }

    _flushEditorUpdate() {
      if (!this._pendingEditorUpdate) return;
      clearTimeout(this._pendingEditorUpdate);
      this._pendingEditorUpdate = null;
      this._emitConfig();
    }

    _updateJson(path, raw) {
      try {
        const parsed = raw.trim() ? JSON.parse(raw) : {};
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return false;
        this._update(path, parsed);
        return true;
      } catch (_error) {
        return false;
      }
    }

    _jsonString(path) {
      const value = this._getByPath(path);
      if (!value || typeof value !== 'object' || Array.isArray(value) || !Object.keys(value).length) return '{}';
      return JSON.stringify(value, null, 2);
    }

    _entityIdsByDomain(domain) {
      if (!this._hass) return [];
      return Object.keys(this._hass.states)
        .filter((id) => id.startsWith(`${domain}.`))
        .sort((a, b) => a.localeCompare(b));
    }

    _entityIdsByDomains(domains) {
      if (!this._hass) return [];
      const domainSet = new Set(Array.isArray(domains) ? domains : []);
      return Object.keys(this._hass.states)
        .filter((id) => domainSet.has(id.split('.')[0]))
        .sort((a, b) => a.localeCompare(b));
    }

    // Returns sensor entity IDs filtered by unit_of_measurement and/or device_class.
    // Always includes the currently configured value even if it doesn't match.
    _sensorIdsByUnitOrClass(units = [], deviceClasses = [], currentValue = '') {
      if (!this._hass) return [];
      const unitSet = new Set(units);
      const classSet = new Set(deviceClasses);
      return Object.keys(this._hass.states)
        .filter((id) => {
          if (!id.startsWith('sensor.')) return false;
          if (id === currentValue) return true;
          const attrs = this._hass.states[id]?.attributes || {};
          if (unitSet.size > 0 && unitSet.has(attrs.unit_of_measurement)) return true;
          if (classSet.size > 0 && classSet.has(attrs.device_class)) return true;
          return false;
        })
        .sort((a, b) => a.localeCompare(b));
    }

    _getByPath(path) {
      const keys = path.split('.');
      let value = this._config;
      keys.forEach((k) => { value = value?.[k]; });
      return value;
    }

    _resolvedLang() {
      return resolveLanguage(this._config.language, this._hass);
    }

    _t(key, fallback = '') {
      return tLang(this._resolvedLang(), key, fallback);
    }

    _escapeHtml(value) {
      return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }

    _wireColorRow(label, key) {
      const value = resolveWireColors(this._config)[key];
      return `<label class="wire-color-row"><span>${this._escapeHtml(label)}</span><input type="color" data-path="wire_colors.${key}" data-commit="change" value="${value}"></label>`;
    }

    _nodeTapEditorRows(cfg) {
      const extrasOn = cfg.layout_extras === true;
      const nodes = [
        ['solar', 'Solar'],
        ['grid', 'Grid'],
        ['load', 'Home'],
        ['battery', 'Battery'],
        ['ev', 'EV 1'],
        ['ev2', 'EV 2'],
        ['heat-pump', 'Heat pump']
      ];
      return nodes.map(([key, label]) => {
        const configured = extrasOn ? (cfg.node_actions?.[key] || {}) : {};
        const action = String(configured.action || configured.tap_action?.action || 'none');
        const entity = configured.entity || configured.tap_action?.entity || '';
        const path = configured.navigation_path || configured.tap_action?.navigation_path || '';
        const option = (value, text) => `<option value="${value}"${action === value ? ' selected' : ''}>${text}</option>`;
        return `
              <label>${label} tap</label>
              <select data-path="node_actions.${key}.action">
                ${option('none', 'Off')}
                ${option('more-info', 'More info')}
                ${option('navigate', 'Navigate')}
              </select>
              <label>${label} more-info entity</label>
              <input data-path="node_actions.${key}.entity" value="${this._escapeHtml(entity)}" placeholder="leave blank to use the card sensor">
              <label>${label} page</label>
              <input data-path="node_actions.${key}.navigation_path" value="${this._escapeHtml(path)}" placeholder="/dashboard-view">`;
      }).join('');
    }

    _editorCommitEvent(el) {
      if (el.type === 'checkbox' || el.tagName === 'SELECT') return 'change';
      return el.dataset.commit || 'input';
    }

    _entitySelectRow(label, path, options, placeholder) {
      const current = String(this._getByPath(path) || '');
      const values = Array.isArray(options) ? [...options] : [];
      if (current && !values.includes(current)) values.unshift(current);
      const emptyLabel = this._escapeHtml(placeholder || this._t('editor.placeholder_select', '-- select --'));
      const opts = [`<option value="">${emptyLabel}</option>`]
        .concat(
          values.map((id) => {
            const selected = id === current ? ' selected' : '';
            const friendlyName = this._hass?.states[id]?.attributes?.friendly_name;
            const displayText = friendlyName ? `${friendlyName} · ${id}` : id;
            return `<option value="${this._escapeHtml(id)}"${selected}>${this._escapeHtml(displayText)}</option>`;
          })
        )
        .join('');
      return `
        <label>${label}</label>
        <select class="entity-select" data-path="${path}">
          ${opts}
        </select>
      `;
    }

    _languageSelectRow() {
      const raw = normalizeLanguageCode(this._config.language || 'auto');
      const current = (raw === 'auto' || SUPPORTED_LANGS.includes(raw)) ? raw : 'auto';
      const opts = LANGUAGE_OPTIONS
        .map(({ value, labelKey }) => {
          const selected = value === current ? ' selected' : '';
          const label = this._t(labelKey, value.toUpperCase());
          return `<option value="${value}"${selected}>${this._escapeHtml(label)}</option>`;
        })
        .join('');
      return `
        <label>${this._t('editor.field_language', 'Language')}</label>
        <select data-path="language">
          ${opts}
        </select>
      `;
    }

    _powerUnitModeRow() {
      const current = String(this._config.power_unit_mode || 'auto').toLowerCase();
      const options = [
        { value: 'auto', label: 'Auto (W/kW)' },
        { value: 'w', label: 'Always W' },
        { value: 'kw', label: 'Always kW' }
      ];
      const opts = options
        .map(({ value, label }) => `<option value="${value}"${value === current ? ' selected' : ''}>${this._escapeHtml(label)}</option>`)
        .join('');
      return `
        <label>Power unit mode</label>
        <select data-path="power_unit_mode">
          ${opts}
        </select>
      `;
    }

    _sceneFlowComponentMap() {
      const layout = layoutFor(this._config);
      const defaults = this._config.entities.heat_pump_power
        ? layout.sceneFlowComponentMap
        : layout.standardSceneFlowComponentMap;
      return deepMerge(defaults, this._config.scene_component_map || {});
    }

    _positionEditorSceneList() {
      const seen = new Set();
      const scenes = [];
      const push = (key) => {
        const file = sceneFileName(key);
        if (!file || seen.has(file)) return;
        seen.add(file);
        scenes.push({
          key: file,
          label: file.replace(/^scene_/, '').replace(/\.(png|jpe?g|webp)$/i, '').replace(/_/g, ' ')
        });
      };
      Object.values(this._config.background_map || {}).forEach((value) => push(value));
      push(this._config.background);
      POSITION_EDITOR_SCENES.forEach((scene) => push(scene.key));
      return scenes;
    }

    _selectedPositionScene() {
      const scenes = this._positionEditorSceneList();
      const sceneKey = this._positionSceneKey || sceneFileName(this._config.background) || scenes[0]?.key;
      return scenes.some((scene) => scene.key === sceneKey)
        ? sceneKey
        : (scenes[0]?.key || 'scene_day_clear_idle.png');
    }

    _positionSceneOptions(selectedScene) {
      return this._positionEditorSceneList()
        .map(({ key, label }) => {
          const selected = key === selectedScene ? ' selected' : '';
          return `<option value="${this._escapeHtml(key)}"${selected}>${this._escapeHtml(label)}</option>`;
        })
        .join('');
    }

    _positionEditorGroups(sceneKey) {
      const entities = this._config.entities || {};
      return POSITION_EDITOR_GROUPS.filter((group) => {
        if (group.node === 'heat-pump' && !entities.heat_pump_power) return false;
        // Always offer the car slot in the editor, even on idle scenes.
        if (group.node === 'ev') {
          return !!(entities.ev_power || entities.ev_presence || entities.ev_battery || this._config.ev_label);
        }
        if (group.node === 'ev2') {
          return !!(entities.ev2_power || entities.ev2_presence || entities.ev2_battery || this._config.ev2_label);
        }
        return true;
      });
    }

    _editorLayerOn(name) {
      return !!(this._editorLayers && this._editorLayers[name]);
    }

    _editorPathVisible(pathId) {
      return this._editorVisiblePaths instanceof Set && this._editorVisiblePaths.has(pathId);
    }

    _ensureEditorLayerState() {
      if (!this._editorLayers) this._editorLayers = { nodes: true, labels: true, guides: false };
      if (!(this._editorVisiblePaths instanceof Set)) this._editorVisiblePaths = new Set(this._positionWiringPathIds());
    }

    _positionValue(sceneKey, componentKey, attr) {
      const scene = resolveSceneComponentProfile(this._sceneFlowComponentMap(), sceneKey);
      return safeNum(scene[componentKey]?.[attr], 0);
    }

    _positionNodeOrigin(group, sceneKey) {
      return resolveNodeOrigin(this._config, group.node, sceneKey);
    }

    _positionScenePoint(sceneKey, group, componentKey, xAttr = 'x', yAttr = 'y') {
      const origin = this._positionNodeOrigin(group, sceneKey);
      return {
        x: origin.x + this._positionValue(sceneKey, componentKey, xAttr),
        y: origin.y + this._positionValue(sceneKey, componentKey, yAttr)
      };
    }

    _positionPreviewBackground(sceneKey) {
      const base = this._config.background_asset_base || '/local/community/tesla-style-energy-flow/backgrounds';
      const builtIn = BUILT_IN_SCENE_FILES.has(sceneKey);
      const file = (builtIn && this._config.entities.heat_pump_power)
        ? heatPumpSceneFile(sceneKey)
        : sceneKey;
      return joinAsset(base, file);
    }

    _positionPreviewHeatPumpIcon(sceneKey) {
      if (!this._config.entities.heat_pump_power || !heatPumpIconVisible(this._config)) return '';
      const base = heatPumpIconBase(this._config.background_asset_base || '/local/community/tesla-style-energy-flow/backgrounds');
      const file = sceneKey.startsWith('scene_night_') || sceneKey.includes('_rain_')
        ? 'heat_pump_icon_rain.png'
        : 'heat_pump_icon_day.png';
      const origin = resolveNodeOrigin(this._config, 'heat-pump', sceneKey);
      return `<image class="position-preview-heat-pump-icon" href="${this._escapeHtml(joinAsset(base, file))}" x="${origin.x - 35}" y="${origin.y - 54}" width="70" height="54" preserveAspectRatio="xMidYMax meet"></image>`;
    }

    _positionPreviewTextCenter(sceneKey, group) {
      return this._positionPreviewGeometry(sceneKey, group).textCenter;
    }

    // Preview uses the real saved coordinates so both guide ends match the
    // live card (no forced vertical / centred rewrite).
    _positionPreviewGeometry(sceneKey, group) {
      const guideStart = this._positionScenePoint(sceneKey, group, group.guide, 'x1', 'y1');
      const guideEnd = this._positionScenePoint(sceneKey, group, group.guide, 'x2', 'y2');
      const label = this._positionScenePoint(sceneKey, group, group.label);
      const power = this._positionScenePoint(sceneKey, group, group.power);
      return {
        guideStart,
        guideEnd,
        label,
        power,
        textCenter: { x: (label.x + power.x) / 2, y: (label.y + power.y) / 2 }
      };
    }

    _positionPreviewGroup(sceneKey, group) {
      this._ensureEditorLayerState();
      const { guideStart, guideEnd, label, power, textCenter } = this._positionPreviewGeometry(sceneKey, group);
      const title = this._escapeHtml(this._positionGroupTitle(group).toUpperCase());
      const scene = this._escapeHtml(sceneKey);
      const showLabels = this._editorLayerOn('labels');
      const showGuides = this._editorLayerOn('guides');
      const gripR = this._editorHandleSize(7);
      const guideR = this._editorHandleSize(6.5);
      const extras = this._positionCompactExtras(group, power);
      const extraBlock = extras.map((extra) => `
            <text
              class="position-preview-extra${extra.key.endsWith('-pct') ? ' is-anchor-start' : ''}"
              data-preview-component="${this._escapeHtml(extra.key)}"
              x="${extra.x}"
              y="${extra.y}">${this._escapeHtml(extra.sample)}</text>`).join('');
      const labelBlock = showLabels ? `
          <g class="position-preview-text" data-position-node="${this._escapeHtml(group.node)}">
            <text
              class="position-preview-label"
              data-drag-kind="label"
              data-position-scene-key="${scene}"
              data-position-node="${this._escapeHtml(group.node)}"
              data-position-label-component="${this._escapeHtml(group.label)}"
              data-preview-component="${this._escapeHtml(group.label)}"
              x="${label.x}"
              y="${label.y}">${title}</text>
            <text
              class="position-preview-power${(group.arrow || group.pct) ? ' is-anchor-end' : ''}"
              data-drag-kind="power"
              data-position-scene-key="${scene}"
              data-position-node="${this._escapeHtml(group.node)}"
              data-position-power-component="${this._escapeHtml(group.power)}"
              data-preview-component="${this._escapeHtml(group.power)}"
              x="${power.x}"
              y="${power.y}">0.0 kW</text>
            ${extraBlock}
            <circle
              class="position-text-grip"
              data-drag-kind="text"
              data-position-scene-key="${scene}"
              data-position-node="${this._escapeHtml(group.node)}"
              data-position-label-component="${this._escapeHtml(group.label)}"
              data-position-power-component="${this._escapeHtml(group.power)}"
              data-preview-text-grip="${this._escapeHtml(group.label)}"
              cx="${textCenter.x}"
              cy="${textCenter.y}"
              r="${gripR}"></circle>
          </g>` : '';
      const guideBlock = showGuides ? `
          <line class="position-preview-guide" data-preview-component="${this._escapeHtml(group.guide)}" x1="${guideStart.x}" y1="${guideStart.y}" x2="${guideEnd.x}" y2="${guideEnd.y}"></line>
          <circle
            class="position-guide-handle"
            data-drag-kind="guide"
            data-position-scene-key="${scene}"
            data-position-node="${this._escapeHtml(group.node)}"
            data-position-component="${this._escapeHtml(group.guide)}"
            data-position-endpoint="1"
            cx="${guideStart.x}"
            cy="${guideStart.y}"
            r="${guideR}"></circle>
          <circle
            class="position-guide-handle"
            data-drag-kind="guide"
            data-position-scene-key="${scene}"
            data-position-node="${this._escapeHtml(group.node)}"
            data-position-component="${this._escapeHtml(group.guide)}"
            data-position-endpoint="2"
            cx="${guideEnd.x}"
            cy="${guideEnd.y}"
            r="${guideR}"></circle>` : '';
      return `
        <g class="position-preview-group" data-position-preview-group="${this._escapeHtml(group.node)}">
          ${guideBlock}
          ${labelBlock}
        </g>
      `;
    }

    _ensureEditorCamera() {
      if (!this._editorCamera) {
        this._editorCamera = { scale: 1.35, cx: 300, cy: 230 };
      }
      const cam = this._editorCamera;
      cam.scale = clamp(safeNum(cam.scale, 1.35), 1, 5);
      cam.cx = clamp(safeNum(cam.cx, 300), 0, 600);
      cam.cy = clamp(safeNum(cam.cy, 230), 0, 460);
      return cam;
    }

    _editorViewBoxRect() {
      const cam = this._ensureEditorCamera();
      const width = 600 / cam.scale;
      const height = 460 / cam.scale;
      return {
        x: cam.cx - width / 2,
        y: cam.cy - height / 2,
        width,
        height
      };
    }

    _editorHandleSize(base) {
      // Keep handles roughly constant on screen while the viewBox zooms.
      const scale = this._ensureEditorCamera().scale;
      return Math.max(2.2, Number((base / scale).toFixed(2)));
    }

    _syncEditorHandleSizes(svg) {
      if (!svg) return;
      const pathR = this._editorHandleSize(7);
      const pathHit = this._editorHandleSize(12);
      const nodeR = this._editorHandleSize(10);
      const invR = this._editorHandleSize(11);
      const guideR = this._editorHandleSize(6.5);
      const gripR = this._editorHandleSize(7);
      const fontPx = this._editorHandleSize(9);
      svg.querySelectorAll('.position-path-handle').forEach((el) => el.setAttribute('r', String(pathR)));
      svg.querySelectorAll('.position-path-handle-hit').forEach((el) => el.setAttribute('r', String(pathHit)));
      svg.querySelectorAll('.position-node-handle:not(.position-inverter-handle)').forEach((el) => el.setAttribute('r', String(nodeR)));
      svg.querySelectorAll('.position-inverter-handle').forEach((el) => el.setAttribute('r', String(invR)));
      svg.querySelectorAll('.position-guide-handle').forEach((el) => el.setAttribute('r', String(guideR)));
      svg.querySelectorAll('.position-text-grip').forEach((el) => el.setAttribute('r', String(gripR)));
      svg.querySelectorAll('.position-path-point-index').forEach((el) => {
        el.setAttribute('font-size', String(fontPx));
      });
    }

    _applyEditorCamera() {
      const svg = this._posRoot()?.querySelector?.('svg[data-position-preview-svg]');
      if (!svg) return;
      const vb = this._editorViewBoxRect();
      svg.setAttribute('viewBox', `${vb.x} ${vb.y} ${vb.width} ${vb.height}`);
      this._syncEditorHandleSizes(svg);
      const label = this._posRoot().querySelector('[data-zoom-label]');
      if (label) label.textContent = `${Math.round(this._ensureEditorCamera().scale * 100)}%`;
    }

    _zoomEditorAt(clientX, clientY, factor) {
      const svg = this._posRoot()?.querySelector?.('svg[data-position-preview-svg]');
      if (!svg) return;
      const cam = this._ensureEditorCamera();
      const before = this._positionPointerPoint({ clientX, clientY }, svg);
      cam.scale = clamp(cam.scale * factor, 1, 5);
      this._applyEditorCamera();
      const after = this._positionPointerPoint({ clientX, clientY }, svg);
      cam.cx = clamp(cam.cx + (before.x - after.x), 0, 600);
      cam.cy = clamp(cam.cy + (before.y - after.y), 0, 460);
      this._applyEditorCamera();
    }

    _resetEditorCamera() {
      this._editorCamera = { scale: 1.35, cx: 300, cy: 230 };
      this._applyEditorCamera();
    }

    _positionPreviewSvg(sceneKey) {
      this._ensureEditorLayerState();
      const background = this._escapeHtml(this._positionPreviewBackground(sceneKey));
      const imageFit = backgroundPreserveAspectRatio(this._config.background_fit);
      const vb = this._editorViewBoxRect();
      const zoomPct = Math.round(this._ensureEditorCamera().scale * 100);
      return `
        <div class="position-preview-shell">
          <div class="position-zoom-bar">
            <button type="button" data-zoom-out title="Zoom out">−</button>
            <span class="position-zoom-label" data-zoom-label>${zoomPct}%</span>
            <button type="button" data-zoom-in title="Zoom in">+</button>
            <button type="button" data-zoom-reset title="Reset view">Reset</button>
            <span class="position-zoom-hint">Scroll to zoom · drag empty space to pan</span>
          </div>
          <div class="position-preview-frame">
            <svg class="position-preview-svg" data-position-preview-svg data-position-scene-key="${this._escapeHtml(sceneKey)}" viewBox="${vb.x} ${vb.y} ${vb.width} ${vb.height}" preserveAspectRatio="xMidYMid meet">
              <image class="position-preview-image" href="${background}" x="0" y="0" width="600" height="460" preserveAspectRatio="${imageFit}"></image>
              <rect class="position-preview-dim" x="0" y="0" width="600" height="460"></rect>
              ${this._positionPreviewHeatPumpIcon(sceneKey)}
              ${this._positionPreviewFlowPaths(sceneKey)}
              ${this._positionEditorGroups(sceneKey).map((group) => this._positionPreviewGroup(sceneKey, group)).join('')}
              ${this._positionPreviewInverterNode(sceneKey)}
              ${this._positionPreviewPathHandles(sceneKey)}
            </svg>
          </div>
        </div>
      `;
    }

    // Stufe-1 diagnostic overlay: render every flow line for the scene as a
    // static, colour-coded path so geometry (does each line reach its nodes?)
    // can be verified without live data. pointer-events:none keeps the label
    // drag grips usable, and the paths render before the groups so grips stay
    // on top. Path resolution mirrors the card's _initialPathProfile exactly.
    _positionPathProfile(sceneKey) {
      return resolveScenePathProfile(this._config, sceneKey);
    }

    _hasEv2Configured() {
      const entities = (this._config && this._config.entities) || {};
      return !!(entities.ev2_power || entities.ev2_presence || entities.ev2_battery || entities.ev2_charge_switch || this._config.ev2_label);
    }

    _positionWiringPathIds() {
      const ids = WIRING_PATH_IDS.filter((pathId) => {
        if (pathId === 'line-wallbox-ev2' && !this._hasEv2Configured()) return false;
        return true;
      });
      // The original house still draws the separate solar, battery and grid legs.
      if (resolveSceneStyle(this._config) === 'classic') {
        ids.push('line-solar-grid', 'line-solar-battery', 'line-grid-battery');
      }
      return ids;
    }

    _wireHubLinked(pathId) {
      const links = {
        ...DEFAULT_WIRE_HUB_LINKS,
        ...((this._config && this._config.wire_hub_links) || {})
      };
      return !!links[pathId];
    }

    _wirePointDisplayIndex(pathId, handleIndex) {
      // Hub-linked: 0,1,2… (0 = inverter). Free wire: 1,2,3… (no point 0).
      return this._wireHubLinked(pathId) ? handleIndex : handleIndex + 1;
    }

    _setWireHubLinked(sceneKey, pathId, linked) {
      const nextLinks = {
        ...DEFAULT_WIRE_HUB_LINKS,
        ...((this._config && this._config.wire_hub_links) || {}),
        [pathId]: !!linked
      };
      this._applyEditorValue('wire_hub_links', nextLinks);
      const points = this._pathPointsForEdit(sceneKey, pathId);
      const hub = resolveNodeOrigin(this._config, 'inverter', sceneKey);
      if (linked) {
        if (!points.length) {
          points.push({ x: hub.x, y: hub.y }, { x: hub.x + 24, y: hub.y + 24 });
        } else if (Math.hypot(points[0].x - hub.x, points[0].y - hub.y) > 8) {
          points.unshift({ x: hub.x, y: hub.y });
        } else {
          points[0] = { x: hub.x, y: hub.y };
        }
        this._queueScenePathD(sceneKey, pathId, rebuildPolylineD(points));
      } else if (points.length >= 3) {
        // Drop point 0 (hub) so the free wire starts at what was point 1.
        points.shift();
        this._queueScenePathD(sceneKey, pathId, rebuildPolylineD(points));
      }
      this._emitConfig();
      this._render();
    }

    _positionPreviewInverterNode(sceneKey) {
      this._ensureEditorLayerState();
      if (!this._editorLayerOn('nodes')) return '';
      const origin = resolveNodeOrigin(this._config, 'inverter', sceneKey);
      const scene = this._escapeHtml(sceneKey);
      const r = this._editorHandleSize(11);
      return `
        <g class="position-preview-group" data-position-preview-group="inverter">
          <circle
            class="position-node-handle position-inverter-handle"
            data-drag-kind="node"
            data-position-scene-key="${scene}"
            data-position-node="inverter"
            cx="${origin.x}"
            cy="${origin.y}"
            r="${r}"></circle>
          <text class="position-node-caption" x="${origin.x}" y="${origin.y - this._editorHandleSize(16)}">INVERTER</text>
        </g>`;
    }

    _positionPreviewFlowPaths(sceneKey) {
      this._ensureEditorLayerState();
      const profile = this._positionPathProfile(sceneKey);
      return this._positionWiringPathIds().map((pathId) => {
        if (!this._editorPathVisible(pathId)) return '';
        const configKey = FLOW_PATH_KEYS[pathId];
        const d = profile[pathId] || DEFAULT_CONFIG.paths[configKey];
        if (!d) return '';
        const colourClass = PREVIEW_FLOW_COLOURS[pathId] || 'flow-home';
        const active = this._selectedPathId === pathId ? ' is-selected-path' : '';
        return `
          <g class="position-preview-flow-group${active}" data-preview-path-id="${this._escapeHtml(pathId)}">
            <path class="position-preview-flow ${colourClass}" data-preview-path="${this._escapeHtml(pathId)}" d="${this._escapeHtml(d)}"></path>
          </g>`;
      }).join('');
    }

    _positionPreviewPathHandles(sceneKey) {
      this._ensureEditorLayerState();
      const profile = this._positionPathProfile(sceneKey);
      const scene = this._escapeHtml(sceneKey);
      return this._positionWiringPathIds().map((pathId) => {
        if (!this._editorPathVisible(pathId)) return '';
        const configKey = FLOW_PATH_KEYS[pathId];
        const d = profile[pathId] || DEFAULT_CONFIG.paths[configKey];
        if (!d) return '';
        const { handles } = parsePathHandles(d);
        const pathR = this._editorHandleSize(7);
        const pathHit = this._editorHandleSize(12);
        const fontPx = this._editorHandleSize(9);
        return handles.map((handle, index) => {
          const selected = this._selectedPathId === pathId && this._selectedPathPoint === index;
          return `
          <g
            class="position-path-handle-group${selected ? ' is-selected-point' : ''}"
            data-drag-kind="path"
            data-position-scene-key="${scene}"
            data-position-path-id="${this._escapeHtml(pathId)}"
            data-position-path-point="${index}">
            <circle class="position-path-handle-hit" cx="${handle.x}" cy="${handle.y}" r="${pathHit}"></circle>
            <circle class="position-path-handle" cx="${handle.x}" cy="${handle.y}" r="${pathR}"></circle>
            <text class="position-path-point-index" x="${handle.x}" y="${handle.y + fontPx * 0.45}" font-size="${fontPx}">${this._wirePointDisplayIndex(pathId, index)}</text>
          </g>`;
        }).join('');
      }).join('');
    }

    _positionAxisInput(sceneKey, componentKey, attr, axis) {
      const value = this._positionValue(sceneKey, componentKey, attr);
      const path = `${sceneKey}:${componentKey}.${attr}`;
      return `
        <label class="position-axis-field">
          <span>${this._escapeHtml(axis)}</span>
          <input
            type="number"
            step="1"
            data-position-path="${this._escapeHtml(path)}"
            data-position-scene-key="${this._escapeHtml(sceneKey)}"
            data-position-component="${this._escapeHtml(componentKey)}"
            data-position-attr="${this._escapeHtml(attr)}"
            value="${value}">
        </label>
      `;
    }

    _positionPairRow(sceneKey, title, xComponentKey, xAttr, yComponentKey, yAttr) {
      return `
        <div class="position-pair-row">
          <div class="position-pair-title">${this._escapeHtml(title)}</div>
          ${this._positionAxisInput(sceneKey, xComponentKey, xAttr, 'X')}
          ${this._positionAxisInput(sceneKey, yComponentKey, yAttr, 'Y')}
        </div>
      `;
    }

    _positionGroupRows(sceneKey, group) {
      return `
        <div class="position-group">
          <div class="position-title">${this._escapeHtml(this._positionGroupTitle(group))}</div>
          <div class="position-pair-grid">
            ${this._positionPairRow(sceneKey, this._t('editor.position_field_label', 'Label'), group.label, 'x', group.label, 'y')}
            ${this._positionPairRow(sceneKey, this._t('editor.position_field_value', 'Value'), group.power, 'x', group.power, 'y')}
            ${this._positionPairRow(sceneKey, this._t('editor.position_field_guide_a', 'Guide A'), group.guide, 'x1', group.guide, 'y1')}
            ${this._positionPairRow(sceneKey, this._t('editor.position_field_guide_b', 'Guide B'), group.guide, 'x2', group.guide, 'y2')}
          </div>
        </div>
      `;
    }

    _positionLegend(sceneKey) {
      this._ensureEditorLayerState();
      const layers = this._editorLayers;
      const pathRows = this._positionWiringPathIds().map((pathId) => {
        const checked = this._editorPathVisible(pathId) ? ' checked' : '';
        const hubLinked = this._wireHubLinked(pathId) ? ' checked' : '';
        const selected = this._selectedPathId === pathId ? ' is-active' : '';
        const colour = PREVIEW_FLOW_COLOURS[pathId] || 'flow-home';
        const label = FLOW_PATH_LABELS[pathId] || pathId;
        const profile = this._positionPathProfile(sceneKey);
        const d = profile[pathId] || DEFAULT_CONFIG.paths[FLOW_PATH_KEYS[pathId]] || '';
        const count = d ? parsePathHandles(d).handles.length : 0;
        return `
          <div class="position-legend-path${selected}" title="${count} points">
            <label class="position-legend-path-show">
              <input type="checkbox" data-path-layer="${this._escapeHtml(pathId)}"${checked}>
              <span class="position-legend-swatch ${colour}"></span>
              <span class="position-legend-label">${this._escapeHtml(label)}</span>
            </label>
            <label class="position-legend-hub" title="Lock first point to the inverter hub">
              <input type="checkbox" data-path-hub="${this._escapeHtml(pathId)}"${hubLinked}>
            </label>
            <button type="button" class="position-legend-focus" data-focus-path="${this._escapeHtml(pathId)}" title="Show only this wire">Only</button>
          </div>`;
      }).join('');
      const canEditPoints = !!this._selectedPathId && this._editorPathVisible(this._selectedPathId);
      const pointLabel = (this._selectedPathPoint == null || !this._selectedPathId)
        ? ''
        : ` · pt ${this._wirePointDisplayIndex(this._selectedPathId, this._selectedPathPoint)}`;
      return `
        <div class="position-legend">
          <div class="position-legend-section position-legend-layers">
            <label class="position-legend-item" title="Inverter node"><input type="checkbox" data-layer-toggle="nodes"${layers.nodes ? ' checked' : ''}><span class="position-legend-swatch swatch-node"></span>Node</label>
            <label class="position-legend-item" title="Name and kW labels"><input type="checkbox" data-layer-toggle="labels"${layers.labels ? ' checked' : ''}><span class="position-legend-swatch swatch-label"></span>Labels</label>
            <label class="position-legend-item" title="Guide lines"><input type="checkbox" data-layer-toggle="guides"${layers.guides ? ' checked' : ''}><span class="position-legend-swatch swatch-guide"></span>Guides</label>
          </div>
          <div class="position-legend-section">
            <div class="position-legend-wire-head">
              <span class="position-legend-subtitle">Wires</span>
              <span class="position-legend-hub-col" title="Tick to lock the first point on the inverter">Hub</span>
              <span class="position-legend-actions">
                <button type="button" data-paths-none>None</button>
                <button type="button" data-paths-all>All</button>
              </span>
            </div>
            ${pathRows}
          </div>
          <div class="position-legend-section position-point-tools">
            <div class="position-legend-subtitle">Points${this._escapeHtml(pointLabel)}</div>
            <div class="position-legend-actions">
              <button type="button" data-add-path-point ${canEditPoints ? '' : 'disabled'}>Add</button>
              <button type="button" data-remove-path-point ${canEditPoints && this._selectedPathPoint != null ? '' : 'disabled'}>Remove</button>
            </div>
          </div>
          <div class="position-legend-section">
            <button type="button" class="position-save-layout" data-save-layout>Apply layout</button>
          </div>
        </div>`;
    }

    _positionEditorControls(options = {}) {
      this._ensureEditorLayerState();
      const selectedScene = this._selectedPositionScene();
      const modalClass = options.modal ? ' position-groups-modal' : '';
      return `
        <label>${this._t('editor.position_field_scene', 'Scene')}</label>
        <select data-position-scene>
          ${this._positionSceneOptions(selectedScene)}
        </select>
        <div class="position-copy-row">
          <label>${this._t('editor.position_copy_from', 'Copy positions from')}</label>
          <select data-position-copy-source>
            ${this._positionSceneOptions('')}
          </select>
          <button type="button" data-copy-positions data-position-target="${this._escapeHtml(selectedScene)}">
            ${this._t('editor.position_copy_button', 'Apply')}
          </button>
        </div>
        <div class="position-editor-layout">
          ${this._positionLegend(selectedScene)}
          ${this._positionPreviewSvg(selectedScene)}
        </div>
        <details class="position-numeric-details" data-key="position-numeric">
          <summary>Numeric X/Y fields (optional)</summary>
          <div class="position-groups${modalClass}">
            ${this._positionEditorGroups(selectedScene).map((group) => this._positionGroupRows(selectedScene, group)).join('')}
          </div>
        </details>
      `;
    }

    _positionEditorModal() {
      // Edit Visually is a dedicated full-column view now (_renderPositionEditorOnly).
      return '';
    }

    _renderPositionEditorOnly(openDetailKeys) {
      this.shadowRoot.innerHTML = `
        <style>
          :host {
            display: block;
            width: 100% !important;
            max-width: none !important;
            min-height: min(78vh, 900px);
            box-sizing: border-box;
            ${wireColorVars(this._config)};
          }
          .position-editor-solo {
            display: grid;
            grid-template-rows: auto minmax(0, 1fr);
            gap: 8px;
            min-height: min(78vh, 900px);
            height: 100%;
            padding: 4px 2px 8px;
            box-sizing: border-box;
            background: #0b1120;
            color: var(--primary-text-color, #e2e8f0);
          }
          .position-editor-header h3 { margin: 0; font-size: 18px; }
          .position-editor-title-row {
            display: flex; align-items: center; gap: 12px; flex-wrap: wrap;
          }
          .position-editor-kicker {
            font-size: 11px; color: var(--secondary-text-color);
            letter-spacing: 0.08em; text-transform: uppercase;
          }
          .position-close-button {
            border: 1px solid rgba(255,255,255,0.16);
            background: rgba(14,165,233,0.18);
            color: inherit; border-radius: 8px; padding: 9px 12px;
            cursor: pointer; font-size: 12px; font-weight: 700;
          }
          .position-editor-workspace {
            display: grid;
            grid-template-rows: auto auto minmax(0, 1fr) auto;
            gap: 8px; min-height: 0; overflow: hidden;
          }
          .position-editor-layout {
            display: grid;
            grid-template-columns: minmax(200px, 280px) minmax(0, 1fr);
            gap: 10px; min-height: 0; height: 100%;
          }
          @media (max-width: 900px) {
            .position-editor-layout { grid-template-columns: 1fr; }
          }
          label { font-size: 12px; color: var(--secondary-text-color); display: block; margin-bottom: 4px; }
          select, input, button {
            font: inherit; color: inherit;
          }
          select, input {
            width: 100%; padding: 8px; border-radius: 8px;
            border: 1px solid rgba(255,255,255,0.14);
            background: rgba(17,24,39,0.55); box-sizing: border-box;
          }
          .position-copy-row {
            display: flex; align-items: center; gap: 8px; margin: 6px 0; flex-wrap: wrap;
          }
          .position-copy-row label { margin: 0; }
          .position-copy-row select { flex: 1 1 160px; }
          .position-copy-row button, .position-legend button, .position-zoom-bar button {
            border: 1px solid rgba(148,163,184,0.4);
            background: rgba(30,41,59,0.95); color: #e2e8f0;
            border-radius: 6px; padding: 6px 10px; cursor: pointer; font-size: 12px;
          }
          .position-legend {
            border: 1px solid rgba(148,163,184,0.28); border-radius: 10px;
            background: rgba(15,23,42,0.72); padding: 10px;
            display: grid; gap: 10px; max-height: min(70vh, 720px); overflow: auto;
          }
          .position-legend-title { font-weight: 700; font-size: 13px; }
          .position-legend-subtitle { font-weight: 650; font-size: 12px; margin-bottom: 6px; }
          .position-legend-hint { font-size: 11px; opacity: 0.72; line-height: 1.35; }
          .position-legend-section { display: grid; gap: 2px; }
          .position-legend-layers { display: flex; flex-wrap: wrap; gap: 4px 10px; }
          .position-legend-item { display: flex; align-items: center; gap: 6px; font-size: 12px; }
          .position-legend input[type="checkbox"] { width: 15px; height: 15px; padding: 0; margin: 0; }
          .position-legend-wire-head {
            display: grid; grid-template-columns: 1fr 36px auto; align-items: center; gap: 6px;
          }
          .position-legend-hub-col { font-size: 10px; text-transform: uppercase; opacity: 0.7; text-align: center; }
          .position-legend-path {
            display: grid; grid-template-columns: minmax(0, 1fr) 36px auto;
            gap: 6px; align-items: center; padding: 2px 0; font-size: 12px;
          }
          .position-legend-path.is-active { background: rgba(56,189,248,0.14); border-radius: 6px; }
          .position-legend-path-show { display: flex; align-items: center; gap: 6px; min-width: 0; }
          .position-legend-label { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
          .position-legend-hub { display: flex; justify-content: center; }
          .position-legend-swatch { width: 10px; height: 10px; border-radius: 999px; display: inline-block; }
          .position-legend-swatch.swatch-node { background: #facc15; }
          .position-legend-swatch.swatch-label { background: #22c55e; }
          .position-legend-swatch.swatch-guide { background: #38bdf8; }
          .position-legend-swatch.flow-solar { background: var(--wire-solar); }
          .position-legend-swatch.flow-grid { background: var(--wire-grid); }
          .position-legend-swatch.flow-green { background: var(--wire-battery); }
          .position-legend-swatch.flow-home { background: var(--wire-home); }
          .position-legend-swatch.flow-vehicle { background: var(--wire-vehicle); }
          .position-legend-swatch.flow-amber { background: var(--wire-heat); }
          .position-preview-shell {
            display: grid; grid-template-rows: auto minmax(0, 1fr);
            gap: 8px; min-height: 0; height: 100%;
          }
          .position-zoom-bar { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
          .position-zoom-label { min-width: 48px; text-align: center; font-size: 12px; font-weight: 700; }
          .position-zoom-hint { font-size: 11px; opacity: 0.65; }
          .position-preview-frame {
            border: 1px solid rgba(255,255,255,0.12); border-radius: 8px;
            overflow: hidden; background: #020617; width: 100%; height: 100%;
            min-height: min(60vh, 640px); display: flex;
          }
          .position-preview-svg {
            display: block; width: 100%; height: 100%;
            touch-action: none; user-select: none; cursor: grab;
          }
          .position-preview-svg.is-panning, .position-preview-svg.is-dragging { cursor: grabbing; }
          .position-preview-dim { fill: #020817; opacity: 0.42; }
          .position-preview-label, .position-preview-power, .position-preview-extra {
            fill: #f8fafc; font-size: 14px; font-weight: 700;
            text-anchor: middle;
            paint-order: stroke; stroke: rgba(2,6,23,0.8); stroke-width: 3px;
          }
          .position-preview-power.is-anchor-end { text-anchor: end; }
          .position-preview-extra.is-anchor-start { text-anchor: start; }
          .position-preview-flow { fill: none; stroke-width: 2.5; opacity: 0.9; }
          .position-preview-flow.flow-solar { stroke: var(--wire-solar); }
          .position-preview-flow.flow-grid { stroke: var(--wire-grid); }
          .position-preview-flow.flow-green { stroke: var(--wire-battery); }
          .position-preview-flow.flow-home { stroke: var(--wire-home); }
          .position-preview-flow.flow-vehicle { stroke: var(--wire-vehicle); }
          .position-preview-flow.flow-amber { stroke: var(--wire-heat); }
          .position-node-handle { fill: #facc15; stroke: #0f172a; stroke-width: 2; }
          .position-path-handle { fill: #f87171; stroke: #0f172a; stroke-width: 2; }
          .position-preview-guide {
            stroke: #7dd3fc;
            stroke-width: 2;
            stroke-linecap: round;
            pointer-events: none;
          }
          .position-guide-handle { fill: #38bdf8; stroke: #0f172a; stroke-width: 2; }
          .position-text-grip { fill: #a3e635; stroke: #0f172a; stroke-width: 2; }
          .position-numeric-details {
            border: 1px solid rgba(148,163,184,0.25); border-radius: 8px;
            padding: 4px 8px; overflow: auto; max-height: 22vh;
          }
          .position-numeric-details summary { cursor: pointer; font-size: 12px; opacity: 0.85; }
          .position-save-layout {
            border: 1px solid rgba(56,189,248,0.45);
            background: rgba(56,189,248,0.18); color: inherit;
            border-radius: 8px; padding: 10px 12px; cursor: pointer; font-weight: 700;
          }
        </style>
        <div class="position-editor-solo" data-position-editor-modal>
          <div class="position-editor-header">
            <div class="position-editor-kicker">${this._t('editor.position_modal_kicker', 'Scene positions')}</div>
            <div class="position-editor-title-row">
              <h3>${this._t('editor.position_modal_title', 'Edit visually')}</h3>
              <button type="button" class="position-close-button" data-close-position-editor>${this._t('editor.position_close_button', 'Close')}</button>
            </div>
          </div>
          <div class="position-editor-workspace">
            ${this._positionEditorControls({ modal: true })}
          </div>
        </div>
      `;
      this.shadowRoot.querySelectorAll('details[data-key]').forEach((d) => {
        if (openDetailKeys.has(d.dataset.key)) d.open = true;
      });
      this._bindPositionEditorDom();
      // HA sometimes mounts the preview after us — retry hide.
      requestAnimationFrame(() => this._setCardEditorPreviewHidden(true));
      setTimeout(() => this._setCardEditorPreviewHidden(true), 80);
      setTimeout(() => this._setCardEditorPreviewHidden(true), 250);
      this._lastRenderedHass = this._hass;
      this._pendingEditorRender = false;
    }

    _bindPositionEditorDom() {
      this.shadowRoot.querySelectorAll('button[data-close-position-editor]').forEach((button) => {
        button.addEventListener('click', () => {
          this._flushEditorUpdate();
          this._positionEditorOpen = false;
          this._setCardEditorPreviewHidden(false);
          this._render();
        });
      });

      this.shadowRoot.querySelectorAll('button[data-copy-positions]').forEach((button) => {
        button.addEventListener('click', () => {
          const target = button.dataset.positionTarget;
          const sourceSelect = button.parentElement?.querySelector('select[data-position-copy-source]');
          const source = sourceSelect?.value;
          if (!source || !target || source === target) return;
          this._copyScenePositions(source, target);
          this._render();
        });
      });

      this.shadowRoot.querySelectorAll('input[data-layer-toggle]').forEach((input) => {
        input.addEventListener('change', () => {
          this._ensureEditorLayerState();
          this._editorLayers[input.dataset.layerToggle] = !!input.checked;
          this._render();
        });
      });

      this.shadowRoot.querySelectorAll('input[data-path-layer]').forEach((input) => {
        input.addEventListener('change', () => {
          this._ensureEditorLayerState();
          const pathId = input.dataset.pathLayer;
          if (input.checked) this._editorVisiblePaths.add(pathId);
          else this._editorVisiblePaths.delete(pathId);
          if (input.checked) this._selectedPathId = pathId;
          this._render();
        });
      });

      this.shadowRoot.querySelectorAll('input[data-path-hub]').forEach((input) => {
        input.addEventListener('change', () => {
          const pathId = input.dataset.pathHub;
          if (!pathId) return;
          this._selectedPathId = pathId;
          this._setWireHubLinked(this._selectedPositionScene(), pathId, !!input.checked);
        });
      });

      this.shadowRoot.querySelectorAll('button[data-focus-path]').forEach((button) => {
        button.addEventListener('click', () => {
          this._ensureEditorLayerState();
          const pathId = button.dataset.focusPath;
          this._editorVisiblePaths = new Set([pathId]);
          this._selectedPathId = pathId;
          this._selectedPathPoint = null;
          this._editorLayers = { nodes: true, labels: false, guides: false };
          const points = this._pathPointsForEdit(this._selectedPositionScene(), pathId);
          if (points.length) {
            const xs = points.map((p) => p.x);
            const ys = points.map((p) => p.y);
            const minX = Math.min(...xs);
            const maxX = Math.max(...xs);
            const minY = Math.min(...ys);
            const maxY = Math.max(...ys);
            const pad = 48;
            const span = Math.max(maxX - minX + pad * 2, maxY - minY + pad * 2, 80);
            this._editorCamera = {
              scale: clamp(Math.min(600 / span, 460 / span), 1.2, 4),
              cx: (minX + maxX) / 2,
              cy: (minY + maxY) / 2
            };
          }
          this._render();
        });
      });

      this.shadowRoot.querySelectorAll('button[data-paths-none]').forEach((button) => {
        button.addEventListener('click', () => {
          this._ensureEditorLayerState();
          this._editorVisiblePaths = new Set();
          this._selectedPathId = '';
          this._selectedPathPoint = null;
          this._render();
        });
      });

      this.shadowRoot.querySelectorAll('button[data-paths-all]').forEach((button) => {
        button.addEventListener('click', () => {
          this._ensureEditorLayerState();
          this._editorVisiblePaths = new Set(this._positionWiringPathIds());
          this._render();
        });
      });

      this.shadowRoot.querySelectorAll('button[data-add-path-point]').forEach((button) => {
        button.addEventListener('click', () => {
          this._addPathPoint(this._selectedPositionScene());
        });
      });

      this.shadowRoot.querySelectorAll('button[data-remove-path-point]').forEach((button) => {
        button.addEventListener('click', () => {
          this._removePathPoint(this._selectedPositionScene());
        });
      });

      this.shadowRoot.querySelectorAll('button[data-save-layout]').forEach((button) => {
        button.addEventListener('click', () => {
          this._commitLayoutToEditor();
          button.textContent = 'Applied — click Update, then Done';
          setTimeout(() => {
            if (button.isConnected) button.textContent = 'Apply layout to card';
          }, 2500);
        });
      });

      this.shadowRoot.querySelectorAll('select[data-position-scene]').forEach((positionSceneSelect) => {
        positionSceneSelect.addEventListener('focus', () => {
          this._editingPath = 'position-scene';
        });
        positionSceneSelect.addEventListener('change', () => {
          this._flushEditorUpdate();
          this._positionSceneKey = positionSceneSelect.value;
          this._editingPath = '';
          this._render();
        });
        positionSceneSelect.addEventListener('blur', () => {
          this._editingPath = '';
        });
      });

      this.shadowRoot.querySelectorAll('svg[data-position-preview-svg]').forEach((positionPreviewSvg) => {
        positionPreviewSvg.addEventListener('pointerdown', (event) => this._beginPositionDrag(event));
        positionPreviewSvg.addEventListener('pointermove', (event) => this._movePositionDrag(event));
        positionPreviewSvg.addEventListener('pointerup', (event) => this._endPositionDrag(event));
        positionPreviewSvg.addEventListener('pointercancel', (event) => this._endPositionDrag(event));
        positionPreviewSvg.addEventListener('wheel', (event) => {
          event.preventDefault();
          const factor = event.deltaY < 0 ? 1.12 : 1 / 1.12;
          this._zoomEditorAt(event.clientX, event.clientY, factor);
        }, { passive: false });
      });

      this.shadowRoot.querySelectorAll('button[data-zoom-in]').forEach((button) => {
        button.addEventListener('click', () => {
          const svg = this.shadowRoot.querySelector('svg[data-position-preview-svg]');
          const rect = svg?.getBoundingClientRect();
          if (!rect) return;
          this._zoomEditorAt(rect.left + rect.width / 2, rect.top + rect.height / 2, 1.2);
        });
      });
      this.shadowRoot.querySelectorAll('button[data-zoom-out]').forEach((button) => {
        button.addEventListener('click', () => {
          const svg = this.shadowRoot.querySelector('svg[data-position-preview-svg]');
          const rect = svg?.getBoundingClientRect();
          if (!rect) return;
          this._zoomEditorAt(rect.left + rect.width / 2, rect.top + rect.height / 2, 1 / 1.2);
        });
      });
      this.shadowRoot.querySelectorAll('button[data-zoom-reset]').forEach((button) => {
        button.addEventListener('click', () => this._resetEditorCamera());
      });

      this.shadowRoot.querySelectorAll('input[data-position-path]').forEach((el) => {
        const path = el.dataset.positionPath;
        el.addEventListener('focus', () => {
          this._editingPath = `position:${path}`;
        });
        el.addEventListener('input', () => {
          const change = {
            componentKey: el.dataset.positionComponent,
            attr: el.dataset.positionAttr,
            value: safeNum(el.value, 0)
          };
          const changes = this._positionLinkedChanges(
            el.dataset.positionSceneKey,
            change.componentKey,
            change.attr,
            change.value
          );
          this._queueScenePositionChanges(el.dataset.positionSceneKey, changes);
          this._updatePositionPreviewDom(el.dataset.positionSceneKey, changes);
        });
        el.addEventListener('blur', () => {
          this._editingPath = '';
          this._flushEditorUpdate();
        });
      });
    }

    _positionGroupTitle(group) {
      const key = POSITION_EDITOR_GROUP_I18N_KEYS[group.node];
      const base = key ? this._t(key, group.title) : group.title;
      if (group.node === 'ev') return String(this._config.ev_label || base || 'Car');
      if (group.node === 'ev2') return String(this._config.ev2_label || `${base} 2`);
      return base;
    }

    _positionGroupForComponent(componentKey) {
      return POSITION_EDITOR_GROUPS.find((group) => (
        group.label === componentKey ||
        group.power === componentKey ||
        group.guide === componentKey ||
        group.arrow === componentKey ||
        group.pct === componentKey
      ));
    }

    _positionCompactExtras(group, powerPoint) {
      if (!group.arrow && !group.pct) return [];
      const extras = [];
      if (group.arrow) {
        extras.push({
          key: group.arrow,
          x: powerPoint.x + COMPACT_VALUE_ROW.arrowOffsetX,
          y: powerPoint.y,
          sample: '↓'
        });
      }
      if (group.pct) {
        extras.push({
          key: group.pct,
          x: powerPoint.x + COMPACT_VALUE_ROW.percentOffsetX,
          y: powerPoint.y,
          sample: '87%'
        });
      }
      return extras;
    }

    // Horizontal moves shift text and guide together and keep their offsets,
    // so a sideways guide (heat pump) or an offset value row stays intact.
    _positionHorizontalMembers(group) {
      return [
        { componentKey: group.label, attr: 'x' },
        { componentKey: group.power, attr: 'x' },
        { componentKey: group.guide, attr: 'x1' },
        { componentKey: group.guide, attr: 'x2' }
      ];
    }

    _positionTextDragValues(sceneKey, group) {
      const powerX = this._positionValue(sceneKey, group.power, 'x');
      const powerY = this._positionValue(sceneKey, group.power, 'y');
      const values = [
        ...this._positionHorizontalMembers(group).map((member) => ({
          ...member,
          value: this._positionValue(sceneKey, member.componentKey, member.attr)
        })),
        { componentKey: group.label, attr: 'y', value: this._positionValue(sceneKey, group.label, 'y') },
        { componentKey: group.power, attr: 'y', value: powerY }
      ];
      // Keep % / arrow locked to the kW row while the whole block moves.
      if (group.arrow) {
        values.push(
          { componentKey: group.arrow, attr: 'x', value: powerX + COMPACT_VALUE_ROW.arrowOffsetX },
          { componentKey: group.arrow, attr: 'y', value: powerY }
        );
      }
      if (group.pct) {
        values.push(
          { componentKey: group.pct, attr: 'x', value: powerX + COMPACT_VALUE_ROW.percentOffsetX },
          { componentKey: group.pct, attr: 'y', value: powerY }
        );
      }
      return values;
    }

    _positionSingleTextDragValues(sceneKey, componentKey) {
      const group = this._positionGroupForComponent(componentKey);
      if (group && componentKey === group.power && (group.arrow || group.pct)) {
        const powerX = this._positionValue(sceneKey, group.power, 'x');
        const powerY = this._positionValue(sceneKey, group.power, 'y');
        const values = [
          { componentKey: group.power, attr: 'x', value: powerX },
          { componentKey: group.power, attr: 'y', value: powerY }
        ];
        if (group.arrow) {
          values.push(
            { componentKey: group.arrow, attr: 'x', value: powerX + COMPACT_VALUE_ROW.arrowOffsetX },
            { componentKey: group.arrow, attr: 'y', value: powerY }
          );
        }
        if (group.pct) {
          values.push(
            { componentKey: group.pct, attr: 'x', value: powerX + COMPACT_VALUE_ROW.percentOffsetX },
            { componentKey: group.pct, attr: 'y', value: powerY }
          );
        }
        return values;
      }
      return [
        { componentKey, attr: 'x', value: this._positionValue(sceneKey, componentKey, 'x') },
        { componentKey, attr: 'y', value: this._positionValue(sceneKey, componentKey, 'y') }
      ];
    }

    _positionGuideDragValues(sceneKey, componentKey, endpoint) {
      return [
        { componentKey, attr: `x${endpoint}`, value: this._positionValue(sceneKey, componentKey, `x${endpoint}`) },
        { componentKey, attr: `y${endpoint}`, value: this._positionValue(sceneKey, componentKey, `y${endpoint}`) }
      ];
    }

    _pathAttachmentForIndexes(sceneKey, pathId, indexes) {
      const profile = this._positionPathProfile(sceneKey);
      const configKey = FLOW_PATH_KEYS[pathId];
      const d = profile[pathId] || DEFAULT_CONFIG.paths[configKey] || '';
      if (!d) return null;
      const parsed = parsePathHandles(d);
      const valid = indexes.filter((index) => parsed.handles[index]);
      if (!valid.length) return null;
      return {
        pathId,
        tokens: parsed.tokens.map((token) => ({ ...token })),
        handles: parsed.handles,
        indexes: valid,
        starts: valid.map((index) => ({
          x: parsed.handles[index].x,
          y: parsed.handles[index].y
        }))
      };
    }

    // Inverter owns point 0 only on hub-linked wires.
    _pathHubEndAttachments(sceneKey) {
      return WIRING_PATH_IDS
        .filter((pathId) => this._wireHubLinked(pathId))
        .map((pathId) => this._pathAttachmentForIndexes(sceneKey, pathId, [0]))
        .filter(Boolean);
    }

    // Device nodes own the last point on their wire.
    _pathDeviceEndAttachments(sceneKey, nodeKey) {
      const attached = [];
      Object.entries(WIRING_PATH_DEVICE).forEach(([pathId, deviceKey]) => {
        if (deviceKey !== nodeKey) return;
        const profile = this._positionPathProfile(sceneKey);
        const configKey = FLOW_PATH_KEYS[pathId];
        const d = profile[pathId] || DEFAULT_CONFIG.paths[configKey] || '';
        const count = d ? parsePathHandles(d).handles.length : 0;
        if (count < 1) return;
        const item = this._pathAttachmentForIndexes(sceneKey, pathId, [count - 1]);
        if (item) attached.push(item);
      });
      return attached;
    }

    _pathPointsNearOrigin(sceneKey, origin, radius = 40) {
      const profile = this._positionPathProfile(sceneKey);
      const attached = [];
      WIRING_PATH_IDS.forEach((pathId) => {
        const configKey = FLOW_PATH_KEYS[pathId];
        const d = profile[pathId] || DEFAULT_CONFIG.paths[configKey] || '';
        if (!d) return;
        const parsed = parsePathHandles(d);
        const indexes = [];
        parsed.handles.forEach((handle, index) => {
          if (Math.hypot(handle.x - origin.x, handle.y - origin.y) <= radius) {
            indexes.push(index);
          }
        });
        if (!indexes.length) return;
        const item = this._pathAttachmentForIndexes(sceneKey, pathId, indexes);
        if (item) attached.push(item);
      });
      return attached;
    }

    _positionLinkedChanges(sceneKey, componentKey, attr, value) {
      const group = this._positionGroupForComponent(componentKey);
      if (['x', 'x1', 'x2'].includes(attr) && group) {
        const delta = safeNum(value, 0) - this._positionValue(sceneKey, componentKey, attr);
        return this._positionHorizontalMembers(group).map((member) => ({
          ...member,
          value: this._positionValue(sceneKey, member.componentKey, member.attr) + delta
        }));
      }
      return [{ componentKey, attr, value }];
    }

    _applyScenePositionChanges(sceneKey, changes, emit = true) {
      const nextMap = { ...(this._config.scene_component_map || {}) };
      const patchComponent = (target, componentKey, attr, value) => {
        const component = { ...(target[componentKey] || {}) };
        component[attr] = Number(safeNum(value, 0).toFixed(2));
        target[componentKey] = component;
      };
      const shared = { ...(nextMap['*'] || {}) };
      const scene = { ...(nextMap[sceneKey] || {}) };
      changes.forEach(({ componentKey, attr, value }) => {
        patchComponent(scene, componentKey, attr, value);
        patchComponent(shared, componentKey, attr, value);
        // Stamp onto every known scene so charging/night don't keep stale offsets.
        Object.keys(nextMap).forEach((key) => {
          if (key === '*' || key === 'default' || key === sceneKey) return;
          const other = { ...(nextMap[key] || {}) };
          patchComponent(other, componentKey, attr, value);
          nextMap[key] = other;
        });
      });
      nextMap[sceneKey] = scene;
      nextMap['*'] = shared;
      this._applyEditorValue('scene_component_map', nextMap);
      if (emit) this._emitConfig();
    }

    // Copy every label / power / guide coordinate from srcSceneKey onto
    // dstSceneKey. Reads the FULLY MERGED source map (defaults + user
    // overrides) so even a never-customised source still produces a copy.
    _copyScenePositions(srcSceneKey, dstSceneKey) {
      if (!srcSceneKey || !dstSceneKey || srcSceneKey === dstSceneKey) return;
      const fullMap = this._sceneFlowComponentMap();
      const srcScene = fullMap[srcSceneKey];
      if (!srcScene) return;
      const changes = [];
      Object.keys(srcScene).forEach((componentKey) => {
        const component = srcScene[componentKey] || {};
        Object.keys(component).forEach((attr) => {
          changes.push({ componentKey, attr, value: component[attr] });
        });
      });
      if (changes.length === 0) return;
      this._applyScenePositionChanges(dstSceneKey, changes, true);
    }

    _updateSceneComponentPosition(sceneKey, componentKey, attr, value, emit = true) {
      const nextMap = { ...(this._config.scene_component_map || {}) };
      const scene = { ...(nextMap[sceneKey] || {}) };
      const component = { ...(scene[componentKey] || {}) };
      component[attr] = Number(safeNum(value, 0).toFixed(2));
      scene[componentKey] = component;
      nextMap[sceneKey] = scene;
      this._applyEditorValue('scene_component_map', nextMap);
      if (emit) this._emitConfig();
    }

    _queueScenePositionChanges(sceneKey, changes) {
      this._applyScenePositionChanges(sceneKey, changes, false);
      if (this._pendingEditorUpdate) clearTimeout(this._pendingEditorUpdate);
      this._pendingEditorUpdate = setTimeout(() => {
        this._pendingEditorUpdate = null;
        this._emitConfig();
      }, EDITOR_UPDATE_DEBOUNCE_MS);
    }

    _setPreviewAttrs(svg, selector, attrs) {
      const el = svg?.querySelector(selector);
      if (!el) return;
      Object.entries(attrs).forEach(([attr, value]) => {
        el.setAttribute(attr, Number(safeNum(value, 0).toFixed(2)));
      });
    }

    _updatePositionPreviewGroupDom(svg, sceneKey, group) {
      const origin = this._positionNodeOrigin(group, sceneKey);
      const { guideStart, guideEnd, label, power, textCenter } = this._positionPreviewGeometry(sceneKey, group);
      this._setPreviewAttrs(svg, `[data-position-preview-group="${group.node}"] .position-node-handle`, { cx: origin.x, cy: origin.y });
      this._setPreviewAttrs(svg, `[data-preview-component="${group.label}"]`, label);
      this._setPreviewAttrs(svg, `[data-preview-component="${group.power}"]`, power);
      this._positionCompactExtras(group, power).forEach((extra) => {
        this._setPreviewAttrs(svg, `[data-preview-component="${extra.key}"]`, { x: extra.x, y: extra.y });
      });
      this._setPreviewAttrs(svg, `[data-preview-component="${group.guide}"]`, {
        x1: guideStart.x,
        y1: guideStart.y,
        x2: guideEnd.x,
        y2: guideEnd.y
      });
      this._setPreviewAttrs(svg, `[data-preview-text-grip="${group.label}"]`, { cx: textCenter.x, cy: textCenter.y });
      this._setPreviewAttrs(svg, `[data-position-component="${group.guide}"][data-position-endpoint="1"]`, { cx: guideStart.x, cy: guideStart.y });
      this._setPreviewAttrs(svg, `[data-position-component="${group.guide}"][data-position-endpoint="2"]`, { cx: guideEnd.x, cy: guideEnd.y });
    }

    _updatePositionPreviewInputs(sceneKey, changes) {
      const root = this._posRoot();
      changes.forEach(({ componentKey, attr, value }) => {
        const input = root.querySelector(
          `input[data-position-scene-key="${sceneKey}"][data-position-component="${componentKey}"][data-position-attr="${attr}"]`
        );
        if (input && input !== root.activeElement) input.value = Number(safeNum(value, 0).toFixed(2));
      });
    }

    _updatePositionPreviewDom(sceneKey, changes) {
      const svg = this._posRoot().querySelector('svg[data-position-preview-svg]');
      if (!svg) return;
      const groups = new Set();
      changes.forEach(({ componentKey }) => {
        const group = this._positionGroupForComponent(componentKey);
        if (group) groups.add(group);
      });
      groups.forEach((group) => this._updatePositionPreviewGroupDom(svg, sceneKey, group));
      this._updatePositionPreviewInputs(sceneKey, changes);
    }

    _positionPointerPoint(event, svg) {
      const rect = svg.getBoundingClientRect();
      const vb = svg.viewBox && svg.viewBox.baseVal
        ? svg.viewBox.baseVal
        : { x: 0, y: 0, width: 600, height: 460 };
      const scale = Math.min(rect.width / vb.width, rect.height / vb.height) || 1;
      const ox = rect.left + (rect.width - vb.width * scale) / 2;
      const oy = rect.top + (rect.height - vb.height * scale) / 2;
      return {
        x: vb.x + ((event.clientX - ox) / scale),
        y: vb.y + ((event.clientY - oy) / scale)
      };
    }

    _beginPositionDrag(event) {
      const svg = event.target.closest?.('svg[data-position-preview-svg]');
      if (!svg) return;
      const handle = event.target.closest?.('[data-drag-kind]');
      // Empty-space drag pans the camera (handles still take priority).
      if (!handle) {
        if (event.button != null && event.button !== 0) return;
        event.preventDefault();
        svg.setPointerCapture?.(event.pointerId);
        const cam = this._ensureEditorCamera();
        this._positionDrag = {
          kind: 'pan',
          handle: svg,
          sceneKey: this._selectedPositionScene(),
          startClient: { x: event.clientX, y: event.clientY },
          cameraStart: { scale: cam.scale, cx: cam.cx, cy: cam.cy },
          values: [{ componentKey: '__pan__', attr: 'x', value: 0 }]
        };
        this._editingPath = 'position-drag:pan';
        svg.classList.add('is-dragging', 'is-panning');
        return;
      }
      event.preventDefault();
      handle.setPointerCapture?.(event.pointerId);
      const sceneKey = handle.dataset.positionSceneKey || this._selectedPositionScene();
      const start = this._positionPointerPoint(event, svg);
      const kind = handle.dataset.dragKind;
      const drag = {
        kind,
        handle,
        sceneKey,
        start,
        values: []
      };

      if (kind === 'text') {
        const group = this._positionGroupForComponent(handle.dataset.positionLabelComponent);
        if (group) drag.values = this._positionTextDragValues(sceneKey, group);
      } else if (kind === 'label') {
        const componentKey = handle.dataset.positionLabelComponent;
        if (componentKey) drag.values = this._positionSingleTextDragValues(sceneKey, componentKey);
      } else if (kind === 'power') {
        const componentKey = handle.dataset.positionPowerComponent;
        if (componentKey) drag.values = this._positionSingleTextDragValues(sceneKey, componentKey);
      } else if (kind === 'guide') {
        const componentKey = handle.dataset.positionComponent;
        const endpoint = handle.dataset.positionEndpoint === '2' ? '2' : '1';
        drag.values = this._positionGuideDragValues(sceneKey, componentKey, endpoint);
      } else if (kind === 'node') {
        const nodeKey = handle.dataset.positionNode;
        if (!nodeKey || !NODE_GROUP_IDS[nodeKey]) return;
        const origin = resolveNodeOrigin(this._config, nodeKey, sceneKey);
        drag.nodeKey = nodeKey;
        drag.origin = { ...origin };
        if (nodeKey === 'inverter') {
          drag.attachedPaths = this._pathHubEndAttachments(sceneKey);
        } else if (WIRING_PATH_DEVICE && Object.values(WIRING_PATH_DEVICE).includes(nodeKey)) {
          drag.attachedPaths = this._pathDeviceEndAttachments(sceneKey, nodeKey);
        } else {
          drag.attachedPaths = this._pathPointsNearOrigin(sceneKey, origin, 40);
        }
        drag.values = [{ componentKey: '__node__', attr: 'x', value: origin.x }];
      } else if (kind === 'path') {
        const pathId = handle.dataset.positionPathId;
        const pointIndex = Number(handle.dataset.positionPathPoint);
        const profile = this._positionPathProfile(sceneKey);
        const configKey = FLOW_PATH_KEYS[pathId];
        const d = profile[pathId] || DEFAULT_CONFIG.paths[configKey] || '';
        const parsed = parsePathHandles(d);
        const point = parsed.handles[pointIndex];
        if (!point) return;
        this._selectedPathId = pathId;
        this._selectedPathPoint = pointIndex;
        drag.pathId = pathId;
        drag.pointIndex = pointIndex;
        drag.pathTokens = parsed.tokens;
        drag.pathHandles = parsed.handles;
        drag.origin = { x: point.x, y: point.y };
        drag.values = [{ componentKey: '__path__', attr: 'x', value: point.x }];
      }

      if (!drag.values.length) return;
      this._positionDrag = drag;
      this._editingPath = `position-drag:${sceneKey}:${kind}`;
      svg.classList.add('is-dragging');
    }

    _pathPointsForEdit(sceneKey, pathId) {
      const profile = this._positionPathProfile(sceneKey);
      const configKey = FLOW_PATH_KEYS[pathId];
      const d = profile[pathId] || DEFAULT_CONFIG.paths[configKey] || '';
      return parsePathHandles(d).handles.map((handle) => ({ x: handle.x, y: handle.y }));
    }

    _addPathPoint(sceneKey) {
      const pathId = this._selectedPathId;
      if (!pathId) return;
      const points = this._pathPointsForEdit(sceneKey, pathId);
      if (points.length < 1) return;
      const index = (this._selectedPathPoint == null) ? points.length - 1 : this._selectedPathPoint;
      const a = points[index];
      const b = points[index + 1] || { x: a.x + 24, y: a.y + 24 };
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      points.splice(index + 1, 0, mid);
      this._queueScenePathD(sceneKey, pathId, rebuildPolylineD(points));
      this._selectedPathPoint = index + 1;
      this._editorVisiblePaths.add(pathId);
      this._render();
    }

    _removePathPoint(sceneKey) {
      const pathId = this._selectedPathId;
      if (!pathId || this._selectedPathPoint == null) return;
      const points = this._pathPointsForEdit(sceneKey, pathId);
      if (points.length <= 2) return;
      const index = this._selectedPathPoint;
      // Keep point 0 while hub-linked — untick “hub” to detach from the inverter.
      if (this._wireHubLinked(pathId) && index === 0) return;
      points.splice(index, 1);
      this._queueScenePathD(sceneKey, pathId, rebuildPolylineD(points));
      this._selectedPathPoint = Math.max(0, Math.min(index, points.length - 1));
      this._render();
    }

    _queueSceneNodeOrigin(sceneKey, nodeKey, x, y) {
      const nextMap = { ...(this._config.scene_node_map || {}) };
      const point = {
        x: Number(safeNum(x, 0).toFixed(2)),
        y: Number(safeNum(y, 0).toFixed(2))
      };
      const scene = { ...(nextMap[sceneKey] || {}) };
      scene[nodeKey] = point;
      nextMap[sceneKey] = scene;
      // Shared layout so day/night/weather scenes all pick up the same moves.
      nextMap['*'] = { ...(nextMap['*'] || {}), [nodeKey]: point };
      Object.keys(nextMap).forEach((key) => {
        if (key === '*' || key === 'default' || key === sceneKey) return;
        nextMap[key] = { ...(nextMap[key] || {}), [nodeKey]: point };
      });
      this._applyEditorValue('scene_node_map', nextMap);
      if (this._pendingEditorUpdate) clearTimeout(this._pendingEditorUpdate);
      this._pendingEditorUpdate = setTimeout(() => {
        this._pendingEditorUpdate = null;
        this._emitConfig();
      }, EDITOR_UPDATE_DEBOUNCE_MS);
    }

    _queueScenePathUpdates(sceneKey, pathUpdates) {
      const nextMap = { ...(this._config.scene_path_map || {}) };
      const scene = { ...(nextMap[sceneKey] || {}), ...pathUpdates };
      nextMap[sceneKey] = scene;
      nextMap['*'] = { ...(nextMap['*'] || {}), ...pathUpdates };
      this._applyEditorValue('scene_path_map', nextMap);
      // Keep legacy global paths in sync so the live card cannot fall back to
      // the old colour-sketch geometry after save.
      const syncedPaths = {
        ...(this._config.paths || {}),
        ...pathsConfigFromSceneMap(nextMap)
      };
      Object.entries(pathUpdates).forEach(([pathId, d]) => {
        const configKey = FLOW_PATH_KEYS[pathId];
        if (configKey) syncedPaths[configKey] = d;
      });
      this._applyEditorValue('paths', syncedPaths);
      if (this._pendingEditorUpdate) clearTimeout(this._pendingEditorUpdate);
      this._pendingEditorUpdate = setTimeout(() => {
        this._pendingEditorUpdate = null;
        this._emitConfig();
      }, EDITOR_UPDATE_DEBOUNCE_MS);
    }

    _queueScenePathD(sceneKey, pathId, d) {
      this._queueScenePathUpdates(sceneKey, { [pathId]: d });
    }

    _syncPathHandleDom(svg, pathId, handles) {
      svg.querySelectorAll(`[data-position-path-id="${pathId}"]`).forEach((group) => {
        const index = Number(group.dataset.positionPathPoint);
        const handle = handles[index];
        if (!handle) return;
        group.querySelectorAll('circle').forEach((circle) => {
          circle.setAttribute('cx', String(Number(handle.x.toFixed(2))));
          circle.setAttribute('cy', String(Number(handle.y.toFixed(2))));
        });
      });
    }

    _movePositionDrag(event) {
      if (!this._positionDrag) return;
      const svg = this._posRoot().querySelector('svg[data-position-preview-svg]');
      if (!svg) return;
      event.preventDefault();
      const kind = this._positionDrag.kind;

      if (kind === 'pan') {
        const cam = this._ensureEditorCamera();
        const rect = svg.getBoundingClientRect();
        const vb = this._editorViewBoxRect();
        const scaleX = vb.width / Math.max(1, rect.width);
        const scaleY = vb.height / Math.max(1, rect.height);
        const dx = (event.clientX - this._positionDrag.startClient.x) * scaleX;
        const dy = (event.clientY - this._positionDrag.startClient.y) * scaleY;
        cam.cx = clamp(this._positionDrag.cameraStart.cx - dx, 0, 600);
        cam.cy = clamp(this._positionDrag.cameraStart.cy - dy, 0, 460);
        this._applyEditorCamera();
        return;
      }

      const point = this._positionPointerPoint(event, svg);
      const dx = point.x - this._positionDrag.start.x;
      const dy = point.y - this._positionDrag.start.y;
      const sceneKey = this._positionDrag.sceneKey;

      if (kind === 'node') {
        const clamped = clampViewBox(
          this._positionDrag.origin.x + dx,
          this._positionDrag.origin.y + dy
        );
        const nextX = clamped.x;
        const nextY = clamped.y;
        this._queueSceneNodeOrigin(sceneKey, this._positionDrag.nodeKey, nextX, nextY);
        const group = POSITION_EDITOR_GROUPS.find((item) => item.node === this._positionDrag.nodeKey);
        if (group) this._updatePositionPreviewGroupDom(svg, sceneKey, group);
        if (this._positionDrag.nodeKey === 'inverter') {
          this._setPreviewAttrs(svg, '[data-position-preview-group="inverter"] .position-node-handle', { cx: nextX, cy: nextY });
          this._setPreviewAttrs(svg, '[data-position-preview-group="inverter"] .position-node-caption', { x: nextX, y: nextY - 16 });
        }
        const hpIcon = svg.querySelector('.position-preview-heat-pump-icon');
        if (hpIcon && this._positionDrag.nodeKey === 'heat-pump') {
          hpIcon.setAttribute('x', String(Number((nextX - 35).toFixed(2))));
          hpIcon.setAttribute('y', String(Number((nextY - 54).toFixed(2))));
        }
        // Keep nearby flow endpoints glued to the node while it moves.
        if (this._positionDrag.attachedPaths?.length) {
          const pathUpdates = {};
          this._positionDrag.attachedPaths.forEach((attached) => {
            attached.indexes.forEach((index, i) => {
              const handlePoint = attached.handles[index];
              const start = attached.starts[i];
              handlePoint.x = start.x + dx;
              handlePoint.y = start.y + dy;
              attached.tokens[handlePoint.xIndex].value = handlePoint.x;
              attached.tokens[handlePoint.yIndex].value = handlePoint.y;
            });
            const nextD = serializePathTokens(attached.tokens);
            pathUpdates[attached.pathId] = nextD;
            const pathEl = svg.querySelector(`[data-preview-path="${attached.pathId}"]`);
            if (pathEl) pathEl.setAttribute('d', nextD);
            this._syncPathHandleDom(svg, attached.pathId, attached.handles);
          });
          this._queueScenePathUpdates(sceneKey, pathUpdates);
        }
        return;
      }

      if (kind === 'path') {
        const handlePoint = this._positionDrag.pathHandles[this._positionDrag.pointIndex];
        const nextX = this._positionDrag.origin.x + dx;
        const nextY = this._positionDrag.origin.y + dy;
        this._positionDrag.pathTokens[handlePoint.xIndex].value = nextX;
        this._positionDrag.pathTokens[handlePoint.yIndex].value = nextY;
        handlePoint.x = nextX;
        handlePoint.y = nextY;
        const nextD = serializePathTokens(this._positionDrag.pathTokens);
        this._queueScenePathD(sceneKey, this._positionDrag.pathId, nextD);
        const pathEl = svg.querySelector(`[data-preview-path="${this._positionDrag.pathId}"]`);
        if (pathEl) pathEl.setAttribute('d', nextD);
        this._positionDrag.handle.querySelectorAll?.('circle')?.forEach((circle) => {
          circle.setAttribute('cx', String(Number(nextX.toFixed(2))));
          circle.setAttribute('cy', String(Number(nextY.toFixed(2))));
        });
        if (!this._positionDrag.handle.querySelectorAll) {
          this._positionDrag.handle.setAttribute('cx', String(Number(nextX.toFixed(2))));
          this._positionDrag.handle.setAttribute('cy', String(Number(nextY.toFixed(2))));
        }
        return;
      }

      const changes = this._positionDrag.values.map(({ componentKey, attr, value }) => ({
        componentKey,
        attr,
        value: value + (attr.startsWith('x') ? dx : dy)
      }));
      this._queueScenePositionChanges(sceneKey, changes);
      this._updatePositionPreviewDom(sceneKey, changes);
    }

    _endPositionDrag(event) {
      if (!this._positionDrag) return;
      const svg = this._posRoot().querySelector('svg[data-position-preview-svg]');
      this._positionDrag.handle?.releasePointerCapture?.(event.pointerId);
      svg?.classList.remove('is-panning');
      this._positionDrag = null;
      this._editingPath = '';
      svg?.classList.remove('is-dragging');
      this._flushEditorUpdate();
      this._emitConfig();
    }

    _waterTankOverlayIds() {
      return ['water-tank', 'water-tank-shell'];
    }

    _findWaterTankOverlay(preferId = 'water-tank') {
      const overlays = Array.isArray(this._config?.scene_overlays) ? this._config.scene_overlays : [];
      return overlays.find((o) => String(o?.id || '') === preferId)
        || overlays.find((o) => String(o?.id || '').includes('water-tank'))
        || null;
    }

    _waterTankEditorBlock(cfg, sensorIds) {
      const fill = this._findWaterTankOverlay('water-tank') || {};
      const shell = this._findWaterTankOverlay('water-tank-shell') || {};
      const box = {
        x: safeNum(fill.x != null ? fill.x : shell.x, -131.43),
        y: safeNum(fill.y != null ? fill.y : shell.y, 5.74),
        width: safeNum(fill.width != null ? fill.width : shell.width, 734.82),
        height: safeNum(fill.height != null ? fill.height : shell.height, 413.39)
      };
      const entity = String(fill.entity || '');
      const litresEntity = String(fill.tap_action?.entity || '');
      const hasTank = cfg.layout_extras === true && !!(fill.id || shell.id || (cfg.scene_overlays || []).length);
      const options = sensorIds.map((id) =>
        `<option value="${this._escapeHtml(id)}"${id === entity ? ' selected' : ''}>${this._escapeHtml(id)}</option>`
      ).join('');
      const litresOptions = sensorIds.map((id) =>
        `<option value="${this._escapeHtml(id)}"${id === litresEntity ? ' selected' : ''}>${this._escapeHtml(id)}</option>`
      ).join('');
      return `
            <details class="collapsible" data-key="water-tank" style="margin-top:10px"${hasTank ? ' open' : ''}>
              <summary>Water tank overlay</summary>
              <div class="grid" style="margin-top:6px">
                <label>Level sensor</label>
                <select data-water-tank-field="entity">
                  <option value="">-- select sensor --</option>
                  ${options}
                </select>
                <label>Tap → more-info entity</label>
                <select data-water-tank-field="litres_entity">
                  <option value="">-- select sensor --</option>
                  ${litresOptions}
                </select>
                <label>X</label>
                <input type="number" step="0.1" data-water-tank-field="x" value="${box.x}">
                <label>Y</label>
                <input type="number" step="0.1" data-water-tank-field="y" value="${box.y}">
                <label>Width</label>
                <input type="number" step="0.1" min="1" data-water-tank-field="width" value="${box.width}">
                <label>Height</label>
                <input type="number" step="0.1" min="1" data-water-tank-field="height" value="${box.height}">
                <span class="hint">Moves the shell and fill together. Copy the tank pictures to /local/community/tesla-style-energy-flow/overlays/ and pick your own level sensor. Nothing is created until you change a field.</span>
              </div>
            </details>`;
    }

    _updateWaterTankField(field, value) {
      if (this._config.layout_extras !== true) {
        stripIgnoredLayoutExtras(this._config);
        this._config.layout_extras = true;
      }
      const overlays = Array.isArray(this._config.scene_overlays)
        ? this._config.scene_overlays.map((o) => ({ ...o }))
        : [];
      const ensureOverlay = (id, base = {}) => {
        let idx = overlays.findIndex((o) => String(o?.id || '') === id);
        if (idx < 0) {
          overlays.push({ id, mode: 'frames', ...base });
          idx = overlays.length - 1;
        }
        return idx;
      };
      const defaultBox = {
        x: 24,
        y: 286,
        width: 38,
        height: 64,
        preserve_aspect_ratio: 'xMidYMid meet'
      };
      const fillIdx = ensureOverlay('water-tank', {
        ...defaultBox,
        entity: '',
        frames: [
          { max: 12, image: `${TANK_OVERLAY_BASE}/water_tank_empty.png` },
          { max: 37, image: `${TANK_OVERLAY_BASE}/water_tank_25.png` },
          { max: 74, image: `${TANK_OVERLAY_BASE}/water_tank_50.png` },
          { max: 100, image: `${TANK_OVERLAY_BASE}/water_tank_100.png` }
        ],
        tap_action: { action: 'more-info', entity: '' },
        double_tap_action: {
          action: 'navigate',
          navigation_path: '/history'
        }
      });
      const shellIdx = ensureOverlay('water-tank-shell', {
        ...defaultBox,
        image: `${TANK_OVERLAY_BASE}/water_tank_empty.png`
      });
      const fill = overlays[fillIdx];
      const shell = overlays[shellIdx];
      if (['x', 'y', 'width', 'height'].includes(field)) {
        const num = safeNum(value, fill[field] ?? defaultBox[field]);
        fill[field] = num;
        shell[field] = num;
      } else if (field === 'entity') {
        fill.entity = String(value || '');
        if (fill.double_tap_action) {
          fill.double_tap_action = {
            ...fill.double_tap_action,
            navigation_path: `/history?entity_id=${encodeURIComponent(fill.entity)}`
          };
        }
      } else if (field === 'litres_entity') {
        fill.tap_action = {
          ...(fill.tap_action || {}),
          action: 'more-info',
          entity: String(value || '')
        };
      }
      // Keep shell under fill.
      const ordered = overlays.filter((o) => !this._waterTankOverlayIds().includes(String(o?.id || '')));
      ordered.push(shell, fill);
      const next = { ...this._config, scene_overlays: ordered, layout_extras: true };
      this._config = normalizeCardConfig(deepMerge(DEFAULT_CONFIG, next), next);
      this._configSignature = JSON.stringify(this._config);
      this._emitConfig();
    }

    _render() {
      // Preserve open state of <details> elements across re-renders.
      // Config, locale and entity option changes can still rebuild the editor.
      const openDetailKeys = new Set();
      this.shadowRoot.querySelectorAll('details[data-key]').forEach((d) => {
        if (d.open) openDetailKeys.add(d.dataset.key);
      });

      // Edit Visually takes the whole config column and hides HA's live preview.
      this._setCardEditorPreviewHidden(!!this._positionEditorOpen);
      if (this._positionEditorOpen) {
        this._renderPositionEditorOnly(openDetailKeys);
        return;
      }

      const sensorIds = this._entityIdsByDomain('sensor');
      const switchIds = this._entityIdsByDomain('switch');
      const presenceIds = this._entityIdsByDomains(['binary_sensor', 'device_tracker', 'person', 'input_boolean']);
      const weatherIds = this._entityIdsByDomain('weather');
      const sunIds = this._entityIdsByDomain('sun');
      const cfg = this._config;
      const b = cfg.background_map || {};
      // Filtered lists for common field types — reduces long dropdowns to plausible matches.
      const powerIds = (path) => this._sensorIdsByUnitOrClass(['mW', 'W', 'kW', 'MW'], ['power'], String(this._getByPath(path) || ''));
      const pctIds = (path) => this._sensorIdsByUnitOrClass(['%'], ['battery'], String(this._getByPath(path) || ''));
      const voltIds = (path) => this._sensorIdsByUnitOrClass(['V'], ['voltage'], String(this._getByPath(path) || ''));
      const ampIds = (path) => this._sensorIdsByUnitOrClass(['A'], ['current'], String(this._getByPath(path) || ''));

      this.shadowRoot.innerHTML = `
        <style>
          :host { display: block; ${wireColorVars(this._config)}; }
          .wrap {
            position: relative;
            padding: 12px;
            display: grid;
            gap: 12px;
          }
          .hint b { font-weight: 700; }
          .block {
            border: 1px solid rgba(255,255,255,0.08);
            border-radius: 10px;
            padding: 10px;
            display: grid;
            gap: 8px;
          }
          h4 {
            margin: 0;
            font-size: 13px;
            letter-spacing: 0.04em;
          }
          .grid {
            display: grid;
            grid-template-columns: 1fr;
            gap: 6px;
          }
          label {
            font-size: 12px;
            color: var(--secondary-text-color);
          }
          input, textarea, select {
            width: 100%;
            padding: 8px;
            border-radius: 8px;
            border: 1px solid rgba(255,255,255,0.14);
            background: rgba(17,24,39,0.55);
            color: var(--primary-text-color);
            font-size: 12px;
            box-sizing: border-box;
          }
          .wire-color-grid {
            display: grid;
            grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
            gap: 8px;
          }
          .wire-color-row {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
            font-size: 13px;
            color: var(--primary-text-color);
          }
          .wire-color-row input[type="color"] {
            width: 42px;
            height: 28px;
            padding: 0;
            border: 0;
            background: transparent;
            cursor: pointer;
          }
          textarea {
            min-height: 46px;
            resize: vertical;
            font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, Liberation Mono, Courier New, monospace;
          }
          textarea.positions-json {
            min-height: 180px;
          }
          details.position-json-details summary {
            cursor: pointer;
            color: var(--secondary-text-color);
            font-size: 12px;
            padding: 4px 0;
          }
          .position-actions {
            display: flex;
            align-items: center;
            gap: 8px;
          }
          .position-open-button,
          .position-close-button {
            border: 1px solid rgba(255,255,255,0.16);
            background: rgba(14,165,233,0.18);
            color: var(--primary-text-color);
            border-radius: 8px;
            padding: 9px 12px;
            cursor: pointer;
            font-size: 12px;
            font-weight: 700;
          }
          .position-editor-modal {
            position: absolute;
            inset: 0;
            z-index: 20;
            display: grid;
            place-items: stretch;
            background: #0b1120;
          }
          .position-editor-panel {
            width: 100%;
            max-width: none;
            height: 100%;
            max-height: none;
            min-width: 0;
            overflow: hidden;
            box-sizing: border-box;
            border: 0;
            border-radius: 0;
            background: #0b1120;
            box-shadow: none;
            padding: 10px 14px 12px;
            display: grid;
            grid-template-rows: auto minmax(0, 1fr);
            gap: 8px;
          }
          .position-editor-header {
            display: flex;
            justify-content: space-between;
            gap: 12px;
            align-items: center;
          }
          .position-editor-header h3 {
            margin: 0;
            font-size: 18px;
          }
          .position-editor-title-row {
            display: flex;
            align-items: center;
            gap: 12px;
            flex-wrap: wrap;
          }
          .position-editor-kicker {
            font-size: 11px;
            color: var(--secondary-text-color);
            letter-spacing: 0.08em;
            text-transform: uppercase;
          }
          .position-editor-workspace {
            display: grid;
            grid-template-rows: auto auto minmax(0, 1fr) auto;
            gap: 8px;
            align-items: stretch;
            min-width: 0;
            min-height: 0;
            overflow: hidden;
          }
          .position-numeric-details {
            border: 1px solid rgba(148,163,184,0.25);
            border-radius: 8px;
            padding: 4px 8px;
            overflow: auto;
            max-height: 22vh;
          }
          .position-numeric-details summary {
            cursor: pointer;
            font-size: 12px;
            opacity: 0.85;
          }
          .position-editor-workspace > label,
          .position-editor-workspace > select {
            width: 100%;
          }
          .position-groups-modal {
            max-height: none;
            overflow: visible;
            width: 100%;
            box-sizing: border-box;
            border-radius: 8px;
            background: #0b1120;
            padding: 4px 0 0;
            min-width: 0;
          }
          @media (max-width: 900px) {
            .position-editor-workspace {
              gap: 10px;
            }
            .position-groups-modal {
              max-height: none;
            }
            .position-pair-grid {
              grid-template-columns: minmax(0, 1fr);
            }
          }
          .position-groups {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
            gap: 10px;
            min-width: 0;
          }
          .position-copy-row {
            display: flex;
            align-items: center;
            gap: 8px;
            margin: 6px 0;
            flex-wrap: wrap;
          }
          .position-copy-row label {
            margin: 0;
            font-size: 12px;
            opacity: 0.85;
          }
          .position-copy-row select {
            flex: 1 1 160px;
            min-width: 120px;
          }
          .position-copy-row button {
            padding: 4px 12px;
            border-radius: 6px;
            border: 1px solid rgba(255,255,255,0.18);
            background: rgba(56,189,248,0.18);
            color: inherit;
            cursor: pointer;
            font-size: 12px;
          }
          .position-copy-row button:hover {
            background: rgba(56,189,248,0.28);
          }
          .position-preview-shell {
            display: grid;
            grid-template-rows: auto minmax(0, 1fr);
            gap: 8px;
            min-width: 0;
            min-height: 0;
            height: 100%;
          }
          .position-zoom-bar {
            display: flex;
            align-items: center;
            gap: 8px;
            flex-wrap: wrap;
          }
          .position-zoom-bar button {
            border: 1px solid rgba(148,163,184,0.4);
            background: rgba(30,41,59,0.95);
            color: #e2e8f0;
            border-radius: 6px;
            min-width: 32px;
            height: 30px;
            padding: 0 10px;
            font-size: 14px;
            font-weight: 700;
            cursor: pointer;
          }
          .position-zoom-bar button:hover { background: rgba(51,65,85,0.95); }
          .position-zoom-label {
            min-width: 48px;
            text-align: center;
            font-size: 12px;
            font-weight: 700;
            opacity: 0.9;
          }
          .position-zoom-hint {
            font-size: 11px;
            opacity: 0.65;
          }
          .position-preview-frame {
            border: 1px solid rgba(255,255,255,0.12);
            border-radius: 8px;
            overflow: hidden;
            background: #020617;
            width: 100%;
            height: 100%;
            min-height: 0;
            box-sizing: border-box;
            min-width: 0;
            display: flex;
          }
          .position-preview-svg {
            display: block;
            width: 100%;
            height: 100%;
            touch-action: none;
            user-select: none;
            cursor: grab;
          }
          .position-preview-svg.is-panning {
            cursor: grabbing;
          }
          .position-preview-dim {
            fill: #020817;
            opacity: 0.42;
          }
          .position-testpaths-row {
            display: flex;
            align-items: center;
            gap: 10px;
            flex-wrap: wrap;
            margin: 2px 0 8px;
          }
          .position-testpaths-button {
            border: 1px solid rgba(56,189,248,0.45);
            background: rgba(56,189,248,0.12);
            color: #e2e8f0;
            border-radius: 6px;
            padding: 6px 12px;
            font-size: 13px;
            font-weight: 600;
            cursor: pointer;
          }
          .position-testpaths-button:hover {
            background: rgba(56,189,248,0.24);
          }
          .position-testpaths-button.is-active {
            background: rgba(34,197,94,0.22);
            border-color: rgba(34,197,94,0.6);
          }
          .position-testpaths-hint {
            font-size: 12px;
            opacity: 0.62;
            flex: 1 1 180px;
            min-width: 140px;
          }
          .position-preview-flow {
            fill: none;
            stroke-width: 2.4;
            stroke-linecap: round;
            stroke-linejoin: round;
            pointer-events: none;
            opacity: 0.96;
            filter: drop-shadow(0 0 1px rgba(2,8,23,0.92)) drop-shadow(0 0 3px currentColor);
          }
          .position-preview-flow.flow-solar { stroke: var(--wire-solar); color: var(--wire-solar); }
          .position-preview-flow.flow-grid { stroke: var(--wire-grid); color: var(--wire-grid); }
          .position-preview-flow.flow-green { stroke: var(--wire-battery); color: var(--wire-battery); }
          .position-preview-flow.flow-home { stroke: var(--wire-home); color: var(--wire-home); }
          .position-preview-flow.flow-vehicle { stroke: var(--wire-vehicle); color: var(--wire-vehicle); }
          .position-preview-flow.flow-amber { stroke: var(--wire-heat); color: var(--wire-heat); }
          .position-preview-guide {
            stroke: rgba(226,232,240,0.78);
            stroke-width: 1.5;
            stroke-linecap: round;
            pointer-events: none;
          }
          .position-preview-label,
          .position-preview-power,
          .position-preview-extra {
            fill: #f8fafc;
            text-anchor: middle;
            paint-order: stroke;
            stroke: rgba(2,6,23,0.8);
            stroke-width: 3px;
            stroke-linejoin: round;
            pointer-events: auto;
            cursor: grab;
          }
          .position-preview-power.is-anchor-end { text-anchor: end; }
          .position-preview-extra.is-anchor-start { text-anchor: start; }
          .position-preview-extra { pointer-events: none; cursor: default; }
          .position-preview-label {
            font-size: 13px;
            font-weight: 800;
            letter-spacing: 0.08em;
            opacity: 0.78;
          }
          .position-preview-power {
            font-size: 18px;
            font-weight: 800;
          }
          .position-preview-extra {
            fill: #f8fafc;
            font-size: 14px;
            font-weight: 700;
            paint-order: stroke;
            stroke: rgba(2,6,23,0.8);
            stroke-width: 3px;
            stroke-linejoin: round;
            pointer-events: none;
            opacity: 0.9;
          }
          .position-text-grip,
          .position-guide-handle,
          .position-node-handle,
          .position-path-handle {
            cursor: grab;
          }
          .position-preview-svg.is-dragging .position-preview-label,
          .position-preview-svg.is-dragging .position-preview-power,
          .position-preview-svg.is-dragging .position-text-grip,
          .position-preview-svg.is-dragging .position-guide-handle,
          .position-preview-svg.is-dragging .position-node-handle,
          .position-preview-svg.is-dragging .position-path-handle {
            cursor: grabbing;
          }
          .position-editor-layout {
            display: grid;
            grid-template-columns: minmax(200px, 260px) minmax(0, 1fr);
            gap: 10px;
            align-items: stretch;
            min-height: 0;
            height: 100%;
          }
          @media (max-width: 900px) {
            .position-editor-layout { grid-template-columns: 1fr; height: auto; }
          }
          .position-legend {
            border: 1px solid rgba(148,163,184,0.28);
            border-radius: 10px;
            background: rgba(15,23,42,0.72);
            padding: 10px;
            display: grid;
            gap: 10px;
            max-height: min(70vh, 640px);
            overflow: auto;
          }
          .position-legend-title { font-weight: 700; font-size: 13px; }
          .position-legend-subtitle { font-weight: 650; font-size: 12px; margin-bottom: 6px; }
          .position-legend-hint { font-size: 11px; opacity: 0.72; line-height: 1.35; }
          .position-legend-section { display: grid; gap: 4px; }
          .position-legend-item {
            display: grid;
            grid-template-columns: 16px 14px 1fr;
            gap: 6px;
            align-items: center;
            font-size: 12px;
            padding: 4px 2px;
            border-radius: 6px;
          }
          .position-legend-layers {
            display: flex;
            flex-wrap: wrap;
            gap: 4px 10px;
          }
          .position-legend-wire-head {
            display: grid;
            grid-template-columns: 1fr 36px auto;
            align-items: center;
            gap: 6px;
            margin-bottom: 2px;
          }
          .position-legend-wire-head .position-legend-subtitle { margin: 0; }
          .position-legend-hub-col {
            font-size: 10px;
            letter-spacing: 0.04em;
            text-transform: uppercase;
            opacity: 0.7;
            text-align: center;
          }
          .position-legend-path {
            display: grid;
            grid-template-columns: minmax(0, 1fr) 36px auto;
            gap: 6px;
            align-items: center;
            padding: 3px 2px;
            border-radius: 6px;
            font-size: 12px;
          }
          .position-legend-path-show {
            display: flex;
            align-items: center;
            gap: 6px;
            min-width: 0;
          }
          .position-legend-label {
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
          }
          .position-legend-path-show input,
          .position-legend-hub input {
            flex: 0 0 auto;
            width: 15px;
            height: 15px;
            margin: 0;
          }
          .position-legend-hub {
            display: flex;
            justify-content: center;
            margin: 0;
          }
          .position-legend-path.is-active {
            background: rgba(56,189,248,0.14);
            border-color: rgba(56,189,248,0.35);
          }
          .position-legend-actions { display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: 4px; }
          .position-legend-actions button,
          .position-legend-focus,
          .position-point-tools button {
            border: 1px solid rgba(148,163,184,0.35);
            background: rgba(30,41,59,0.9);
            color: #e2e8f0;
            border-radius: 6px;
            padding: 4px 8px;
            font-size: 11px;
            cursor: pointer;
          }
          .position-legend-actions button:disabled,
          .position-point-tools button:disabled { opacity: 0.4; cursor: not-allowed; }
          .position-save-layout {
            width: 100%;
            border: 1px solid rgba(34,197,94,0.55);
            background: rgba(34,197,94,0.22);
            color: #ecfdf5;
            border-radius: 8px;
            padding: 10px 12px;
            font-size: 13px;
            font-weight: 700;
            cursor: pointer;
          }
          .position-save-layout:hover { background: rgba(34,197,94,0.32); }
          .position-legend-swatch {
            width: 12px; height: 12px; border-radius: 999px; display: inline-block;
            box-shadow: 0 0 0 1px rgba(255,255,255,0.35);
          }
          .position-legend-swatch.swatch-node { background: #facc15; }
          .position-legend-swatch.swatch-label { background: #22c55e; }
          .position-legend-swatch.swatch-guide { background: #38bdf8; }
          .position-legend-swatch.flow-solar { background: var(--wire-solar); }
          .position-legend-swatch.flow-grid { background: var(--wire-grid); }
          .position-legend-swatch.flow-green { background: var(--wire-battery); }
          .position-legend-swatch.flow-home { background: var(--wire-home); }
          .position-legend-swatch.flow-vehicle { background: var(--wire-vehicle); }
          .position-legend-swatch.flow-amber { background: var(--wire-heat); }
          .position-legend-count { opacity: 0.65; font-size: 11px; }
          .position-node-caption {
            fill: #fef08a;
            font-size: 10px;
            font-weight: 700;
            text-anchor: middle;
            pointer-events: none;
            paint-order: stroke;
            stroke: rgba(15,23,42,0.9);
            stroke-width: 3px;
          }
          .position-path-point-index {
            fill: #0f172a;
            font-size: 9px;
            font-weight: 800;
            text-anchor: middle;
            pointer-events: none;
          }
          .position-path-handle-group.is-selected-point .position-path-handle {
            fill: #fff;
            stroke: #ef4444;
            stroke-width: 3;
          }
          .position-preview-flow-group.is-selected-path .position-preview-flow {
            stroke-width: 3.4;
            opacity: 1;
          }
          .position-node-handle {
            fill: rgba(250,204,21,0.92);
            stroke: rgba(15,23,42,0.95);
            stroke-width: 2.5;
          }
          .position-inverter-handle {
            fill: rgba(251,191,36,0.98);
            stroke: #fff;
            stroke-width: 3;
            filter: drop-shadow(0 0 6px rgba(251,191,36,0.75));
          }
          .position-path-handle-group {
            cursor: grab;
          }
          .position-path-handle-hit {
            fill: rgba(248,113,113,0.01);
            stroke: none;
          }
          .position-path-handle {
            fill: rgba(248,113,113,0.95);
            stroke: rgba(248,250,252,0.98);
            stroke-width: 2.5;
            filter: drop-shadow(0 0 4px rgba(248,113,113,0.85));
          }
          .position-text-grip,
          .position-guide-handle {
            fill: rgba(14,165,233,0.86);
            stroke: rgba(248,250,252,0.94);
            stroke-width: 2;
            filter: drop-shadow(0 2px 6px rgba(2,6,23,0.45));
          }
          .position-text-grip {
            fill: rgba(34,197,94,0.88);
          }
          .position-group {
            border: 1px solid rgba(255,255,255,0.08);
            border-radius: 8px;
            padding: 10px;
            display: grid;
            gap: 8px;
            position: relative;
            z-index: 1;
            background: #0b1120;
            min-width: 0;
          }
          .position-title {
            font-size: 12px;
            font-weight: 700;
            letter-spacing: 0.08em;
            text-transform: uppercase;
            color: var(--primary-text-color);
          }
          .position-pair-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
            gap: 6px 8px;
          }
          .position-pair-row {
            display: grid;
            grid-template-columns: minmax(58px, auto) minmax(0, 1fr) minmax(0, 1fr);
            align-items: center;
            gap: 6px;
            min-width: 0;
          }
          .position-pair-title {
            color: var(--secondary-text-color);
            font-size: 11px;
            font-weight: 700;
            white-space: nowrap;
          }
          .position-axis-field {
            display: grid;
            grid-template-columns: auto minmax(0, 1fr);
            gap: 4px;
            align-items: center;
            min-width: 0;
          }
          .position-axis-field span {
            color: var(--secondary-text-color);
            font-size: 10px;
            font-weight: 700;
          }
          .position-axis-field input {
            padding: 6px 7px;
            min-width: 0;
            font-size: 12px;
          }
          .position-field {
            display: grid;
            min-width: 0;
          }
          .row {
            display: grid;
            grid-template-columns: 1fr 42px;
            gap: 8px;
            align-items: center;
            min-height: 36px;
          }
          .row label {
            font-size: 13px;
            font-weight: 500;
          }
          input[type="checkbox"] {
            width: 24px;
            height: 24px;
            margin: 0;
            justify-self: end;
            accent-color: var(--primary-color);
            cursor: pointer;
          }
          .hint {
            font-size: 11px;
            color: var(--secondary-text-color);
            opacity: 0.85;
          }
          select {
            font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, Liberation Mono, Courier New, monospace;
          }
          .entity-picker,
          .entity-select {
            font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, Liberation Mono, Courier New, monospace;
          }
          .group-divider {
            grid-column: 1 / -1;
            margin: 4px 0 0 0;
            border: none;
            border-top: 1px solid rgba(255,255,255,0.07);
          }
          .group-label {
            grid-column: 1 / -1;
            font-size: 11px;
            font-weight: 600;
            letter-spacing: 0.06em;
            text-transform: uppercase;
            color: var(--secondary-text-color);
            opacity: 0.7;
            padding-top: 4px;
          }
          .note {
            grid-column: 1 / -1;
            font-size: 11px;
            color: var(--secondary-text-color);
            opacity: 0.6;
            font-style: italic;
          }
          .visual-editor-btn-wrap {
            display: flex;
            align-items: center;
            gap: 12px;
            flex-wrap: wrap;
          }
          button.visual-editor-btn {
            padding: 10px 20px;
            font-size: 13px;
            font-weight: 600;
            border-radius: 8px;
            border: none;
            background: var(--primary-color, #03a9f4);
            color: #fff;
            cursor: pointer;
            letter-spacing: 0.03em;
          }
          button.visual-editor-btn:hover {
            opacity: 0.88;
          }
          details.collapsible {
            grid-column: 1 / -1;
          }
          details.collapsible summary {
            font-size: 12px;
            cursor: pointer;
            color: var(--secondary-text-color);
            padding: 4px 0;
            user-select: none;
          }
          details.collapsible .grid {
            margin-top: 8px;
          }
        </style>
        <div class="wrap">

          <!-- ① General -->
          <div class="block">
            <h4>${this._t('editor.section_general', 'General')}</h4>
            <div class="grid">
              <label>${this._t('editor.field_title', 'Title')}</label>
              <input data-path="title" value="${cfg.title || ''}">
              ${this._languageSelectRow()}
              ${this._powerUnitModeRow()}
              <div class="row">
                <label>Show header</label>
                <input type="checkbox" data-path="show_header" ${cfg.show_header !== false ? 'checked' : ''}>
              </div>
              <div class="row">
                <label>${this._t('editor.field_show_labels', 'Show labels')}</label>
                <input type="checkbox" data-path="show_labels" ${cfg.show_labels ? 'checked' : ''}>
              </div>
              <div class="row">
                <label>${this._t('editor.field_hide_ev_idle', 'Hide EV when idle')}</label>
                <input type="checkbox" data-path="ev_hide_when_idle" ${cfg.ev_hide_when_idle ? 'checked' : ''}>
              </div>
              <div class="row">
                <label>Show EV battery when away</label>
                <input type="checkbox" data-path="ev_show_when_away" ${cfg.ev_show_when_away ? 'checked' : ''}>
              </div>
              <div class="row">
                <label>${this._t('editor.field_ev2_keep_position', 'Keep EV 2 in its own position when alone')}</label>
                <input type="checkbox" data-path="ev2_keep_position" ${cfg.ev2_keep_position ? 'checked' : ''}>
              </div>
              <label>${this._t('editor.field_scene_scale', 'Scene Scale')}</label>
              <input type="number" step="0.01" data-path="scene_scale" value="${safeNum(cfg.scene_scale, 1)}">
              <label>Font scale</label>
              <input type="number" step="0.05" min="0.75" max="1.35" data-path="font_scale" value="${safeNum(cfg.font_scale, 1)}">
              <div class="row">
                <label>Use the new layout options</label>
                <input type="checkbox" data-path="layout_extras" ${cfg.layout_extras === true ? 'checked' : ''}>
              </div>
              <span class="hint">Leave this off to keep an upgraded card on the original house, wires, and 600×460 window. Changing a frame, colour, idle-label, or water-tank control turns it on. Leftover keys from the withdrawn v0.40 card stay ignored until then.</span>
              <label>Idle label opacity (${Math.round((cfg.layout_extras === true ? clamp(safeNum(cfg.inactive_label_opacity, 0.62), 0.15, 1) : 0.45) * 100)}%)</label>
              <input type="range" min="0.15" max="1" step="0.01" data-path="inactive_label_opacity" value="${cfg.layout_extras === true ? clamp(safeNum(cfg.inactive_label_opacity, 0.62), 0.15, 1) : 0.45}">
              <span class="hint">Leave the slider alone to keep the original idle dimming. Raising it turns on the new layout options and keeps solar, grid, and battery labels readable at night. 100% leaves idle labels fully lit.</span>
              <label>Frame height (aspect)</label>
              <input type="number" step="1" min="280" max="640" data-path="scene_frame_height" value="${cfg.layout_extras === true ? safeNum(cfg.scene_frame_height, resolveSceneStyle(cfg) === 'photoreal' ? 450 : 460) : (resolveSceneStyle(cfg) === 'photoreal' ? 450 : 460)}">
              <span class="hint">Outer window height at width 600. The sample pictures use 450. Lower = wider; higher = taller.</span>
              <label>Top matte / crop</label>
              <input type="number" step="1" min="-150" max="180" data-path="scene_pad_top" value="${cfg.layout_extras === true ? safeNum(cfg.scene_pad_top, 0) : 0}">
              <label>Bottom matte / crop</label>
              <input type="number" step="1" min="-150" max="180" data-path="scene_pad_bottom" value="${cfg.layout_extras === true ? safeNum(cfg.scene_pad_bottom, 0) : 0}">
              <label>Matte colour (optional)</label>
              <input data-path="scene_matte_color" value="${this._escapeHtml(cfg.layout_extras === true ? (cfg.scene_matte_color || '') : '')}" placeholder="#1c1c1c or blank for card colour">
              <label>Wire colours</label>
              <div class="wire-color-grid">
                ${this._wireColorRow('Home', 'home')}
                ${this._wireColorRow('Powerwall', 'battery')}
                ${this._wireColorRow('Solar', 'solar')}
                ${this._wireColorRow('Vehicle', 'vehicle')}
                ${this._wireColorRow('Grid', 'grid')}
                ${this._wireColorRow('Heat pump', 'heat_pump')}
              </div>
              <span class="hint">The moving trail uses this colour. The guide stays muted and an idle wire stays hidden, so the flow remains the bright part of the line.</span>
              <span class="hint">Positive = solid band (shrinks picture). Negative = crop into the picture (cut sky/ground). Frame height sets the starting aspect so you are not stuck with 600×460 letterboxing.</span>
              <label>${this._t('editor.field_smoothing', 'Smoothing (sec, 0 = off)')}</label>
              <input type="number" step="1" min="0" max="60" data-path="smoothing_seconds" value="${safeNum(cfg.smoothing_seconds, 0)}">
            </div>
          </div>

          <!-- ② Visual layout editor — prominent, at the top -->
          <div class="block">
            <h4>${this._t('editor.section_scene_positions', 'Scene positions')}</h4>
            <div class="visual-editor-btn-wrap">
              <button type="button" class="visual-editor-btn position-open-button" data-open-position-editor>${this._t('editor.position_open_button', 'Edit visually')}</button>
              <span class="hint">Opens full-screen (hides the card preview). Yellow = the inverter. Green = labels. Red = wire points. Blue = guides, off until you tick Guides.</span>
              <span class="hint">Card size on the dashboard: use the <b>Layout</b> tab (columns × rows). Turn on <b>Fit height to content</b> to remove grey bars above/below the picture.</span>
            </div>
            ${this._waterTankEditorBlock(cfg, sensorIds)}
            <details class="collapsible position-json-details" data-key="scene-json" style="margin-top:8px">
              <summary>scene_component_map JSON</summary>
              <textarea class="positions-json" data-json-path="scene_component_map" data-commit="change" spellcheck="false">${this._escapeHtml(this._jsonString('scene_component_map'))}</textarea>
            </details>
            <details class="collapsible position-json-details" data-key="scene-node-json" style="margin-top:8px">
              <summary>scene_node_map JSON (node dots)</summary>
              <textarea class="positions-json" data-json-path="scene_node_map" data-commit="change" spellcheck="false">${this._escapeHtml(this._jsonString('scene_node_map'))}</textarea>
            </details>
            <details class="collapsible position-json-details" data-key="scene-path-json" style="margin-top:8px">
              <summary>scene_path_map JSON (flow lines)</summary>
              <textarea class="positions-json" data-json-path="scene_path_map" data-commit="change" spellcheck="false">${this._escapeHtml(this._jsonString('scene_path_map'))}</textarea>
            </details>
          </div>

          <!-- ③ Solar sensors -->
          <div class="block">
            <h4>☀️ Solar</h4>
            <div class="grid">
              ${this._entitySelectRow(this._t('editor.sensor_solar', 'Solar Power'), 'entities.solar_power', powerIds('entities.solar_power'), this._t('editor.placeholder_sensor', '-- select sensor --'))}
            </div>
            <details class="collapsible" data-key="roof-arrays" style="margin-top:8px">
              <summary>Roof Array A / B (optional)</summary>
              <div class="grid" style="margin-top:6px">
                ${this._entitySelectRow('Roof Array A Power', 'entities.roof_a_power', powerIds('entities.roof_a_power'), this._t('editor.placeholder_sensor', '-- select sensor --'))}
                ${this._entitySelectRow('Roof Array A Voltage', 'entities.roof_a_voltage', voltIds('entities.roof_a_voltage'), this._t('editor.placeholder_sensor', '-- select sensor --'))}
                ${this._entitySelectRow('Roof Array A Current', 'entities.roof_a_current', ampIds('entities.roof_a_current'), this._t('editor.placeholder_sensor', '-- select sensor --'))}
                ${this._entitySelectRow('Roof Array B Power', 'entities.roof_b_power', powerIds('entities.roof_b_power'), this._t('editor.placeholder_sensor', '-- select sensor --'))}
                ${this._entitySelectRow('Roof Array B Voltage', 'entities.roof_b_voltage', voltIds('entities.roof_b_voltage'), this._t('editor.placeholder_sensor', '-- select sensor --'))}
                ${this._entitySelectRow('Roof Array B Current', 'entities.roof_b_current', ampIds('entities.roof_b_current'), this._t('editor.placeholder_sensor', '-- select sensor --'))}
              </div>
            </details>
          </div>

          <!-- ④ Grid sensors -->
          <div class="block">
            <h4>⚡ Grid</h4>
            <div class="grid">
              <span class="group-label">Combined sensor (+ = import, − = export)</span>
              ${this._entitySelectRow(this._t('editor.sensor_grid', 'Grid Power'), 'entities.grid_power', powerIds('entities.grid_power'), this._t('editor.placeholder_sensor', '-- select sensor --'))}
              ${(cfg.entities?.grid_import_power || cfg.entities?.grid_export_power) ? '' : `
              <div class="row">
                <label>${this._t('editor.field_grid_invert', 'Invert grid sign')}</label>
                <input type="checkbox" data-path="grid_invert" ${cfg.grid_invert ? 'checked' : ''}>
              </div>`}
              <hr class="group-divider">
              <span class="group-label">— or — separate sensors (always positive)</span>
              ${this._entitySelectRow(this._t('editor.sensor_grid_import', 'Grid Import Power'), 'entities.grid_import_power', powerIds('entities.grid_import_power'), this._t('editor.placeholder_sensor', '-- select sensor --'))}
              ${this._entitySelectRow(this._t('editor.sensor_grid_export', 'Grid Export Power'), 'entities.grid_export_power', powerIds('entities.grid_export_power'), this._t('editor.placeholder_sensor', '-- select sensor --'))}
              ${(cfg.entities?.grid_import_power || cfg.entities?.grid_export_power) ? `<span class="note">grid_invert not needed when using separate import/export sensors</span>` : ''}
            </div>
          </div>

          <!-- ⑤ Battery sensors -->
          <div class="block">
            <h4>🔋 Battery</h4>
            <div class="grid">
              <span class="group-label">Combined sensor (+ = charging, − = discharging)</span>
              ${this._entitySelectRow(this._t('editor.sensor_battery', 'Battery Power'), 'entities.battery_power', powerIds('entities.battery_power'), this._t('editor.placeholder_sensor', '-- select sensor --'))}
              ${(cfg.entities?.battery_charge_power || cfg.entities?.battery_discharge_power) ? '' : `
              <div class="row">
                <label>Invert battery sign</label>
                <input type="checkbox" data-path="battery_invert" ${cfg.battery_invert ? 'checked' : ''}>
              </div>
              <span class="note">Turn this on if the battery shows ▲ while it is discharging. The nodes can still light, but the flow lines stay dark until the sign matches.</span>`}
              <hr class="group-divider">
              <span class="group-label">— or — separate sensors (always positive)</span>
              ${this._entitySelectRow(this._t('editor.sensor_battery_charge', 'Battery Charge Power'), 'entities.battery_charge_power', powerIds('entities.battery_charge_power'), this._t('editor.placeholder_sensor', '-- select sensor --'))}
              ${this._entitySelectRow(this._t('editor.sensor_battery_discharge', 'Battery Discharge Power'), 'entities.battery_discharge_power', powerIds('entities.battery_discharge_power'), this._t('editor.placeholder_sensor', '-- select sensor --'))}
              ${(cfg.entities?.battery_charge_power || cfg.entities?.battery_discharge_power) ? `<span class="note">battery_invert not needed when using separate charge/discharge sensors</span>` : ''}
              <hr class="group-divider">
              <span class="group-label">State of charge</span>
              ${this._entitySelectRow(this._t('editor.sensor_battery_level', 'Battery Level %'), 'entities.battery_level', pctIds('entities.battery_level'), this._t('editor.placeholder_sensor', '-- select sensor --'))}
            </div>
          </div>

          <!-- ⑥ Load -->
          <div class="block">
            <h4>🏠 Home / Load</h4>
            <div class="grid">
              ${this._entitySelectRow(this._t('editor.sensor_load', 'Load Power'), 'entities.load_power', powerIds('entities.load_power'), this._t('editor.placeholder_sensor', '-- select sensor --'))}
            </div>
          </div>

          <!-- ⑦ EV 1 -->
          <div class="block">
            <h4>🚗 EV 1</h4>
            <div class="grid">
              ${this._entitySelectRow(this._t('editor.sensor_ev_power', 'EV Power'), 'entities.ev_power', powerIds('entities.ev_power'), this._t('editor.placeholder_sensor', '-- select sensor --'))}
              ${this._entitySelectRow(this._t('editor.sensor_ev_battery', 'EV Battery %'), 'entities.ev_battery', pctIds('entities.ev_battery'), this._t('editor.placeholder_sensor', '-- select sensor --'))}
              ${this._entitySelectRow(this._t('editor.sensor_ev_switch', 'EV Charge Switch'), 'entities.ev_charge_switch', switchIds, this._t('editor.placeholder_switch', '-- select switch --'))}
              ${this._entitySelectRow('EV 1 Presence', 'entities.ev_presence', presenceIds, '-- select presence entity --')}
            </div>
            <div class="row">
              <label>${this._t('editor.field_ev_in_load', 'EV power already included in home load')}</label>
              <input type="checkbox" data-path="ev_in_load" ${cfg.ev_in_load ? 'checked' : ''}>
            </div>
          </div>

          <!-- ⑧ EV 2 -->
          <div class="block">
            <h4>🚗 EV 2</h4>
            <div class="grid">
              ${this._entitySelectRow(this._t('editor.sensor_ev2_power', 'EV 2 Power'), 'entities.ev2_power', powerIds('entities.ev2_power'), this._t('editor.placeholder_sensor', '-- select sensor --'))}
              ${this._entitySelectRow(this._t('editor.sensor_ev2_battery', 'EV 2 Battery %'), 'entities.ev2_battery', pctIds('entities.ev2_battery'), this._t('editor.placeholder_sensor', '-- select sensor --'))}
              ${this._entitySelectRow(this._t('editor.sensor_ev2_switch', 'EV 2 Charge Switch'), 'entities.ev2_charge_switch', switchIds, this._t('editor.placeholder_switch', '-- select switch --'))}
              ${this._entitySelectRow('EV 2 Presence', 'entities.ev2_presence', presenceIds, '-- select presence entity --')}
            </div>
            <div class="row">
              <label>${this._t('editor.field_ev2_in_load', 'EV 2 power already included in home load')}</label>
              <input type="checkbox" data-path="ev2_in_load" ${cfg.ev2_in_load ? 'checked' : ''}>
            </div>
          </div>

          <!-- ⑧b Heat Pump -->
          <div class="block">
            <h4>♨️ Heat Pump</h4>
            <div class="grid">
              ${this._entitySelectRow(this._t('editor.sensor_heat_pump', 'Heat Pump Power'), 'entities.heat_pump_power', powerIds('entities.heat_pump_power'), this._t('editor.placeholder_sensor', '-- select sensor --'))}
            </div>
            <div class="row">
              <label>${this._t('editor.field_heat_pump_in_load', 'Heat pump power already included in home load')}</label>
              <input type="checkbox" data-path="heat_pump_in_load" ${cfg.heat_pump_in_load ? 'checked' : ''}>
            </div>
          </div>

          <!-- ⑨ System -->
          <div class="block">
            <h4>🌤 System</h4>
            <div class="grid">
              ${this._entitySelectRow(this._t('editor.sensor_weather', 'Weather Entity'), 'entities.weather', weatherIds, this._t('editor.placeholder_weather', '-- select weather --'))}
              ${this._entitySelectRow(this._t('editor.sensor_sun', 'Sun Entity'), 'entities.sun', sunIds, this._t('editor.placeholder_sun', '-- select sun --'))}
            </div>
            <div class="hint">${this._t('editor.hint_entities', 'Dropdowns filtered by unit / device class.')}</div>
          </div>

          <!-- ⑩ Thresholds -->
          <div class="block">
            <h4>⚙️ Thresholds</h4>
            <div class="grid">
              <label>${this._t('editor.field_solar_threshold', 'Solar threshold (W)')}</label>
              <input type="number" data-path="thresholds.solar_min_w" value="${safeNum(cfg.thresholds?.solar_min_w, 50)}">
              <label>${this._t('editor.field_grid_threshold', 'Grid threshold (W)')}</label>
              <input type="number" data-path="thresholds.grid_min_w" value="${safeNum(cfg.thresholds?.grid_min_w, 50)}">
              <label>${this._t('editor.field_battery_threshold', 'Battery threshold (W)')}</label>
              <input type="number" data-path="thresholds.battery_min_w" value="${safeNum(cfg.thresholds?.battery_min_w, 50)}">
              <label>EV threshold (W)</label>
              <input type="number" data-path="ev_min_w" value="${safeNum(cfg.ev_min_w, 150)}">
              <label>${this._t('editor.field_heat_pump_threshold', 'Heat pump threshold (W)')}</label>
              <input type="number" data-path="thresholds.heat_pump_min_w" value="${safeNum(cfg.thresholds?.heat_pump_min_w, 50)}">
            </div>
          </div>

          <!-- ⑪ Labels -->
          <div class="block">
            <h4>🏷 Labels</h4>
            <div class="grid">
              <label>EV 1 label</label>
              <input data-path="ev_label" value="${this._escapeHtml(cfg.ev_label || '')}">
              <label>EV 2 label</label>
              <input data-path="ev2_label" value="${this._escapeHtml(cfg.ev2_label || '')}">
              <label>${this._t('editor.field_heat_pump_label', 'Heat pump label')}</label>
              <input data-path="heat_pump_label" value="${this._escapeHtml(cfg.heat_pump_label || '')}">
              <label>Battery label</label>
              <input data-path="battery_label" value="${this._escapeHtml(cfg.battery_label || '')}" placeholder="Battery">
              <label>Roof Array A label</label>
              <input data-path="roof_a_label" value="${this._escapeHtml(cfg.roof_a_label || 'ARRAY A')}">
              <label>Roof Array B label</label>
              <input data-path="roof_b_label" value="${this._escapeHtml(cfg.roof_b_label || 'ARRAY B')}">
            </div>
          </div>

          <div class="block">
            <h4>Tap actions</h4>
            <div class="grid">
              <span class="hint">Off until you choose an action. More-info opens the sensor. Navigate can open a Bubble Card or another dashboard. Changing an action turns on the new layout options.</span>
              ${this._nodeTapEditorRows(cfg)}
            </div>
          </div>

          <!-- ⑫ Background -->
          <div class="block">
            <h4>${this._t('editor.section_dynamic_bg', 'Background')}</h4>
            <div class="grid">
              <label>${this._t('editor.field_scene_style', 'House pictures')}</label>
              <select data-path="scene_style">
                <option value="classic" ${resolveSceneStyle(cfg) === 'classic' ? 'selected' : ''}>${this._t('editor.scene_style_classic', 'Original house')}</option>
                <option value="photoreal" ${resolveSceneStyle(cfg) === 'photoreal' ? 'selected' : ''}>${this._t('editor.scene_style_photoreal', 'Sample house (optional)')}</option>
              </select>
              <label>${this._t('editor.field_background', 'Background URL')}</label>
              <input data-path="background" value="${cfg.background || ''}">
              <label>${this._t('editor.field_background_base', 'Background Assets Base (auto)')}</label>
              <input data-path="background_asset_base" value="${cfg.background_asset_base || '/local/community/tesla-style-energy-flow/backgrounds'}">
              <label>${this._t('editor.field_background_dim', 'Background dimming (0–1)')}</label>
              <input type="number" min="0" max="1" step="0.1" data-path="background_dim" value="${clamp(safeNum(cfg.background_dim, 1), 0, 1)}">
              <div class="row">
                <label>${this._t('editor.field_dynamic_bg', 'Enable dynamic background')}</label>
                <input type="checkbox" data-path="dynamic_background" ${cfg.dynamic_background ? 'checked' : ''}>
              </div>
              <details class="collapsible" data-key="bg-map">
                <summary>Dynamic background map URLs (${Object.values(b).filter(Boolean).length} configured)</summary>
                <div class="grid">
                  <label>background_map.default</label>
                  <input data-path="background_map.default" value="${b.default || ''}">
                  <label>background_map.day_default</label>
                  <input data-path="background_map.day_default" value="${b.day_default || ''}">
                  <label>background_map.night_default</label>
                  <input data-path="background_map.night_default" value="${b.night_default || ''}">
                  <label>background_map.morning_default</label>
                  <input data-path="background_map.morning_default" value="${b.morning_default || ''}">
                  <label>background_map.afternoon_default</label>
                  <input data-path="background_map.afternoon_default" value="${b.afternoon_default || ''}">
                  <label>background_map.evening_default</label>
                  <input data-path="background_map.evening_default" value="${b.evening_default || ''}">
                  <label>background_map.day_clear</label>
                  <input data-path="background_map.day_clear" value="${b.day_clear || ''}">
                  <label>background_map.day_cloudy</label>
                  <input data-path="background_map.day_cloudy" value="${b.day_cloudy || ''}">
                  <label>background_map.day_rain</label>
                  <input data-path="background_map.day_rain" value="${b.day_rain || ''}">
                  <label>background_map.night_clear</label>
                  <input data-path="background_map.night_clear" value="${b.night_clear || ''}">
                  <label>background_map.night_cloudy</label>
                  <input data-path="background_map.night_cloudy" value="${b.night_cloudy || ''}">
                  <label>background_map.night_rain</label>
                  <input data-path="background_map.night_rain" value="${b.night_rain || ''}">
                  <label>background_map.day_clear_idle</label>
                  <input data-path="background_map.day_clear_idle" value="${b.day_clear_idle || ''}">
                  <label>background_map.day_clear_charging</label>
                  <input data-path="background_map.day_clear_charging" value="${b.day_clear_charging || ''}">
                  <label>background_map.day_clear_ev2_only</label>
                  <input data-path="background_map.day_clear_ev2_only" value="${b.day_clear_ev2_only || ''}">
                  <label>background_map.morning_clear_idle</label>
                  <input data-path="background_map.morning_clear_idle" value="${b.morning_clear_idle || ''}">
                  <label>background_map.morning_clear_charging</label>
                  <input data-path="background_map.morning_clear_charging" value="${b.morning_clear_charging || ''}">
                  <label>background_map.afternoon_clear_idle</label>
                  <input data-path="background_map.afternoon_clear_idle" value="${b.afternoon_clear_idle || ''}">
                  <label>background_map.afternoon_clear_charging</label>
                  <input data-path="background_map.afternoon_clear_charging" value="${b.afternoon_clear_charging || ''}">
                  <label>background_map.evening_clear_idle</label>
                  <input data-path="background_map.evening_clear_idle" value="${b.evening_clear_idle || ''}">
                  <label>background_map.evening_clear_charging</label>
                  <input data-path="background_map.evening_clear_charging" value="${b.evening_clear_charging || ''}">
                  <label>background_map.night_clear_idle</label>
                  <input data-path="background_map.night_clear_idle" value="${b.night_clear_idle || ''}">
                  <label>background_map.night_clear_charging</label>
                  <input data-path="background_map.night_clear_charging" value="${b.night_clear_charging || ''}">
                  <label>background_map.night_clear_ev2_only</label>
                  <input data-path="background_map.night_clear_ev2_only" value="${b.night_clear_ev2_only || ''}">
                </div>
              </details>
            </div>
            <div class="hint">${this._t('editor.hint_bg_lookup', 'Lookup priority: period+weather+charging -> period+weather -> period_default -> default -> background.')}</div>
          </div>

          ${this._positionEditorModal()}
        </div>
      `;

      // Restore previously open <details> after innerHTML replacement.
      this.shadowRoot.querySelectorAll('details[data-key]').forEach((d) => {
        if (openDetailKeys.has(d.dataset.key)) d.open = true;
      });

      this.shadowRoot.querySelectorAll('button[data-open-position-editor]').forEach((button) => {
        button.addEventListener('click', () => {
          this._editorLayers = { nodes: true, labels: true, guides: false };
          this._editorVisiblePaths = new Set(this._positionWiringPathIds());
          this._positionEditorOpen = true;
          this._render();
        });
      });

      this.shadowRoot.querySelectorAll('input, select, textarea').forEach((el) => {
        if (el.dataset.jsonPath) return;
        if (el.dataset.positionPath || el.dataset.positionScene !== undefined) return;
        const path = el.dataset.path;
        if (!path) return;
        const eventName = this._editorCommitEvent(el);
        const readValue = () => {
          if (el.type === 'checkbox') {
            return el.checked;
          }
          if (el.type === 'number' || el.type === 'range') {
            return safeNum(el.value, 0);
          }
          return el.value;
        };
        el.addEventListener('focus', () => {
          this._editingPath = path;
        });
        el.addEventListener('blur', () => {
          this._editingPath = '';
          this._flushEditorUpdate();
        });
        el.addEventListener(eventName, () => {
          if (eventName === 'input') {
            this._queueEditorUpdate(path, readValue());
          } else {
            this._update(path, readValue());
          }
        });
      });

      this.shadowRoot.querySelectorAll('textarea[data-json-path]').forEach((el) => {
        const path = el.dataset.jsonPath;
        if (!path) return;
        el.addEventListener('focus', () => {
          this._editingPath = `json:${path}`;
        });
        el.addEventListener('blur', () => {
          this._editingPath = '';
        });
        el.addEventListener('change', () => {
          const ok = this._updateJson(path, el.value);
          if (typeof el.setCustomValidity === 'function') {
            el.setCustomValidity(ok ? '' : 'Invalid JSON');
            el.reportValidity();
          }
        });
      });

      this.shadowRoot.querySelectorAll('[data-water-tank-field]').forEach((el) => {
        const field = el.dataset.waterTankField;
        if (!field) return;
        const eventName = this._editorCommitEvent(el);
        el.addEventListener('focus', () => {
          this._editingPath = `water-tank:${field}`;
        });
        el.addEventListener('blur', () => {
          this._editingPath = '';
          this._flushEditorUpdate();
        });
        el.addEventListener(eventName, () => {
          const value = el.type === 'number' ? safeNum(el.value, 0) : el.value;
          this._updateWaterTankField(field, value);
        });
      });

      this._lastRenderedHass = this._hass;
      this._pendingEditorRender = false;
    }
  }

  // A custom-element constructor can only be registered once. Aliases get a
  // thin subclass so the old dashboard type keeps working.
  function defineCard(name, Base) {
    if (customElements.get(name)) return;
    customElements.define(name, name === Base.name ? Base : class extends Base {});
  }
  defineCard(CARD_TYPE, EnergyFlowProCard);
  CARD_ALIASES.forEach((name) => defineCard(name, EnergyFlowProCard));
  defineCard(`${CARD_TYPE}-editor`, EnergyFlowProCardEditor);
  CARD_ALIASES.forEach((name) => defineCard(`${name}-editor`, EnergyFlowProCardEditor));

  window.customCards = window.customCards || [];
  if (!window.customCards.find((c) => c.type === CARD_TYPE)) {
    window.customCards.push({
      type: CARD_TYPE,
      name: 'Tesla Style Energy Flow',
      description: 'Energy flow card with a house scene, draggable layout, and per-wire colours.'
    });
  }
})();
