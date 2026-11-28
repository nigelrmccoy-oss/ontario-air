#!/usr/bin/env node
/**
 * Bake RAQDPS background grid from ECCC MSC Datamart.
 * Public source: https://eccc-msc.github.io/open-data/msc-data/nwp_raqdps/readme_raqdps_en/
 * License: Open Government Licence – Canada
 *
 * Usage:
 *   node scripts/bake-raqdps.mjs --dry-run   # Print intended URL, no network
 *   node scripts/bake-raqdps.mjs              # Fetch and bake (not implemented yet)
 */

const dry = process.argv.includes('--dry-run');

if (dry) {
  // Print the intended Datamart URL for manual inspection
  const url = 'https://dd.weather.gc.ca/model_raqdps/grib2/00/000/';
  console.log('dry-run: intended Datamart URL:', url);
  console.log('Note: This bake script will fetch RAQDPS GRIB2 files from ECCC Datamart');
  console.log('and convert them to a JSON grid for the Ontario Air desk.');
  process.exit(0);
}

// Live bake would go here
console.error('Live bake not implemented yet. Run with --dry-run to see the intended URL.');
console.error('See queue/v01/07-raqdps-background.md for implementation details.');
process.exit(1);
