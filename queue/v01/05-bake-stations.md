---
repo: /home/nig/ontario-air
branch: gamecoder/ontario-air-v01
files: scripts/bake-stations.mjs src/stations.ts public/data/stations.json
ctx: 32k
title: OA 05: AQHI stations from MSC GeoMet (fixture + bake)
---
# OA 05 · Official Ontario AQHI stations

Depends on: none. Files you may edit: `scripts/bake-stations.mjs` `src/stations.ts` `public/data/stations.json` only.

## Goal
The desk knows the official Ontario AQHI station list, including **Kitchener** and **Guelph**, and explicitly **does not invent a Waterloo station**. Data comes from MSC GeoMet (no key): https://api.weather.gc.ca/collections/aqhi-stations — or the Datamart path listed in SOURCES.md. Tests use a committed fixture, no live network.

## Current behaviour
- `scripts/bake-stations.mjs` is a dry-run stub that refuses to fetch without `--dry-run`.
- `src/stations.ts` is an empty stub (`export {}`).
- `public/data/stations.json` is an empty FeatureCollection.

## Steps
1. Replace `src/stations.ts` with types and `loadStations()` that reads the JSON (in the browser, `fetch('./data/stations.json')`; for tests, export `parseStations(json)`). Each station: id, name, lon, lat, program notes. Filter to Ontario / the southern-Ontario desk bbox, but keep the official name strings.
2. Commit a **small fixture** in `public/data/stations.json` with at least Kitchener and Guelph (correct WGS-84 coordinates from the public station list if you already know them; otherwise keep placeholders only if labelled ESTIMATE — prefer real GeoMet properties). Include a `$comment` or `attribution` field citing ECCC / MSC. No Waterloo feature.
3. Rewrite `scripts/bake-stations.mjs` so `--dry-run` exits 0 with no network, and a normal run GETs the GeoMet collection (no key, no scraping of other official sites) and rewrites the JSON. If the network is blocked, do not wipe the fixture (write to a temp file and rename only on success).

## Acceptance
- `node scripts/bake-stations.mjs --dry-run` exits 0.
- `parseStations` on the committed fixture returns Kitchener and Guelph and not Waterloo.
- `npm test` (add one assertion in `tests/run.ts` only if you can do it without editing a fourth file — if not, skip the new assert here; prompt 16 will add it) and `npm run build` pass.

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
