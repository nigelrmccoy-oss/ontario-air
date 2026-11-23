---
repo: /home/nig/ontario-air
branch: gamecoder/ontario-air-v01
files: src/main.ts src/style.css index.html
ctx: 32k
title: OA 01: Southern Ontario operator framing
---
# OA 01 · Southern Ontario camera and operator chrome

Depends on: none. Repo `/home/nig/ontario-air`, branch `gamecoder/ontario-air-v01`.
Files you may edit: `src/main.ts` `src/style.css` `index.html` only.

## Goal
The Three.js view is framed as a southern Ontario desk (Waterloo–GTA–Hamilton–Windsor), not a generic green plane. A viewer can tell they are over that corridor. The top bar stays compact so `#hud` and `#options` never cover the title.

## Current behaviour
- `src/main.ts` builds a 400×280 unit green `PlaneGeometry`, a perspective camera at `(0, 280, 220)`, and a dark green background. There are no place labels and no geographic scale.
- `#top` is a flex wrap header. `#hud` is `position:absolute; top: 3rem; left: 0.75rem`. `#options` starts `hidden`.
- The footer already mentions OSM / ECCC. Do not rewrite SOURCES.md here.

## Steps
1. In `src/main.ts`, treat 1 world unit as 1 km, origin near Kitchener–Waterloo (`43.45 N, 80.49 W`) on a local tangent plane. Place small labelled markers (THREE.Sprite or a CSS2D-free canvas overlay you already can do without a new dependency) for at least: Windsor, London, Hamilton, Toronto, Guelph, Kitchener. Use well-known city coordinates (WGS-84). Do not invent a Waterloo AQHI station marker — Waterloo has no official AQHI station; Kitchener and Guelph are the local sensors (a later prompt adds official stations).
2. Angle the camera so the corridor from Windsor to Toronto reads left-to-right or southwest-to-northeast. Keep the ground plane, just scale and colour it more like land/water (a slightly darker Lake Erie / Lake Ontario strip is enough; no real coastline bake in this prompt).
3. In `index.html` / `src/style.css` only: keep `#top` to one row at 1600×1000 if possible (the title may shrink). Do not let the header wrap over the canvas the way a tall flex-wrap would hide HUD. Add a one-line subtitle: unofficial desk, not affiliated with ECCC or the Province of Ontario.

## Acceptance
- Reload view (you may `npm run build`; do not leave a dev server running). Markers for the named cities are visible and roughly in relation (Windsor west/southwest of Toronto; Hamilton between Toronto and London).
- `npm test` and `npm run build` pass.
- No new dependencies.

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
