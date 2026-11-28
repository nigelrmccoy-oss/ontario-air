#!/usr/bin/env node
/**
 * Bake official Ontario AQHI stations from ECCC/MSC GeoMet.
 * --dry-run exits 0 without network (for tests).
 * Normal run fetches from https://api.weather.gc.ca/collections/aqhi-stations.
 */
import fs from 'node:fs/promises';
import path from 'node:path';

const dry = process.argv.includes('--dry-run');
const outPath = path.join(process.cwd(), 'public', 'data', 'stations.json');
const tmpPath = outPath + '.tmp';

if (dry) {
  console.log('dry-run: no network');
  process.exit(0);
}

const GEOMET_URL = 'https://api.weather.gc.ca/collections/aqhi-stations/items.json?f=json';

async function fetchStations() {
  try {
    const res = await fetch(GEOMET_URL);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    return json.features;
  } catch (err) {
    console.error('Network error, keeping existing fixture:', err.message);
    return null;
  }
}

async function filterOntario(features) {
  // Southern Ontario bbox: roughly -85 to -78 lon, 41 to 45 lat
  return features.filter(f => {
    const [lon, lat] = f.geometry.coordinates;
    return lon >= -85 && lon <= -78 && lat >= 41 && lat <= 45;
  });
}

async function writeFixture(features) {
  const out = {
    $comment: 'Official Ontario AQHI stations from ECCC/MSC GeoMet',
    type: 'FeatureCollection',
    features: features.map(f => ({
      type: 'Feature',
      properties: {
        id: f.properties.id,
        name: f.properties.name,
        lon: f.geometry.coordinates[0],
        lat: f.geometry.coordinates[1],
        notes: f.properties.notes || 'Official AQHI station'
      },
      geometry: {
        type: 'Point',
        coordinates: f.geometry.coordinates
      }
    }))
  };

  await fs.writeFile(tmpPath, JSON.stringify(out, null, 2));
  await fs.rename(tmpPath, outPath);
  console.log(`Wrote ${out.features.length} stations to ${outPath}`);
}

(async () => {
  const features = await fetchStations();
  if (!features) return;

  const ontario = await filterOntario(features);
  if (ontario.length === 0) {
    console.error('No Ontario stations found, keeping existing fixture');
    return;
  }

  await writeFixture(ontario);
})();
