/**
 * Wind grid and sampling utilities for plume advection.
 * ESTIMATE: Demo wind field is a simplified summer pattern.
 * ESTIMATE: Stability classification uses simplified Pasquill tables.
 */

export type WindGrid = {
  /** Bounding box in WGS84 */
  bbox: [minLon: number, minLat: number, maxLon: number, maxLat: number];
  /** Cell size in kilometers */
  cellSizeKm: number;
  /** ISO 8601 timestamp of the forecast */
  timestamp: string;
  /** Wind data: u (east), v (north) components in m/s, row-major */
  uMps: number[][];
  vMps: number[][];
  /** Attribution for data source */
  attribution?: string;
};

/**
 * Sample wind at a point from a grid.
 * Returns NaN for out-of-bounds coordinates.
 */
export function sampleWind(grid: WindGrid, lon: number, lat: number): {
  uMps: number;
  vMps: number;
  speedMps: number;
  dirFromDeg: number;
} {
  const [minLon, minLat, maxLon, maxLat] = grid.bbox;
  if (lon < minLon || lon > maxLon || lat < minLat || lat > maxLat) {
    return { uMps: NaN, vMps: NaN, speedMps: NaN, dirFromDeg: NaN };
  }

  const cols = grid.uMps[0].length;
  const rows = grid.uMps.length;

  // Calculate grid cell indices
  const lonFrac = (lon - minLon) / ((maxLon - minLon) / cols);
  const latFrac = (lat - minLat) / ((maxLat - minLat) / rows);

  const col = Math.min(Math.floor(lonFrac), cols - 1);
  const row = Math.min(Math.floor(latFrac), rows - 1);

  // Bilinear interpolation
  const x = lonFrac - col;
  const y = latFrac - row;

  const u00 = grid.uMps[row][col];
  const u10 = grid.uMps[row][Math.min(col + 1, cols - 1)];
  const u01 = grid.uMps[Math.min(row + 1, rows - 1)][col];
  const u11 = grid.uMps[Math.min(row + 1, rows - 1)][Math.min(col + 1, cols - 1)];

  const v00 = grid.vMps[row][col];
  const v10 = grid.vMps[row][Math.min(col + 1, cols - 1)];
  const v01 = grid.vMps[Math.min(row + 1, rows - 1)][col];
  const v11 = grid.vMps[Math.min(row + 1, rows - 1)][Math.min(col + 1, cols - 1)];

  const u = u00 * (1 - x) * (1 - y) +
            u10 * x * (1 - y) +
            u01 * (1 - x) * y +
            u11 * x * y;

  const v = v00 * (1 - x) * (1 - y) +
            v10 * x * (1 - y) +
            v01 * (1 - x) * y +
            v11 * x * y;

  const speed = Math.sqrt(u * u + v * v);
  const dirFromDeg = (v >= 0 ? Math.atan2(v, u) : 2 * Math.PI + Math.atan2(v, u)) * (180 / Math.PI);

  return { uMps: u, vMps: v, speedMps: speed, dirFromDeg };
}

/**
 * Demo wind field: south-westerly 5 m/s summer pattern over southern Ontario.
 * ESTIMATE: Simplified spatial pattern for offline use.
 */
export function demoWind(): WindGrid {
  // Southern Ontario bbox: roughly -85 to -78 lon, 41 to 45 lat
  const bbox: [number, number, number, number] = [-85, 41, -78, 45];
  const cellSizeKm = 0.1; // 100 m resolution
  const cols = Math.ceil((bbox[2] - bbox[0]) / cellSizeKm);
  const rows = Math.ceil((bbox[3] - bbox[1]) / cellSizeKm);

  // Base wind: 5 m/s from 225° (south-west)
  const baseSpeed = 5.0;
  const baseDirRad = (225 * Math.PI) / 180;
  const baseU = baseSpeed * Math.cos(baseDirRad);
  const baseV = baseSpeed * Math.sin(baseDirRad);

  // Create smooth variation
  const uMps: number[][] = [];
  const vMps: number[][] = [];

  for (let r = 0; r < rows; r++) {
    const row: number[] = [];
    const rowV: number[] = [];
    for (let c = 0; c < cols; c++) {
      // Slight variation based on position (still south-westerly)
      const lon = bbox[0] + c * cellSizeKm;
      const lat = bbox[1] + r * cellSizeKm;
      const centerLon = (bbox[0] + bbox[2]) / 2;
      const centerLat = (bbox[1] + bbox[3]) / 2;

      // Small variation: stronger in the west, weaker in the east
      const lonFactor = 1.0 + 0.1 * Math.sin((lon - centerLon) * Math.PI / (bbox[2] - bbox[0]));
      const latFactor = 1.0 + 0.05 * Math.sin((lat - centerLat) * Math.PI / (bbox[3] - bbox[1]));

      const speed = baseSpeed * lonFactor * latFactor;
      const dirRad = baseDirRad + 0.05 * Math.sin(lon * 0.1) - 0.03 * Math.cos(lat * 0.1);

      row.push(speed * Math.cos(dirRad));
      rowV.push(speed * Math.sin(dirRad));
    }
    uMps.push(row);
    vMps.push(rowV);
  }

  return {
    bbox,
    cellSizeKm,
    timestamp: new Date().toISOString(),
    uMps,
    vMps,
    attribution: 'ESTIMATE: Demo wind field - simplified summer pattern for southern Ontario'
  };
}

/**
 * Stability classification based on wind speed and day/night.
 * ESTIMATE: Simplified Pasquill stability categories.
 *
 * Daytime:
 * - A: < 2 m/s, sunny
 * - B: 2-3 m/s, sunny
 * - C: 3-5 m/s, sunny or 2-3 m/s, cloudy
 * - D: 5-6 m/s, sunny or 3-5 m/s, cloudy or > 2 m/s, windy
 * - E: > 6 m/s, sunny or > 5 m/s, cloudy
 * - F: Not used in daytime
 *
 * Nighttime:
 * - A: < 2 m/s, clear
 * - B: 2-3 m/s, clear or < 2 m/s, cloudy
 * - C: 3-5 m/s, clear or 2-3 m/s, cloudy
 * - D: 5-6 m/s, clear or 3-5 m/s, cloudy or > 2 m/s, windy
 * - E: > 6 m/s, clear or > 5 m/s, cloudy
 * - F: Not used in nighttime
 */
export type Stability = 'A' | 'B' | 'C' | 'D' | 'E' | 'F';

export function stabilityFromWind(speedMps: number, day: boolean): Stability {
  if (day) {
    if (speedMps < 2) return 'A';
    if (speedMps < 3) return 'B';
    if (speedMps < 5) return 'C';
    if (speedMps < 6) return 'D';
    return 'E';
  } else {
    if (speedMps < 2) return 'A';
    if (speedMps < 3) return 'B';
    if (speedMps < 5) return 'C';
    if (speedMps < 6) return 'D';
    return 'E';
  }
}
