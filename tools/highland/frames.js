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
    G.place(44.5, -16.9, -1.20);
    const m = G.spawn('pallet',37.1,-14.0,{level:6,aggro:true});
    G.camTrack(m,0.15,1.08,0.18);
    g.player.invuln = 60;
    await G.settleMobs();
    g.combat.target = m;
    await G.until(() => m.state === 'windup', 420);
    await G.frames(6); G.quiet();
  }},
  { id: 'hf3', n: 83, name: 'foundry-approach', hour: 13.6, async setup(G,g) {
    G.noCamps(); G.clearMobs(); G.level(8); G.weapon('bandsaw');
    G.place(50,22,-2.07);
    await G.secs(1.0);
    const elite=g.mobs.elites.map(entry=>entry.def).find(def=>def.id==='big_pallet');
    const m=G.spawn(elite.kind,47,16.8,{level:elite.level,variant:elite.variant,elite,aggro:true});
    g.player.invuln=60;
    await G.settleMobs();
    m.pos.copy(m.home);
    // Catch the tracked machine as it slews toward the approaching player.
    m.yaw=Math.atan2(g.player.pos.x-m.pos.x,g.player.pos.z-m.pos.z)-1.55;
    m.gcd=9; g.combat.target=m; g.player.sinceCombat=0; g.hideHud=true;
    G.face(m.pos.x,m.pos.z);
    const hero=g.player.pos;
    const forward=m.pos.clone().sub(hero); forward.y=0; forward.normalize();
    const right=forward.clone().set(-forward.z,0,forward.x);
    const lens=hero.clone().addScaledVector(forward,-2.70).addScaledVector(right,2.20);
    lens.y=G.ground(lens.x,lens.z)+1.47;
    const subject=hero.clone().addScaledVector(forward,4.8).addScaledVector(right,.30);
    subject.y=hero.y+1.04;
    g.cameraRig.startCine({pos:()=>lens,look:()=>subject,fov:51,letterbox:false},true);
    await G.frames(8);
    G.quiet();
    // Auxiliary HUD roots animate independently while combat is active.
    document.querySelector('#ui').style.display='none';
  }},
  { id: 'hf4', n: 84, name: 'freight-salvage', hour: 14.4, async setup(G,g) {
    G.noCamps(); G.clearMobs(); G.place(65, 20, 0);
    const center = g.player.pos.clone().set(47.9, 0, 18.5);
    center.y = G.ground(center.x, center.z);
    const drops = [['wire', -.6, -.16], ['scrap', -.13, -.3], ['lens', .45, -.21],
      ['scrip', -.38, .26], ['servo', .25, .24]];
    for (const [id, dx, dz] of drops) {
      const p = center.clone();
      p.x += dx; p.z += dz; p.y = G.ground(p.x, p.z);
      if (id === 'scrip') g.loot.scrip(p, 1, .001);
      else g.loot.item(p, id, 1, .001);
    }
    const lens = center.clone(); lens.x += .28; lens.z += 1.5; lens.y += 1.53;
    center.y += .075;
    g.cameraRig.startCine({pos:()=>lens,look:()=>center,fov:44,letterbox:false}, true);
    await G.secs(2.2); G.quiet();
    document.querySelectorAll('#hud, #dev').forEach(el=>el.style.visibility='hidden');
  }},
  { id: 'hf5', n: 85, name: 'lakeshore-skiff', hour: 10.1, async setup(G,g) {
    G.noCamps(); G.clearMobs(); G.place(-143,130,2.2);
    const target = g.player.pos.clone().set(-153.68,-.56,137.86);
    const lens = target.clone().add(g.player.pos.clone().set(-2.9,2.25,2.65));
    g.cameraRig.startCine({pos:()=>lens,look:()=>target,fov:52,letterbox:false},true);
    await G.secs(1.8); G.quiet();
    document.querySelectorAll('#hud, #dev').forEach(el=>el.style.visibility='hidden');
  }}
];
