import * as THREE from 'three';
import { bindCache } from './map/MapCache.ts';
import { ODBL_CREDIT } from './map/OverpassClient.ts';
import { bindOptions } from './ui/options.ts';
import { bindDesk, type DeskSeries, type DeskStation, type Faceplate } from './ui/desk.ts';
import { demoSources, type PointSource } from './sources.ts';
import { parseStations, type StationsFeatureCollection } from './stations.ts';
import { SCENARIOS, applyScenario } from './scenarios.ts';
import { demoBackground } from './background.ts';
import { buildBasemap, makeStationBadge } from './basemap.ts';
import { aqhiFromSeries, formatAqhi } from './aqhi.ts';
import { loadWind, loadAqhi } from './feeds.ts';
import { buildPlumeOverlay, WILDFIRE_SOURCE } from './plumeOverlay.ts';
import type { PlumeSource } from './plume.ts';
import type { WindGrid } from './wind.ts';

// Southern Ontario desk: 1 world unit = 1 km, origin near Kitchener-Waterloo (43.45N, 80.49W)
// Coordinates are approximate WGS-84 converted to local tangent plane
type CityMarker = {
  name: string;
  x: number; // km east of origin
  z: number; // km north of origin
  color: number;
};

const CITIES: CityMarker[] = [
  { name: 'Windsor', x: -290, z: -10, color: 0xff6b6b }, // Southwest
  { name: 'London', x: -200, z: 20, color: 0xffeaa7 }, // West
  { name: 'Hamilton', x: -100, z: 80, color: 0xffd93d }, // West of Toronto
  { name: 'Toronto', x: -20, z: 120, color: 0x6bcb77 }, // Northeast
  { name: 'Guelph', x: -50, z: 50, color: 0x4d96ff }, // Northwest of Toronto
  { name: 'Kitchener', x: -20, z: 30, color: 0x9d4edd }, // Near origin
];

/** City-centre coordinates (Wikipedia infoboxes, WGS-84) for the faceplate; marker positions above are schematic. */
const CITY_LONLAT: Record<string, [number, number]> = {
  Windsor: [-83.0364, 42.3149],
  London: [-81.2453, 42.9849],
  Hamilton: [-79.8711, 43.2557],
  Toronto: [-79.3832, 43.6532],
  Guelph: [-80.2482, 43.5448],
  Kitchener: [-80.4925, 43.4516],
};

/** Local tangent plane, 1 unit = 1 km, origin 43.45N 80.49W (same convention as CITIES: x east, z north). */
const ORIGIN_LON = -80.49;
const ORIGIN_LAT = 43.45;
function lonLatToLocal(lon: number, lat: number): { x: number; z: number } {
  const kmPerDegLat = 111.32;
  const kmPerDegLon = 111.32 * Math.cos((ORIGIN_LAT * Math.PI) / 180);
  return { x: (lon - ORIGIN_LON) * kmPerDegLon, z: (lat - ORIGIN_LAT) * kmPerDegLat };
}

type PickData = { kind: 'city'; city: string } | { kind: 'source'; src: PointSource };

const cache = bindCache('ontario-air-map');

const canvas = document.querySelector<HTMLCanvasElement>('#view')!;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x1b3a55);
const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 5000);
// Positioned to show Windsor (SW) to Toronto (NE) corridor
// View from below so north is up and east is on the right (from above, north-up mirrors east).
camera.up.set(0, 0, 1);
camera.position.set(-60, -640, 0);
camera.lookAt(-60, 0, 0);
scene.add(new THREE.AmbientLight(0xffffff, 1.15));
const sun = new THREE.DirectionalLight(0xfff4e0, 0.6);
sun.position.set(-200, 300, 200);
scene.add(sun);

// Southern Ontario basemap: slate water, land, Great Lakes and shorelines.
scene.add(buildBasemap());

