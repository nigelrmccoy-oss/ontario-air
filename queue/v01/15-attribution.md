---
repo: /home/nig/ontario-air
branch: gamecoder/ontario-air-v01
files: SOURCES.md index.html src/main.ts
ctx: 32k
title: OA 15: Attribution footer and SOURCES wiring
---
# OA 15 · Attribution

Depends on: prior data prompts. Files you may edit: `SOURCES.md` `index.html` `src/main.ts` only.

## Goal
The visible footer always includes: © OpenStreetMap contributors; ECCC / MSC; Open Government Licence – Canada for NPRI; Open-Meteo CC BY 4.0 if that wind path is used; a pointer to SOURCES.md. SOURCES.md lists every dataset actually wired, with ESTIMATE flags, and still lists the unused key-gated sources as unused.

## Current behaviour
- README / SOURCES already have a good skeleton. The footer is a static string in `index.html` and a slightly different one in `src/main.ts` — make them consistent.

## Steps
1. Reconcile the footer strings. Do not alter the meaning of official ECCC alerts (no wording that rebrands a fixture as an official warning).
2. Update `SOURCES.md` so each v0.1 layer that is now in the code has a short "used in:" note. Keep the wildfire override marked ESTIMATE. Keep the MSC WMS "do not bulk scrape" note.
3. Do not add OpenAQ / AirNow / FIRMS / CAMS / Sentinel-5P as used.

## Acceptance
- Footer and SOURCES agree. `npm run build` passes.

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
