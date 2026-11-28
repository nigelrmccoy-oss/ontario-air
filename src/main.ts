import * as THREE from 'three';
import { bindCache } from './map/MapCache.ts';
import { ODBL_CREDIT } from './map/OverpassClient.ts';
import { bindOptions } from './ui/options.ts';
import { aqhiFromSeries } from './aqhi.ts';
import { SCENARIOS, applyScenario } from './scenarios.ts';
import { demoBackground } from './background.ts';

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

const cache = bindCache('ontario-air-map');

const canvas = document.querySelector<HTMLCanvasElement>('#view')!;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0b1a12);
const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 5000);
// Positioned to show Windsor (SW) to Toronto (NE) corridor
camera.position.set(-150, 350, 180);
camera.lookAt(-50, 0, 80);
scene.add(new THREE.AmbientLight(0x88aa99, 0.8));
const sun = new THREE.DirectionalLight(0xfff4e0, 0.6);
sun.position.set(-200, 300, 200);
scene.add(sun);

// Ground plane: 400km x 280km, colored to suggest land/water
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(400, 280),
  new THREE.MeshLambertMaterial({ color: 0x1a3328 }),
);
ground.rotation.x = -Math.PI / 2;
scene.add(ground);

// Add city markers as sprites
const spriteMap = new THREE.TextureLoader().load('/data/sprite.png');
CITIES.forEach(city => {
  const spriteMaterial = new THREE.SpriteMaterial({
    map: spriteMap,
    color: city.color,
    transparent: true,
  });
  const sprite = new THREE.Sprite(spriteMaterial);
  sprite.position.set(city.x, 1, city.z);
  sprite.scale.set(8, 8, 1);
  scene.add(sprite);

  // Add label
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 32;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.font = '12px Arial';
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.fillText(city.name, canvas.width / 2, canvas.height / 2);
  const texture = new THREE.CanvasTexture(canvas);
  const label = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture }));
  label.position.set(city.x, 5, city.z);
  label.scale.set(10, 4, 1);
  scene.add(label);
});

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

// Update AQHI display
function updateAqhi(aqhi: number): void {
  const aqhiEl = document.querySelector('#kpiAqhi')!;
  const scenarioEl = document.querySelector('#kpiScenario')!;
  const isWildfire = currentScenario === 'wildfire-smoke';

  aqhiEl.textContent = Number.isFinite(aqhi) ? aqhi.toFixed(1) : '—';

  // Show ESTIMATE label for wildfire override
  if (isWildfire) {
    aqhiEl.textContent += ' ESTIMATE';
  }
}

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
  currentScenario = scenarioSelect.value as 'none' | 'summer-smog';
  applyCurrentScenario();
});
document.querySelector('#scenarioControls')!.appendChild(scenarioSelect);

// Initialize
applyCurrentScenario();

document.querySelector('#foot')!.textContent =
  `${ODBL_CREDIT} · Environment and Climate Change Canada · Open Government Licence – Canada · Open-Meteo (CC BY 4.0) where used. See SOURCES.md. Demo AQHI only (not live).`;
