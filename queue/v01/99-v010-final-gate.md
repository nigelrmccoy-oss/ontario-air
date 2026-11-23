# OA 99 · v0.1.0 manual final gate

**Do not copy this file into `/mnt/240G/ai/coder/queue/pending/`.** The Game Coder daemon never pushes and never commits to `main`.

After prompts 01–16 have landed on `gamecoder/ontario-air-v01`:

1. `flock /tmp/nigian-heavy-tests.lock timeout 900 bash -lc 'cd /home/nig/ontario-air && npm test && npm run build'`
2. Run `node scripts/*.mjs --dry-run` for the bake scripts; none of them should open a network socket in dry-run.
3. Optional local playtest: `npm run dev` on port 5187, then **kill the server**. Check Options (size / Clear), ODbL footer, two scenarios, no invented Waterloo AQHI station, ESTIMATE labels on wildfire override and NPRI rates.
4. Run the Code Checker (the queue already ran it per prompt). Optionally `~/bin/code-check.sh` on the branch.
5. Human review of SOURCES.md vs the footer. Then Nigel (or the owning sim bot, if asked) commits any leftover docs and uses `gh` to merge/push and tag `v0.1.0` if he wants a release.

Do not docker exec overpass-ontario. Do not add API keys.
