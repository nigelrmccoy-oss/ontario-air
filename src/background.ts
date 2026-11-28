/**
 * RAQDPS 10 km background grid for southern Ontario.
 * Data source: ECCC MSC Datamart RAQDPS GRIB2 or GeoMet WCS.
 * License: Open Government Licence – Canada
 * https://open.canada.ca/en/open-government-licence-canada
 */

export type BackgroundGrid = {
  /** Bounding box in WGS84 */
  bbox: [minLon: number, minLat: number, maxLon: number, maxLat: number];
  /** Cell size in kilometers */
  cellSizeKm: number;
  /** ISO 8601 timestamp of the forecast */
  timestamp: string;
  /** Pollutant keys */
  pollutants: readonly ['O3', 'NO', 'NO2', 'SO2', 'PM2.5', 'PM10'];
  /** Row-major grid values (pollutants × rows × cols) */
  values: number[][];
  /** Data source */
  source: 'RAQDPS';
  /** License citation */
  license: string;
};

/**
 * Sample the background grid at a given location.
 * Returns the nearest cell value or NaN if outside the grid.
 */
export function sampleBackground(grid: BackgroundGrid, lon: number, lat: number): number[] {
  const [minLon, minLat, maxLon, maxLat] = grid.bbox;
  if (lon < minLon || lon > maxLon || lat < minLat || lat > maxLat) {
    return Array(grid.pollutants.length).fill(NaN);
  }

  const cols = Math.ceil((maxLon - minLon) / grid.cellSizeKm);
  const rows = Math.ceil((maxLat - minLat) / grid.cellSizeKm);

  // Calculate grid cell indices
  const col = Math.floor((lon - minLon) / grid.cellSizeKm);
  const row = Math.floor((lat - minLat) / grid.cellSizeKm);

  // Clamp to grid boundaries
  const clampedCol = Math.max(0, Math.min(col, cols - 1));
  const clampedRow = Math.max(0, Math.min(row, rows - 1));

  // Return values for all pollutants at this cell
  return grid.values.map(pollutantValues =>
    pollutantValues[clampedRow * cols + clampedCol]
  );
}

/**
 * Load background grid from JSON.
 * This parses the output of the bake script.
 */
export function loadBackground(json: BackgroundGrid): BackgroundGrid {
  return {
    ...json,
    pollutants: [...json.pollutants] // Ensure immutability
  };
}

/**
 * Demo background for development.
 * ESTIMATE: synthetic field, not a real forecast.
 * Use this when no real RAQDPS data is available.
 */
export function demoBackground(): BackgroundGrid {
  // Southern Ontario bbox: roughly -85 to -78 lon, 41 to 45 lat
  const minLon = -85;
  const minLat = 41;
  const maxLon = -78;
  const maxLat = 45;
  const cellSizeKm = 0.1; // 100 m for demo (real RAQDPS is 10 km)

  const cols = Math.ceil((maxLon - minLon) / cellSizeKm);
  const rows = Math.ceil((maxLat - minLat) / cellSizeKm);

  // Create a simple gradient pattern for demo
  const values: number[][] = [];
  const pollutants = ['O3', 'NO', 'NO2', 'SO2', 'PM2.5', 'PM10'] as const;

  for (const _ of pollutants) {
    const pollutantValues: number[] = [];
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        // Simple gradient: higher values in the south/west
        const lon = minLon + col * cellSizeKm;
        const lat = minLat + row * cellSizeKm;
        const base = 10 + (45 - lat) * 0.5 + (lon + 85) * 0.2;
        // Add some noise
        const noise = Math.random() * 5 - 2.5;
        pollutantValues.push(Math.max(0, base + noise));
      }
    }
    values.push(pollutantValues);
  }

  return {
    bbox: [minLon, minLat, maxLon, maxLat],
    cellSizeKm,
    timestamp: new Date().toISOString(),
    pollutants,
    values,
    source: 'RAQDPS',
    license: 'Open Government Licence – Canada (ESTIMATE: synthetic demo field)'
  };
}
