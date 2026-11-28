#!/usr/bin/env node
/**
 * Bake Ontario AQHI realtime CSV from ECCC Datamart.
 * Source: https://dd.weather.gc.ca/today/air_quality/aqhi/ont/observation/realtime/csv
 * ECCC end-use licence: attribution required; do not alter alert meaning.
 */
import { promises as fs } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { fetch } from 'undici';

const DRY_RUN = process.argv.includes('--dry-run');
const URL = 'https://dd.weather.gc.ca/today/air_quality/aqhi/ont/observation/realtime/csv';
const OUTPUT = './public/data/aqhi-obs.csv';

async function fetchWithFallback(url: string): Promise<string | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.text();
  } catch (err) {
    console.error('Fetch failed:', err.message);
    return null;
  }
}

async function main() {
  if (DRY_RUN) {
    console.log('dry-run: no network; skipping fetch');
    process.exit(0);
  }

  console.log('Fetching AQHI observations from ECCC Datamart...');
  const data = await fetchWithFallback(URL);

  if (data) {
    const tmpPath = join(tmpdir(), `aqhi-obs-${Date.now()}.tmp`);
    await fs.writeFile(tmpPath, data);
    await fs.rename(tmpPath, OUTPUT);
    console.log(`Wrote ${OUTPUT}`);
  } else {
    console.log('Fetch failed; keeping existing file if present');
  }
}

main().catch(err => {
  console.error('Bake failed:', err);
  process.exit(1);
});
