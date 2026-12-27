import * as THREE from 'three';

/**
 * Schematic-but-geographic southern Ontario basemap.
 * 1 world unit = 1 km, origin 43.45N 80.49W, x east, z north.
 * Outlines are simplified public-geography sketches (Great Lakes + southern Ontario),
 * not a survey product.
 */

const ORIGIN_LON = -80.49;
const ORIGIN_LAT = 43.45;

export function lonLatToLocal(lon: number, lat: number): { x: number; z: number } {
  const kmPerDegLat = 111.32;
  const kmPerDegLon = 111.32 * Math.cos((ORIGIN_LAT * Math.PI) / 180);
  return { x: (lon - ORIGIN_LON) * kmPerDegLon, z: (lat - ORIGIN_LAT) * kmPerDegLat };
}

type LL = [number, number];

function shapeFromLonLat(ring: LL[]): THREE.Shape {
  const shape = new THREE.Shape();
  ring.forEach(([lon, lat], i) => {
    const p = lonLatToLocal(lon, lat);
    // Plane is rotated -90 deg about X, which maps local +Y to world -Z.
    if (i === 0) shape.moveTo(p.x, -p.z);
    else shape.lineTo(p.x, -p.z);
  });
  shape.closePath();
  return shape;
}

function lineFromLonLat(ring: LL[], color: number, y: number, closed = true): THREE.Line {
  const pts = ring.map(([lon, lat]) => {
    const p = lonLatToLocal(lon, lat);
    return new THREE.Vector3(p.x, y, p.z);
  });
  if (closed && pts.length) pts.push(pts[0].clone());
  const geo = new THREE.BufferGeometry().setFromPoints(pts);
  return new THREE.Line(geo, new THREE.LineBasicMaterial({ color }));
}

// Simplified shorelines, clockwise or counter-clockwise, lon/lat.
const LAKE_HURON: LL[] = [
  [-84.75, 46.05], [-83.9, 45.95], [-83.1, 45.75], [-82.4, 45.35], [-81.75, 45.05],
  [-81.35, 44.65], [-81.55, 44.15], [-81.85, 43.75], [-82.15, 43.35], [-82.45, 43.05],
  [-82.55, 43.45], [-82.35, 43.95], [-82.55, 44.45], [-83.05, 44.85], [-83.7, 45.25],
  [-84.4, 45.55], [-84.85, 45.75],
];

const GEORGIAN_BAY: LL[] = [
  [-81.15, 44.75], [-80.55, 44.72], [-80.05, 44.95], [-79.85, 45.35], [-80.25, 45.55],
  [-80.85, 45.45], [-81.25, 45.15], [-81.35, 44.9],
];

const LAKE_ERIE: LL[] = [
  [-83.45, 41.95], [-83.05, 41.7], [-82.2, 41.45], [-81.2, 41.4], [-80.2, 41.55],
  [-79.3, 42.05], [-78.9, 42.55], [-78.85, 42.88], [-79.3, 42.85], [-80.1, 42.65],
  [-81.0, 42.5], [-81.9, 42.25], [-82.7, 42.05], [-83.15, 42.15], [-83.4, 42.3],
];

const LAKE_ONTARIO: LL[] = [
  [-79.75, 43.25], [-79.05, 43.22], [-78.2, 43.28], [-77.3, 43.45], [-76.6, 43.7],
  [-76.2, 44.05], [-76.7, 44.2], [-77.6, 44.05], [-78.5, 43.85], [-79.2, 43.55],
  [-79.7, 43.4],
];

const LAKE_ST_CLAIR: LL[] = [
  [-82.95, 42.3], [-82.55, 42.28], [-82.42, 42.45], [-82.55, 42.65], [-82.85, 42.62], [-82.98, 42.45],
];

