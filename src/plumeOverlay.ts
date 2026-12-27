/**
 * Map overlay: ground-level Gaussian plumes (plume.ts) from NPRI point sources
 * (plus an illustrative wildfire smoke source in the wildfire scenario), each
 * steered by the wind sampled from the wind grid (wind.ts) at that source, and
 * wind arrows showing the grid. All concentrations are ESTIMATE.
 */
import * as THREE from 'three';
import { lonLatToLocal } from './basemap.ts';
import { samplePlumeField, type PlumeSource } from './plume.ts';
import { sampleWind, stabilityFromWind, type WindGrid } from './wind.ts';

const ORIGIN_LON = -80.49;
const ORIGIN_LAT = 43.45;
const KM_PER_DEG_LAT = 111.32;
const KM_PER_DEG_LON = 111.32 * Math.cos((ORIGIN_LAT * Math.PI) / 180);

function localToLonLat(x: number, z: number): { lon: number; lat: number } {
  return { lon: ORIGIN_LON + x / KM_PER_DEG_LON, lat: ORIGIN_LAT + z / KM_PER_DEG_LAT };
}

/** Overlay extent in local km (covers Windsor–Toronto–Lake Huron/Erie shores). */
const X0 = -330, X1 = 190, Z0 = -150, Z1 = 190;
const TEX_W = 260, TEX_H = 170;

/**
 * Illustrative wildfire smoke source for the wildfire-smoke scenario (ESTIMATE).
 * Not a FIRMS detection: a stand-in upwind source NW of southern Ontario so the
 * scenario shows smoke advecting across the map on the wind grid.
 */
export const WILDFIRE_SOURCE: PlumeSource & { name: string } = {
  name: 'Wildfire smoke (illustrative, ESTIMATE)',
  lon: -84.6,
  lat: 44.6,
  hourlyGPerS: 4000,
  pollutant: 'PM2.5',
  stackHeightM: 300,
};

/** Reference ground-level concentration (µg/m³) that maps to full colour. ESTIMATE display scale. */
const FULL_UGM3 = 20;

function colour(t: number): [number, number, number] {
  // pale yellow -> orange -> deep red
  const stops: Array<[number, number, number]> = [[255, 240, 150], [255, 150, 40], [190, 30, 30]];
  const s = Math.min(0.999, Math.max(0, t)) * 2;
  const i = Math.floor(s);
  const f = s - i;
  const a = stops[i], b = stops[i + 1];
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
}

export type PlumeOverlay = {
  group: THREE.Group;
  /** Recompute the plume raster and wind arrows for these sources and this wind grid. */
  update(sources: readonly PlumeSource[], wind: WindGrid, day: boolean): { maxUgM3: number };
  setVisible(plumes: boolean, wind: boolean): void;
};

export function buildPlumeOverlay(): PlumeOverlay {
  const group = new THREE.Group();
  group.name = 'plume-overlay';

  const canvas = document.createElement('canvas');
  canvas.width = TEX_W;
  canvas.height = TEX_H;
  const ctx = canvas.getContext('2d')!;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;

  const geo = new THREE.PlaneGeometry(X1 - X0, Z1 - Z0);
  geo.rotateX(Math.PI / 2); // +plane Y (texture top) -> +Z (north)
  const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false }));
  mesh.position.set((X0 + X1) / 2, 0.6, (Z0 + Z1) / 2);
  mesh.renderOrder = 2;
  mesh.name = 'plume-raster';
  group.add(mesh);

  const arrows = new THREE.Group();
  arrows.name = 'wind-arrows';
  group.add(arrows);

  function update(sources: readonly PlumeSource[], wind: WindGrid, day: boolean): { maxUgM3: number } {
    // One steady plume per source, using the wind grid sampled at that source.
    const perSource = sources.map((s) => {
      const w = sampleWind(wind, s.lon, s.lat);
      const ok = Number.isFinite(w.speedMps) && Number.isFinite(w.dirFromDeg);
      return { src: s, wind: ok ? { speedMps: w.speedMps, dirFromDeg: w.dirFromDeg } : null, stability: stabilityFromWind(ok ? w.speedMps : 3, day) };
    });
    const img = ctx.createImageData(TEX_W, TEX_H);
    let maxUgM3 = 0;
    for (let py = 0; py < TEX_H; py++) {
      const z = Z1 - ((py + 0.5) / TEX_H) * (Z1 - Z0); // canvas top = north
      for (let px = 0; px < TEX_W; px++) {
        const x = X0 + ((px + 0.5) / TEX_W) * (X1 - X0);
        const { lon, lat } = localToLonLat(x, z);
        let c = 0; // g/m³
        for (const p of perSource) {
          if (!p.wind) continue;
          c += samplePlumeField([p.src], p.wind, lon, lat, { stability: p.stability });
        }
        const ug = c * 1e6;
        if (ug > maxUgM3) maxUgM3 = ug;
        const i = (py * TEX_W + px) * 4;
        if (ug < 0.05) { img.data[i + 3] = 0; continue; }
        const t = Math.log10(1 + ug) / Math.log10(1 + FULL_UGM3);
        const [r, g, b] = colour(t);
        img.data[i] = r; img.data[i + 1] = g; img.data[i + 2] = b;
        img.data[i + 3] = Math.round(40 + 170 * Math.min(1, t));
      }
    }
    ctx.putImageData(img, 0, 0);
    texture.needsUpdate = true;

    // Wind arrows on a coarse lattice, pointing where the wind blows TO.
    for (const a of arrows.children.slice()) {
      arrows.remove(a);
      const ah = a as THREE.ArrowHelper;
      ah.dispose();
    }
    for (let lon = -84.5; lon <= -78.5; lon += 1) {
      for (let lat = 41.8; lat <= 44.6; lat += 0.7) {
        const w = sampleWind(wind, lon, lat);
        if (!Number.isFinite(w.speedMps) || w.speedMps < 0.05) continue;
        const toRad = ((w.dirFromDeg + 180) % 360) * (Math.PI / 180);
        const dir = new THREE.Vector3(Math.sin(toRad), 0, Math.cos(toRad)).normalize();
        const p = lonLatToLocal(lon, lat);
        const len = Math.min(45, 8 + w.speedMps * 4);
        const arrow = new THREE.ArrowHelper(dir, new THREE.Vector3(p.x, 1.2, p.z), len, 0xbfe6ff, len * 0.35, len * 0.2);
        arrows.add(arrow);
      }
    }
    return { maxUgM3 };
  }

  return {
    group,
    update,
    setVisible(plumes: boolean, windOn: boolean): void {
      mesh.visible = plumes;
      arrows.visible = windOn;
    },
  };
}
