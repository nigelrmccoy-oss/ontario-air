---
repo: /home/nig/ontario-air
branch: gamecoder/ontario-air-v01
files: tests/run.ts scripts/bake-stations.mjs
ctx: 32k
title: OA 16: Tests for fixtures and dry-run bakes
---
# OA 16 · Tests and polish

Depends on: 13, 14. Files you may edit: `tests/run.ts` `scripts/bake-stations.mjs` only. If you must pick one bake script, stations is enough; do not start a third file.

## Goal
`npm test` covers: AQHI formula (already), wildfire override, cache `mayPersist` and evict helper if exported, Overpass 3-miss cooldown, plume summation if exported, `parseStations` / `parseAqhiCsv` when present, and a child-process dry-run of `scripts/bake-stations.mjs` exiting 0.

## Steps
1. Add the missing assertions to `tests/run.ts` using dynamic import of `../src/stations.ts` and `../src/aqhi.ts`. Skip a test with a clear message if a parse function was not added (do not fail the whole suite on a skipped optional).
2. Run `node scripts/bake-stations.mjs --dry-run` from the test via `spawnSync`. Expect status 0. Do not allow a network fetch in that test.
3. Do not lengthen the default timeout. No Playwright unless already present (it is not).

## Acceptance
- `npm test` and `npm run build` pass without network.

## Global rules
- Do not push. Do not commit (the queue commits after gates). Do not touch `main`/`master`.
- Do not edit hydro-lines, wwtp-na, or any repo other than this one.
- Edit only the files listed in `files:`. If you need a test update, it must already be in `files:`.
- Work on nigian. No Cursor, no cloud, no API keys, no secrets in the repo.
- Public sources only. Mark **ESTIMATE** and **CONFLICT**. Do not invent coordinates, capacities, or lengths.
- Never touch the overpass-ontario container.
- Ontario OSM uses `http://127.0.0.1:12346/api/interpreter` first, then public mirrors. After 3 missed tiles, cool that mirror. The Ontario extract must not be used for a China or global bbox.
- Cache: 16 GB LRU, IndexedDB + `navigator.storage.persist()`, version-prefixed keys, cache-first, size + Clear in Options. Never persist Bing, Cesium ion, or Google 3D Tiles.
- Wrap heavy runs in `flock /tmp/nigian-heavy-tests.lock timeout 900 <cmd>`. Kill any server you start.
- `npm test` and `npm run build` must still pass.
- Keep the unofficial / not-affiliated wording.