// Snap schematic city markers onto their real WGS-84 positions so they sit on the basemap.
for (const city of CITIES) {
  const ll = CITY_LONLAT[city.name];
  if (!ll) continue;
  const p = lonLatToLocal(ll[0], ll[1]);
  city.x = p.x;
  city.z = p.z;
}

// Add city markers as sprites
const cityLabels = new Map<string, THREE.Sprite>();
function demoAqhiText(): string {
  return formatAqhi(aqhiFromSeries([12, 14, 15], [28, 30, 32], [8, 9, 10]));
}

const pickables: THREE.Object3D[] = [];
const spriteMap = (() => {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 64;
  const ctx = c.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(32, 32, 4, 32, 32, 28);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.45, 'rgba(180,235,255,0.9)');
    g.addColorStop(1, 'rgba(120,200,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(32, 32, 28, 0, Math.PI * 2);
    ctx.fill();
  }
  return new THREE.CanvasTexture(c);
})();
CITIES.forEach(city => {
  const spriteMaterial = new THREE.SpriteMaterial({
    map: spriteMap,
    color: city.color,
    transparent: true,
  });
  const sprite = new THREE.Sprite(spriteMaterial);
  sprite.position.set(city.x, 1, city.z);
  sprite.scale.set(16, 16, 1);
  sprite.renderOrder = 4;
  sprite.userData.pick = { kind: 'city', city: city.name } satisfies PickData;
  pickables.push(sprite);
  scene.add(sprite);

  // Readable station label + AQHI badge (demo AQHI until live observations are wired).
  const label = new THREE.Sprite(new THREE.SpriteMaterial({
    map: makeStationBadge(city.name, demoAqhiText()),
    transparent: true,
    depthTest: false,
  }));
  label.position.set(city.x, 8, city.z + 14);
  label.scale.set(46, 14, 1);
  label.renderOrder = 6;
  label.name = 'label-' + city.name;
  scene.add(label);
  cityLabels.set(city.name, label);
});

// NPRI point sources (ESTIMATE rates) as small cones.
const SOURCES: PointSource[] = demoSources();
for (const src of SOURCES) {
  const p = lonLatToLocal(src.lon, src.lat);
  const cone = new THREE.Mesh(
    new THREE.ConeGeometry(3, 8, 8),
    new THREE.MeshLambertMaterial({ color: 0xd2691e }),
  );
  cone.position.set(p.x, 4, p.z);
  cone.userData.pick = { kind: 'source', src } satisfies PickData;
  pickables.push(cone);
  scene.add(cone);
}

// Gaussian plume overlay (NPRI sources, plus illustrative wildfire smoke) steered by the wind grid.
const plumeOverlay = buildPlumeOverlay();
scene.add(plumeOverlay.group);
let windGrid: WindGrid | null = null;
let windLive = false;
let aqhiLive = false;
let aqhiFile = '';
let showPlumes = true;
let showWind = true;

function isDaytime(): boolean {
  const h = Number(new Intl.DateTimeFormat('en-CA', { hour: 'numeric', hour12: false, timeZone: 'America/Toronto' }).format(new Date()));
  return h >= 7 && h < 19;
}

function plumeSources(): PlumeSource[] {
  const list: PlumeSource[] = SOURCES.slice();
  if (currentScenario === 'wildfire-smoke') list.push(WILDFIRE_SOURCE);
  return list;
}

function refreshOverlay(): void {
  if (!windGrid) return;
  const { maxUgM3 } = plumeOverlay.update(plumeSources(), windGrid, isDaytime());
  plumeOverlay.setVisible(showPlumes, showWind);
  const el = document.querySelector('#kpiPlume');
  if (el) {
    const n = plumeSources().length;
    el.textContent = maxUgM3 >= 0.05
      ? n + ' sources, peak ' + (maxUgM3 < 1 ? maxUgM3.toFixed(2) : maxUgM3.toFixed(1)) + ' ug/m3 ESTIMATE'
      : n + ' sources, under 0.05 ug/m3';
  }
}