// Southern Ontario land outline, including the Bruce peninsula roughly.
const ONTARIO_SOUTH: LL[] = [
  [-83.1, 42.05], [-82.7, 42.3], [-82.45, 42.7], [-82.4, 43.05], [-82.15, 43.4],
  [-81.7, 43.9], [-81.55, 44.4], [-81.3, 44.9], [-81.15, 45.3], [-81.45, 45.35],
  [-81.7, 45.05], [-81.35, 44.7], [-80.9, 44.75], [-80.2, 44.7], [-79.9, 45.0],
  [-79.75, 45.35], [-79.4, 45.1], [-79.2, 44.6], [-78.8, 44.3], [-78.0, 44.15],
  [-77.2, 44.15], [-76.5, 44.2], [-76.2, 44.0], [-76.8, 43.6], [-77.8, 43.35],
  [-78.9, 43.25], [-79.6, 43.25], [-79.1, 42.9], [-79.0, 42.85], [-79.8, 42.7],
  [-80.8, 42.55], [-81.8, 42.3], [-82.6, 42.05],
];

function lakeMesh(ring: LL[], color: number, y: number): THREE.Mesh {
  const mesh = new THREE.Mesh(
    new THREE.ShapeGeometry(shapeFromLonLat(ring)),
    new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide }),
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = y;
  return mesh;
}

function labelSprite(text: string, fill: string, scaleX: number, scaleY: number): THREE.Sprite {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, c.width, c.height);
  ctx.font = 'bold 64px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(8, 16, 28, 0.85)';
  ctx.strokeText(text, 256, 64);
  ctx.fillStyle = fill;
  ctx.fillText(text, 256, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
  sprite.scale.set(scaleX, scaleY, 1);
  sprite.renderOrder = 5;
  return sprite;
}

export function buildBasemap(): THREE.Group {
  const group = new THREE.Group();
  group.name = 'basemap';

  const water = new THREE.Mesh(
    new THREE.PlaneGeometry(1400, 1100),
    new THREE.MeshLambertMaterial({ color: 0x1d4e78 }),
  );
  water.rotation.x = -Math.PI / 2;
  water.position.y = -0.4;
  group.add(water);

  const land = lakeMesh(ONTARIO_SOUTH, 0x6f8f62, 0);
  group.add(land);
  group.add(lineFromLonLat(ONTARIO_SOUTH, 0xf2f6ea, 0.3));

  const lakes: Array<[LL[], string, number, number]> = [
    [LAKE_HURON, 'Lake Huron', -83.3, 44.6],
    [GEORGIAN_BAY, 'Georgian Bay', -80.6, 45.15],
    [LAKE_ERIE, 'Lake Erie', -81.2, 42.05],
    [LAKE_ONTARIO, 'Lake Ontario', -77.9, 43.7],
    [LAKE_ST_CLAIR, 'Lake St. Clair', -82.7, 42.45],
  ];
  for (const [ring, name, lon, lat] of lakes) {
    group.add(lakeMesh(ring, 0x2f78b0, 0.15));
    group.add(lineFromLonLat(ring, 0xd7eefc, 0.35));
    const p = lonLatToLocal(lon, lat);
    const label = labelSprite(name, '#e8f6ff', name.length > 12 ? 70 : 58, 14);
    label.position.set(p.x, 2, p.z);
    group.add(label);
  }
  return group;
}

export function makeStationBadge(name: string, aqhi: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 160;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, c.width, c.height);
  ctx.fillStyle = 'rgba(12, 18, 28, 0.88)';
  roundRect(ctx, 8, 16, 496, 128, 22);
  ctx.fill();
  ctx.strokeStyle = '#f4f7fb';
  ctx.lineWidth = 4;
  roundRect(ctx, 8, 16, 496, 128, 22);
  ctx.stroke();

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 52px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(name, 32, 80);

  const badge = aqhi || '—';
  ctx.fillStyle = aqhiColor(badge);
  roundRect(ctx, 360, 40, 120, 80, 16);
  ctx.fill();
  ctx.fillStyle = '#0b1220';
  ctx.font = 'bold 46px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(badge, 420, 82);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function aqhiColor(badge: string): string {
  const n = badge === '10+' ? 11 : Number(badge);
  if (!Number.isFinite(n)) return '#cbd5e1';
  if (n <= 3) return '#4ade80';
  if (n <= 6) return '#facc15';
  if (n <= 10) return '#fb923c';
  return '#f87171';
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
