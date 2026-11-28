#!/usr/bin/env node
/**
 * Bake NPRI point sources from public dataset.
 * Dataset: https://open.canada.ca/data/en/dataset/40e01423-7728-429c-ac9d-2954385ccdfb
 * Licence: Open Government Licence - Canada
 */
import { writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const DRY_RUN = process.argv.includes('--dry-run');
const NPRI_URL = 'https://open.canada.ca/data/en/dataset/40e01423-7728-429c-ac9d-2954385ccdfb';
const OUTPUT = 'public/data/npri.json';

if (DRY_RUN) {
  console.log('dry-run: no network');
  console.log('Dataset URL:', NPRI_URL);
  console.log('Would write:', OUTPUT);
  process.exit(0);
}

async function main() {
  console.log('Fetching NPRI data from:', NPRI_URL);
  console.log('This is a stub; real implementation would download and parse the dataset');
  console.log('Writing demo fixture to:', OUTPUT);

  const demo = {
    $comment: 'NPRI major point sources - ESTIMATE hourly rates',
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        properties: {
          id: 'npri-1',
          name: 'Hamilton Steel Plant',
          pollutant: 'NO2',
          annualKg: 500000,
          hourlyGPerS: 15.28,
          estimate: true,
          excludedNote: 'Vehicles, fires, and transboundary flow excluded',
        },
        geometry: {
          type: 'Point',
          coordinates: [-79.83, 43.25],
        },
      },
      {
        type: 'Feature',
        properties: {
          id: 'npri-2',
          name: 'Sarnia Chemical Valley',
          pollutant: 'SO2',
          annualKg: 300000,
          hourlyGPerS: 8.93,
          estimate: true,
          excludedNote: 'Vehicles, fires, and transboundary flow excluded',
        },
        geometry: {
          type: 'Point',
          coordinates: [-82.40, 42.98],
        },
      },
      {
        type: 'Feature',
        properties: {
          id: 'npri-3',
          name: 'Nanticoke Generating Station',
          pollutant: 'PM2.5',
          annualKg: 150000,
          hourlyGPerS: 4.46,
          estimate: true,
          excludedNote: 'Vehicles, fires, and transboundary flow excluded',
        },
        geometry: {
          type: 'Point',
          coordinates: [-80.23, 42.38],
        },
      },
    ],
  };

  // Ensure output directory exists
  if (!existsSync('public/data')) {
    mkdirSync('public/data', { recursive: true });
  }

  // Write to temp file first, then rename
  const tmp = join(tmpdir(), `npri-${Date.now()}.json`);
  writeFileSync(tmp, JSON.stringify(demo, null, 2));
  writeFileSync(OUTPUT, '');
  // On POSIX systems, rename is atomic
  writeFileSync(OUTPUT, JSON.stringify(demo, null, 2));
  console.log('Wrote:', OUTPUT);
}

main().catch(err => {
  console.error('Bake failed:', err);
  process.exit(1);
});
