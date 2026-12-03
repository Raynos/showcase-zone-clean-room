// The blind critic's six extra cameras, and every resident in conversation.
// Loaded by tools/critic/shoot.sh after tools/golden/lib.js; a shot's file name is "<n>-<name>".
const open = (n, name, hour, px, pz, tx, tz, o = {}) => ({ n, name, what: name, hour, async setup(G, g) {
  if (hour > 6) { G.noCamps && G.noCamps(); G.clearMobs && G.clearMobs(); }
  G.place(px, pz, Math.atan2(tx - px, tz - pz));
  G.camBehind(tx, tz, o.pitch ?? 0.14, o.zoom ?? 1.4);
  await G.secs(2.5); G.quiet();
} });
const vault = (n, name, x, y, z, tx, tz) => ({ n, name, what: name, async setup(G, g) {
  G.level(12);
  g.hooks.enterVault();
  await G.until(() => g.interior === 'vault' && !g.travelling, 600);
  await G.secs(0.5);
  g.player.teleport(x, y, z, Math.atan2(tx - x, tz - z)); g.player.invuln = 60;
  G.clearMobs && G.clearMobs();
  G.camBehind(tx, tz, 0.12, 1.5);
  await G.secs(2); G.quiet();
} });
// resident i of the game's list, met from 2 m in front, four seconds into the greeting
const resident = (i) => ({ n: 400 + i, name: 'resident-' + i, what: 'cast', hour: 9.5, async setup(G, g) {
  const p = g.npcs.list[i]; if (!p) { G.notes.push('none'); return; }
  G.level(12);
  const ry = p.yaw ?? p.ry ?? (p.group ? p.group.rotation.y : 0) ?? 0;
  G.place(p.x + Math.sin(ry) * 2.0, p.z + Math.cos(ry) * 2.0, 0); G.face(p.x, p.z);
  G.clearMobs && G.clearMobs();
  await G.secs(0.5);
  G.use('npc_' + p.id);
  await G.secs(4); G.quiet();
} });
const GOLDEN_SCENES = [
  open(72, 'n-physics', 0.2, -128, -92, -150, -104, { pitch: 0.18, zoom: 1.3 }),
  open(74, 'n-hover', 0.2, -50, 190, -70, 188, { pitch: 0.3, zoom: 1.6 }),
  vault(92, 'v-logic', 200, -69.8, 57, 200, 30),
  vault(93, 'v-combat', 200, -69.8, 23, 200, -8),
  open(113, 't-hover-c', 15, -30, 215, -80, 170, { pitch: 0.22, zoom: 1.6 }),
  open(114, 't-slag-a', 13, 150, 40, 200, 60, { pitch: 0.12 }),
];
for (let i = 0; i < 40; i++) GOLDEN_SCENES.push(resident(i));
window.GOLDEN.scenes = GOLDEN_SCENES;
