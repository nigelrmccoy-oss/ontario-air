---
repo: /home/nig/ontario-air
branch: gamecoder/ontario-air-v01
files: src/map/OverpassClient.ts scripts/bake-osm-so.mjs
ctx: 32k
title: OA 04: Ontario Overpass bake with 3-miss cooldown
---
# OA 04 · OSM bake for southern Ontario (local Overpass first)

Depends on: 02. Files you may edit: `src/map/OverpassClient.ts` and `scripts/bake-osm-so.mjs` only. You may *create* `scripts/bake-osm-so.mjs` (copy the repo's bake-stub style). Do not start the overpass-ontario container and do not docker exec it.

## Goal
A bake script can pull a **small** southern Ontario OSM extract (admin boundaries or water+motorway+trunk only — keep the query tight) from `http://127.0.0.1:12346/api/interpreter`, falling back to public mirrors, with a **3-miss cooldown**, and write `public/data/osm-so.json`. Tests and CI use `--dry-run` and must not hit the network. Footer credit is already ODbL; do not drop it.

## Current behaviour
- `src/map/OverpassClient.ts` already exports `LOCAL_ONTARIO`, `MISS_LIMIT = 3`, `defaultMirrors()`, `bboxIsOntario()`, `pickMirrors()`, `recordMiss()`, `recordHit()`.
- `bboxIsOntario` uses an AABB around SW Ontario. China/global bboxes must not see the local mirror.
- There is no `scripts/bake-osm-so.mjs` yet (only `scripts/bake-stub.mjs`). Create `scripts/bake-osm-so.mjs`.

## Steps
1. In `OverpassClient.ts`, export `buildQuery(bbox)` that returns an Overpass QL string for the tight feature set, and `async function queryOverpass(ql, opts)` usable from the browser later. In Node, use `fetch`. Try mirrors from `pickMirrors(..., ontario=true)` in order. Timeout 3 s for the local URL, 30 s for public. On failure, `recordMiss`; after 3 misses the helper already cools the mirror. On success, `recordHit`. Never retry the local extract for a non-Ontario bbox.
2. Create `scripts/bake-osm-so.mjs`:
   - `--dry-run` prints the query and destinations and exits 0 with no network.
   - Default bbox: the `ONTARIO_SOUTH` values.
   - Write pretty JSON to `public/data/osm-so.json` only when a fetch succeeds. Include a top-level comment field or sibling `public/data/osm-so.meta.json` with the mirror used and `© OpenStreetMap contributors`.
3. Do not download the whole provincial dataset. If the local server is down, public mirrors may also fail in this environment — that is fine; leave no half-written output (write to a temp file and rename).

## Acceptance
- `node scripts/bake-osm-so.mjs --dry-run` exits 0 and does not open a socket.
- `npm test` and `npm run build` pass.
- The local URL string remains `http://127.0.0.1:12346/api/interpreter`.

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
