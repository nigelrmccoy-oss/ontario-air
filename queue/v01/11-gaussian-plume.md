---
repo: /home/nig/ontario-air
branch: gamecoder/ontario-air-v01
files: src/plume.ts src/sources.ts tests/run.ts
read: src/wind.ts SOURCES.md
ctx: 32k
title: OA 11: Pasquill–Gifford plumes on the wind grid
---
# OA 11 · Gaussian plume overlay kernel

Depends on: 08, 09. Files you may edit: `src/plume.ts` `src/sources.ts` `tests/run.ts` only. Do not edit `src/main.ts` here (prompt 12 draws the overlay).

## Goal
For each NPRI point source, a ground-level concentration can be sampled downwind using the existing Pasquill–Gifford Gaussian (`src/plume.ts`) and a wind sample. Document that a **steady** plume is wrong in shifting winds and is **not** an ozone chemistry model. Ozone must not be computed from this kernel.

## Current behaviour
- `gaussianPlumeConcentration` and `pasquillGiffordSigma` already exist and are tested for a single source.
- `src/sources.ts` may already have `PointSource` and `hourlyGPerS` from prompt 09 (if 09 failed or left a stub, add a minimal `PointSource` type here without inventing facilities — reuse `demoSources()` if present).

## Steps
1. In `src/plume.ts`, export `samplePlumeField(sources, wind, lon, lat, opts)` that sums inactive-chemistry pollutants (e.g. a SO2 or PM2.5 tracer) at ground level (`zM = 0`). Use `stabilityFromWind` if you can import it from `../wind.ts` **without** adding `src/wind.ts` to `files:` — imports for read-only are OK only if you do not edit that file. If the import would force a write to `wind.ts`, copy a one-line default stability `'D'` instead.
2. Assume stack height `hM` from a field on the source or a documented default (e.g. 80 m ESTIMATE) if missing. Calm winds already clamp `u` to 0.1 m/s in the kernel — keep that.
3. Extend `tests/run.ts` with: two identical sources produce ~twice one source at the same receptor; a receptor well upwind is near zero. Keep existing tests.

## Acceptance
- `npm test` includes the new cases and still passes the original plume case.
- `npm run build` passes.
- Comments name Turner Workbook and the ozone / shifting-wind limitations.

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
