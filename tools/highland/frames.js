// Landscape review cameras. Load after tools/golden/lib.js.
window.GOLDEN.scenes = [
  { id: 'hf1', n: 81, name: 'instrument-court', hour: 9.5, async setup(G) {
    G.place(-8.5, -4.3, -1.47);
    G.cam(1.68, 0.035, 1.20);
    await G.secs(1.8);
    G.quiet();
    document.querySelectorAll('#hud, #dev').forEach(el => el.style.visibility = 'hidden');
  }},
  { id: 'hf2', n: 82, name: 'loaded-forks', hour: 15.2, async setup(G,g) {
    G.level(5); G.noCamps(); G.clearMobs();
    G.place(52, -16, 1.2);
    const m = G.spawn('pallet',55.6,-14.6,{level:6,aggro:true});
    G.camTrack(m,0.16,1.08,1.08);
    g.player.invuln = 60;
    await G.settleMobs();
    g.combat.target = m;
    await G.until(() => m.state === 'windup', 420);
    await G.frames(6); G.quiet();
  }}
];
