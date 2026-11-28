#!/usr/bin/env node
/**
 * Fetch wind data from Open-Meteo Forecast API (CC BY 4.0).
 * Writes public/data/wind.json with wind grid for southern Ontario.
 * Usage: node scripts/bake-wind.mjs [--dry-run]
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DRY_RUN = process.argv.includes('--dry-run');

const ONTARIO_BBOX = {
  lat: [41.0, 45.0], // min, max
  lon: [-85.0, -78.0] // min, max
};

// Open-Meteo API endpoint for forecast data
const API_URL = 'https://api.open-meteo.com/v1/forecast';
const PARAMS = new URLSearchParams({
  latitude: String((ONTARIO_BBOX.lat[0] + ONTARIO_BBOX.lat[1]) / 2),
  longitude: String((ONTARIO_BBOX.lon[0] + ONTARIO_BBOX.lon[1]) / 2),
  hourly: 'wind_speed_10m,wind_direction_10m',
  timezone: 'auto',
  forecast_days: '1',
  models: 'best_match'
});

async function fetchWindData() {
  const url = `${API_URL}?${PARAMS}`;
  console.log('Fetching wind data from:', url);

  try {
    const res = await fetch(url);
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}: ${res.statusText}`);
    }
    return await res.json();
  } catch (err) {
    console.error('Fetch failed:', err.message);
    throw err;
  }
}

function convertToWindGrid(data: any): {
  grid: {
    bbox: [number, number, number, number];
    cellSizeKm: number;
    timestamp: string;
    uMps: number[][];
    vMps: number[][];
    attribution: string;
  };
  metadata: any;
} {
  // Convert wind speed and direction to grid
  const hourly = data.hourly;
  const windSpeed = hourly.wind_speed_10m;
  const windDir = hourly.wind_direction_10m;

  // Create a simple grid - in a real implementation this would be a proper spatial grid
  // For now, we'll create a grid with the point data repeated
  const cellSizeKm = 0.1;
  const cols = Math.ceil((ONTARIO_BBOX.lon[1] - ONTARIO_BBOX.lon[0]) / cellSizeKm);
  const rows = Math.ceil((ONTARIO_BBOX.lat[1] - ONTARIO_BBOX.lat[0]) / cellSizeKm);

  const uMps: number[][] = [];
  const vMps: number[][] = [];

  for (let r = 0; r < rows; r++) {
    const rowU: number[] = [];
    const rowV: number[] = [];
    for (let c = 0; c < cols; c++) {
      // Convert wind direction (degrees) to u/v components
      const dirRad = (windDir[0] * Math.PI) / 180;
      const speed = windSpeed[0];
      rowU.push(speed * Math.cos(dirRad));
      rowV.push(speed * Math.sin(dirRad));
    }
    uMps.push(rowU);
    vMps.push(rowV);
  }

  return {
    grid: {
      bbox: [
        ONTARIO_BBOX.lon[0],
        ONTARIO_BBOX.lat[0],
        ONTARIO_BBOX.lon[1],
        ONTARIO_BBOX.lat[1]
      ],
      cellSizeKm,
      timestamp: data.current_weather?.time || new Date().toISOString(),
      uMps,
      vMps,
      attribution: 'Data from Open-Meteo Forecast API (CC BY 4.0)'
    },
    metadata: data
  };
}

async function main() {
  if (DRY_RUN) {
    console.log('dry-run: would fetch from Open-Meteo');
    console.log('URL:', `${API_URL}?${PARAMS}`);
    console.log('Would write: public/data/wind.json');
    process.exit(0);
  }

  try {
    const data = await fetchWindData();
    const { grid, metadata } = convertToWindGrid(data);

    // Write to temp file first, then rename for atomic write
    const tempPath = path.join(__dirname, '../public/data/wind.json.tmp');
    const finalPath = path.join(__dirname, '../public/data/wind.json');

    await fs.writeFile(tempPath, JSON.stringify({
      grid,
      metadata
    }, null, 2));

    await fs.rename(tempPath, finalPath);
    console.log('Wind data written to:', finalPath);
  } catch (err) {
    console.error('Error:', err.message);
    process.exit(1);
  }
}

main().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