function resize(): void {
  const w = canvas.clientWidth || window.innerWidth;
  const h = canvas.clientHeight || window.innerHeight - 80;
  renderer.setSize(w, h, false);
  camera.aspect = w / Math.max(h, 1);
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();
function tick(): void {
  renderer.render(scene, camera);
  requestAnimationFrame(tick);
}
tick();

const opt = document.querySelector<HTMLElement>('#options')!;
document.querySelector('#optBtn')!.addEventListener('click', () => {
  opt.hidden = !opt.hidden;
});
void bindOptions(opt, cache);

// Initialize with demo background
const background = demoBackground();
let currentScenario: 'none' | 'summer-smog' | 'wildfire-smoke' = 'none';

const desk = bindDesk(document.querySelector<HTMLElement>('#hud')!);

// Scenario AQHI (ESTIMATE) overrides the station reading while a scenario is active.
function updateAqhi(aqhi: number): void {
  desk.setScenarioAqhi(currentScenario === 'none' ? null : aqhi, SCENARIOS[currentScenario].label);
}

// ESTIMATE demo 3-hour series (ppb, ppb, µg/m³), used until live Datamart observations are wired.
const DEMO_SERIES: DeskSeries = {
  no2Ppb: [12, 14, 15],
  o3Ppb: [28, 30, 32],
  pm25UgM3: [8, 9, 10],
  source: 'demo series (ESTIMATE)',
  demo: true,
};
const DEMO_STATIONS: DeskStation[] = [
  { id: 'demo-kitchener', name: 'Kitchener (demo)' },
  { id: 'demo-guelph', name: 'Guelph (demo)' },
];

async function loadDeskStations(): Promise<DeskStation[]> {
  try {
    const res = await fetch('./data/stations.json');
    if (!res.ok) throw new Error(String(res.status));
    // The baked file carries `// ESTIMATE` line comments; strip them before JSON.parse.
    const text = (await res.text()).replace(/(^|[\s,])\/\/[^\n]*/g, '$1');
    const list = parseStations(JSON.parse(text) as StationsFeatureCollection);
    return list.map((st) => ({ id: st.id, name: st.name }));
  } catch {
    return DEMO_STATIONS;
  }
}

void loadDeskStations().then((list: DeskStation[]) => {
  if (aqhiLive) return; // live Datamart stations already replaced the demo list
  for (const st of list) desk.setSeries(st.id, DEMO_SERIES);
  desk.setStations(list);
});

// Picking: raycast against city sprites and source cones; show a faceplate.
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
function faceplateFor(data: PickData): Faceplate {
  if (data.kind === 'source') {
    const s = data.src;
    return {
      title: s.name,
      kind: 'source',
      lon: s.lon,
      lat: s.lat,
      value: `${s.pollutant} ${s.hourlyGPerS.toFixed(2)} g/s ESTIMATE`,
      source: 'NPRI ESTIMATE (hourly rate from annual total)',
    };
  }
  const [lon, lat] = CITY_LONLAT[data.city] ?? [NaN, NaN];
  const aq = desk.stationAqhi(data.city);
  return {
    title: data.city,
    kind: aq ? 'station' : 'city',
    lon,
    lat,
    value: aq ? aq.text : '— (no AQHI station here)',
    source: aq ? aq.source : 'demo fixture (city marker)',
  };
}
canvas.addEventListener('click', (ev: MouseEvent) => {
  const r = canvas.getBoundingClientRect();
  pointer.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
  raycaster.setFromCamera(pointer, camera);
  const hit = raycaster.intersectObjects(pickables, false)[0];
  const data = hit?.object.userData.pick as PickData | undefined;
  desk.showFaceplate(data ? faceplateFor(data) : null);
});

// Apply current scenario
function applyCurrentScenario(): void {
  applyScenario(currentScenario, {
    background,
    aqhi: 0,
    update: updateAqhi
  });
  document.querySelector('#kpiScenario')!.textContent = SCENARIOS[currentScenario].label;
}

// Add scenario selector
const scenarioSelect = document.createElement('select');
scenarioSelect.id = 'scenarioSelect';
Object.entries(SCENARIOS).forEach(([name, { label }]) => {
  const option = document.createElement('option');
  option.value = name;
  option.textContent = label;
  scenarioSelect.appendChild(option);
});
scenarioSelect.addEventListener('change', () => {
  currentScenario = scenarioSelect.value as 'none' | 'summer-smog' | 'wildfire-smoke';
  applyCurrentScenario();
  refreshOverlay();
});
// index.html has no #scenarioControls; fall back to the HUD so the selector is not lost.
(document.querySelector('#scenarioControls') ?? document.querySelector('#hud')!).appendChild(scenarioSelect);

// Initialize
applyCurrentScenario();

const FOOT_CREDIT =
  `${ODBL_CREDIT} · Environment and Climate Change Canada · Open Government Licence – Canada · Open-Meteo (CC BY 4.0) where used. See SOURCES.md.`;

function updateFooter(): void {
  const aq = aqhiLive ? 'AQHI: LIVE (ECCC Datamart' + (aqhiFile ? ' ' + aqhiFile.slice(0, 10) + ' UTC' : '') + ')' : 'AQHI: DEMO (not live)';
  const wd = windGrid ? (windLive ? 'Wind: LIVE (Open-Meteo)' : 'Wind: DEMO (offline fallback)') : 'Wind: loading...';
  document.querySelector('#foot')!.textContent = FOOT_CREDIT + ' · ' + aq + ' · ' + wd;
}
updateFooter();

// HUD: plume readout and layer toggles.
{
  const hud = document.querySelector<HTMLElement>('#hud')!;
  const row = document.createElement('div');
  row.className = 'kpi';
  row.innerHTML = '<span>Plumes</span><b id="kpiPlume">loading...</b>';
  const toggles = document.createElement('div');
  toggles.className = 'kpi';
  toggles.id = 'layerToggles';
  const mk = (label: string, on: (v: boolean) => void) => {
    const l = document.createElement('label');
    const c = document.createElement('input');
    c.type = 'checkbox';
    c.checked = true;
    c.addEventListener('change', () => { on(c.checked); plumeOverlay.setVisible(showPlumes, showWind); });
    l.append(c, ' ' + label);
    return l;
  };
  toggles.append(mk('Plumes', (v) => { showPlumes = v; }), mk('Wind arrows', (v) => { showWind = v; }));
  hud.append(row, toggles);
}

// Live wind (Open-Meteo) with automatic demo fallback.
void loadWind().then((feed) => {
  windGrid = feed.grid;
  windLive = feed.live;
  refreshOverlay();
  updateFooter();
});

// Live AQHI (ECCC Datamart via /datamart proxy) with automatic demo fallback.
void loadAqhi().then((feed) => {
  aqhiLive = feed.live;
  aqhiFile = feed.file ?? '';
  if (feed.live) {
    const stations = feed.obs.map((o) => ({ id: o.stationId, name: o.stationName }));
    const published = new Map<string, { aqhi: number; source: string }>();
    for (const o of feed.obs) {
      published.set(o.stationId, { aqhi: o.aqhi!, source: 'ECCC Datamart AQHI observation, ' + (o.timestamp ?? '') });
    }
    desk.setStations(stations);
    desk.setPublishedAqhi(published);
    // City badges: prefer a Downtown station with the same city name.
    for (const city of CITIES) {
      const hit = feed.obs.find((o) => o.stationName === city.name + ' Downtown') ?? feed.obs.find((o) => o.stationName === city.name);
      const label = cityLabels.get(city.name);
      if (!hit || !label) continue;
      const mat = label.material as THREE.SpriteMaterial;
      mat.map?.dispose();
      mat.map = makeStationBadge(city.name, formatAqhi(hit.aqhi!));
      mat.needsUpdate = true;
    }
  }
  updateFooter();
});
