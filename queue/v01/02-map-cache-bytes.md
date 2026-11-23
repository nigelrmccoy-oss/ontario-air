---
repo: /home/nig/ontario-air
branch: gamecoder/ontario-air-v01
files: src/map/MapCache.ts tests/run.ts
read: src/map/MapCache.ts
ctx: 32k
title: OA 02: 16 GB LRU evict by recorded bytes
---
# OA 02 · Byte-accurate 16 GB LRU in MapCache

Depends on: none. Files you may edit: `src/map/MapCache.ts` `tests/run.ts` only.

## Goal
Eviction is driven by the **sum of recorded entry bytes**, capped at `CACHE_CAP_BYTES` (16 GiB), not only `navigator.storage.estimate()`. Callers still fail soft if IndexedDB is missing. Version-prefixed keys and `mayPersist()` stay as they are.

## Current behaviour
- `CACHE_VERSION` is `v1`; keys are `v1:<kind>:<id>`.
- `mayPersist(url)` already returns false for Bing / virtualearth, Cesium ion, and Google 3D Tiles.
- `bindCache(dbName).cachePut` writes `{ key, t, bytes, data }`. After every 50 puts it calls `evictIfNeeded`, which looks at `navigator.storage.estimate()` and then deletes up to 500 oldest rows. In Node tests there is no IndexedDB, so evict is untested.
- Export a **pure** helper that tests can call without IndexedDB.

## Steps
1. In `src/map/MapCache.ts`, add and export `evictOldest(entries, capBytes)` where `entries` is an array of `{ key, t, bytes }` (copy, do not mutate the input). While `sum(bytes) > capBytes`, drop the oldest by `t` (stable: lower `t` first). Return the list of keys to delete and the remaining entries. This is the LRU used by both IndexedDB and a future exe `window.mapCache`.
2. Change `evictIfNeeded` so that, when it can scan the store, it evicts using recorded `row.bytes` and `CACHE_CAP_BYTES` (still also trim if `estimate.usage` exceeds 80% of quota — keep that safety net).
3. In `tests/run.ts`, add cases: (a) under cap, nothing evicted; (b) over cap, oldest keys go first until under cap; (c) `mayPersist` still blocks the three imagery families. Do not delete existing tests.

## Acceptance
- `npm test` covers the new helper and still covers `mayPersist`.
- `npm run build` passes.
- Comments at the top of `MapCache.ts` still say: cache-first callers, 16 GB LRU, no persist of Bing / Cesium ion / Google 3D Tiles, exe may attach `window.mapCache`.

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
