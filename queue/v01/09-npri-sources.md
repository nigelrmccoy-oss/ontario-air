---
repo: /home/nig/ontario-air
branch: gamecoder/ontario-air-v01
files: scripts/bake-npri.mjs src/sources.ts
read: SOURCES.md
ctx: 32k
title: OA 09: NPRI point sources, ESTIMATE hourly rates
---
# OA 09 · NPRI major point sources (ESTIMATE hourly)

Depends on: none. Files you may edit: `scripts/bake-npri.mjs` `src/sources.ts` only.

## Goal
A short list of major NPRI point sources in the southern Ontario desk (e.g. Hamilton steel, Sarnia / Chemical Valley, Nanticoke, large GTA industrial) can be shown with **ESTIMATE** hourly emission rates derived from annual totals. Licence: Open Government Licence – Canada, dataset https://open.canada.ca/data/en/dataset/40e01423-7728-429c-ac9d-2954385ccdfb . NPRI **excludes** vehicles, fires and transboundary flow — say so in a comment or field.

## Current behaviour
- Stubs only. Do not invent exact annual tonnes if you do not have a fixture. Prefer a tiny committed example with clearly rounded ESTIMATE values and the facility name + coordinates from public NPRI, or leave rates as null until a successful bake.

## Steps
1. `src/sources.ts`: type `PointSource` with id, name, lon, lat, pollutant, annualKg, `hourlyGPerS` (ESTIMATE: annualKg / (365.25*24*3600) * 1000), `estimate: true`, and `excludedNote` about vehicles/fires/transboundary. Export `parseNpri(json)` and `demoSources()` with at least three named southern Ontario facilities. If a coordinate is uncertain, skip the facility rather than guessing.
2. `scripts/bake-npri.mjs --dry-run` exits 0, no network, prints the dataset URL. Live run may download the public CSV/ZIP and filter to the desk bbox and a few substances (NO2/NOx, SO2, PM2.5). Write `public/data/npri.json` via temp+rename. Do not add an API key.

## Acceptance
- Every hourly rate in code or data is marked ESTIMATE.
- `demoSources()` has no Waterloo-as-NPRI-station confusion; these are industrial points, not AQHI sensors.
- `npm run build` passes.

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
