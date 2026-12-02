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
    G.place(38,25,-2.07);
    await G.secs(1.0);
    const elite=g.mobs.elites.map(entry=>entry.def).find(def=>def.id==='big_pallet');
    const m=G.spawn(elite.kind,33.8,17.9,{level:elite.level,variant:elite.variant,elite,aggro:true});
    g.player.invuln=60;
    await G.settleMobs();
    m.pos.copy(m.home);
    m.yaw=Math.atan2(g.player.pos.x-m.pos.x,g.player.pos.z-m.pos.z);
    m.gcd=9; g.combat.target=m; g.player.sinceCombat=0; g.hideHud=true;
    G.face(m.pos.x,m.pos.z);
    const hero=g.player.pos;
    const forward=m.pos.clone().sub(hero); forward.y=0; forward.normalize();
    const right=forward.clone().set(-forward.z,0,forward.x);
    const lens=hero.clone().addScaledVector(forward,-3.2).addScaledVector(right,1.17);
    lens.y=G.ground(lens.x,lens.z)+1.47;
    const subject=hero.clone().addScaledVector(forward,5.8).addScaledVector(right,.08);
    subject.y=hero.y+1.04;
    g.cameraRig.startCine({pos:()=>lens,look:()=>subject,fov:51,letterbox:false},true);
    await G.secs(.42);
    G.quiet();
    document.querySelectorAll('#hud, #dev').forEach(el=>el.style.visibility='hidden');
  }}
];
