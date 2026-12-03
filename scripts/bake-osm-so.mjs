#!/usr/bin/env node

import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildQuery, defaultMirrors, queryOverpass, ONTARIO_SOUTH, ODBL_CREDIT } from '../src/map/OverpassClient.ts';

const DRY_RUN = process.argv.includes('--dry-run');
const OUTPUT = 'public/data/osm-so.json';
const META_OUTPUT = 'public/data/osm-so.meta.json';

async function main() {
  if (DRY_RUN) {
    console.log('dry-run: no network; skipping fetch');
    console.log('Query would be:');
    console.log(buildQuery(ONTARIO_SOUTH));
    console.log('Would write:', OUTPUT);
    console.log('Would write metadata:', META_OUTPUT);
    process.exit(0);
  }

  // Ensure output directory exists
  if (!existsSync('public/data')) {
    mkdirSync('public/data', { recursive: true });
  }

  console.log('Fetching southern Ontario OSM extract...');
  const query = buildQuery(ONTARIO_SOUTH);
  const mirrors = defaultMirrors();

  const result = await queryOverpass(query, {
    mirrors,
    now: Date.now(),
    ontario: true
  });

  if (!result) {
    console.error('All mirrors failed; no data written');
    process.exit(1);
  }

  // Write main data file
  const tempFile = join(tmpdir(), `osm-so-${Date.now()}.json`);
  writeFileSync(tempFile, JSON.stringify(result.data, null, 2));

  // Write metadata
  const meta = {
    $comment: 'OSM extract metadata',
    mirror: result.mirror.name,
    url: result.mirror.url,
    timestamp: new Date().toISOString(),
    attribution: ODBL_CREDIT
  };
  const metaTempFile = join(tmpdir(), `osm-so-meta-${Date.now()}.json`);
  writeFileSync(metaTempFile, JSON.stringify(meta, null, 2));

  // Atomic write
  writeFileSync(OUTPUT, JSON.stringify(result.data, null, 2));
  writeFileSync(META_OUTPUT, JSON.stringify(meta, null, 2));

  console.log('Wrote:', OUTPUT);
  console.log('Wrote metadata:', META_OUTPUT);
}

main().catch(err => {
  console.error('Error:', err.message);
  process.exit(1);
});
