#!/usr/bin/env node
/**
 * Bake stub. v0.1 prompts replace this with a real public-source fetch (no keys).
 * Unit tests call this with --dry-run and must not hit the network.
 */
const dry = process.argv.includes('--dry-run');
if (dry) {
  console.log('dry-run: no network; bake is a stub until the Game Coder v0.1 prompts land');
  process.exit(0);
}
console.error('Refusing to fetch without --dry-run in the scaffold. See queue/v01/.');
process.exit(2);
