import * as THREE from 'three';
import { bindCache } from './map/MapCache.ts';
import { ODBL_CREDIT } from './map/OverpassClient.ts';
import { bindOptions } from './ui/options.ts';
import { aqhiFromSeries } from './aqhi.ts';

const cache = bindCache('ontario-air-map');

const canvas = document.querySelector<HTMLCanvasElement>('#view')!;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0b1a12);
const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 5000);
// Southern Ontario, looking down a local tangent plane (placeholder metres).
camera.position.set(0, 280, 220);
camera.lookAt(0, 0, 0);
scene.add(new THREE.AmbientLight(0x88aa99, 0.8));
const sun = new THREE.DirectionalLight(0xfff4e0, 0.6);
sun.position.set(-80, 200, 40);
scene.add(sun);
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(400, 280),
  new THREE.MeshLambertMaterial({ color: 0x1a3328 }),
);
ground.rotation.x = -Math.PI / 2;
scene.add(ground);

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

const demo = aqhiFromSeries([20, 22, 21], [30, 32, 31], [8, 9, 10]);
document.querySelector('#kpiAqhi')!.textContent = Number.isFinite(demo) ? demo.toFixed(1) : '—';
document.querySelector('#foot')!.textContent =
  `${ODBL_CREDIT} · Environment and Climate Change Canada · Open Government Licence – Canada. See SOURCES.md. Demo AQHI only (not live).`;
