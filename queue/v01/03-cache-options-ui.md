---
repo: /home/nig/ontario-air
branch: gamecoder/ontario-air-v01
files: src/ui/options.ts index.html src/style.css
ctx: 32k
title: OA 03: Options panel cache size and Clear
---
# OA 03 · Options: cache size, persist flag, Clear

Depends on: 02 (MapCache stats API already exists). Files you may edit: `src/ui/options.ts` `index.html` `src/style.css` only. Do not edit `src/main.ts` (it already calls `bindOptions`).

## Goal
The Options panel clearly shows map-cache **size of 16 GB**, **tile count**, **persistent storage** granted/not granted/unknown, a short notice, and a **Clear map cache** button that empties the cache and refreshes the numbers. A note states that Bing, Cesium ion and Google 3D Tiles are never written to this cache.

## Current behaviour
- `index.html` already has `#optBtn`, `#options` (hidden), `#mcSize`, `#mcCount`, `#mcPersist`, `#mcNotice`, `#mcClear`.
- `src/ui/options.ts` already binds those IDs to `cacheStats` / `clearMapCache` / `askPersist`.
- Polish only: typography, units, and empty-state wording. If `#mcSize` is `— of 16 GB` before stats resolve, keep a 16 GB mention in the label so the cap is obvious.

## Steps
1. In `index.html`, give the Map cache section a heading and the exact note: Esri/other raster you add later may be cached; Bing, Cesium ion and Google 3D Tiles are browser HTTP cache only and are never written to IndexedDB or an exe disk folder.
2. In `src/ui/options.ts`, format bytes with one decimal for KB/MB and two for GB. After Clear, size must read like `0 B of 16 GB` (or `0.00 GB of 16 GB`) and count `0`. If `cacheNotice` is set, show it in `#mcNotice`.
3. In `src/style.css`, keep the panel readable on a 1600×1000 desk: do not cover the whole view. `#options` stays on the right.

## Acceptance
- Options still opens from the existing Options button.
- `npm test` and `npm run build` pass (no new runtime dependencies).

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
