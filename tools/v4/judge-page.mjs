// Runs only inside the disposable CDP page. All changes die on navigation.
export function take(MS, scene, variant, yard) {
  const H = window.__media;
  const bad = variant === 1;
  const tick = () => H.frame - clip.start;
  const events = [];
  const clip = {
    id: 'take', shake: true, seed: 914,
    hour: ({ street: 23, canal: 17, court: 9, odell: 9, bridge: 15, quay: 8 })[scene] ?? 12,
    weather: scene === 'street' ? 'rain' : 'clear',
    async setup(M, { G, g }) {
      g.renderer.autoRes = false;
      await g.lateAssets();
      if (scene === 'strike' || scene === 'quay') {
        MS.arm(G, g, 10, 'shop_blade');
        const dock = scene === 'quay';
        this.mob = await MS.duel(G, g, 'pallet', {
          ...(dock ? {x: 46, z: 184, yaw: Math.PI} : {}),
          hpMul: 1, dist: 2.65, zoom: .82, pitch: .18, off: dock ? -.95 : .99,
        });
        this.mob.gcd = 6;
        const resolve = g.combat.strikeTarget.bind(g.combat);
        g.combat.strikeTarget = (h, mult, o) => {
          if (h !== this.mob || o.source !== 'melee') return resolve(h, mult, o);
          events.push(['contact', tick(), h.hp]);
          const seed = 612 + (tick() > 90 ? 1 : 0);
          const apply = () => {
            H.seed(seed); // same damage roll even if several frames elapsed
            const damage = resolve(h, mult, o);
            events.push(['damage', tick(), h.hp, damage]);
            return damage;
          };
          // Defer the actual target transaction including recoil, hit-stop, HP and sparks.
          if (bad && scene === 'strike') {
            this.pending = { due: tick() + 32, apply };
            return 0;
          }
          return apply();
        };
      } else {
        if (scene === 'road' || scene === 'court') {
          const { navigation } = await import('/src/systems/navigation.ts');
          navigation(g).pin = scene === 'court' ? {x:70,z:-9,label:'Proving Yard'} : {x:-22,z:-10,label:'Brasswick'};
        }
        const routes = {
          road: [-57, 0, -24, 0, .14, .98],
          street: [-65, 2, -34, 2, .08, .91],
          turn: [-61, 38.4, -49, 38.4, .17, 1.23],
          odell: [-42, -2, -18, -2, bad ? .22 : .09, 1],
          court: [30, 6, 91, -8, bad ? .22 : .09, 1],
          canal: [-72, .3, -98, .3, .13, bad ? 1.18 : .85],
          bridge: [-15, 0, 18, 0, .18, 1],
        };
        const [x,z,tx,tz,pitch,zoom] = routes[scene];
        await MS.vista(G,g,x,z,tx,tz,{pitch,zoom});
      }
      if (scene === 'turn' && bad) {
        // Bypass the lens sweeps only, leaving movement and world collision intact.
        const rig = g.cameraRig;
        const update = rig.update.bind(rig);
        rig.update = (...args) => {
          const { physics, occ } = rig;
          const cast = physics.spherecast;
          rig.occ = null;
          physics.spherecast = () => null;
          try { return update(...args); }
          finally { physics.spherecast = cast; rig.occ = occ; }
        };
      }
      if (scene === 'street' && bad) {
        const update = g.env.update.bind(g.env);
        g.env.update = (...args) => {
          update(...args);
          if (tick() >= 53 && tick() < 153) yard[8] = yard[17] = 0;
        };
      }
      G.quiet();
    },
    async act() { this.start = H.frame; },
    each(M, { g }) {
      if (!M.acting) return;
      const t = tick();
      if (this.pending?.due === t) { this.pending.apply(); this.pending = null; }
      if (this.mob) {
        if (t === 34 || t === 113) g.input.press('attack');
        if (t === 38 || t === 117) g.input.release('attack');
      } else if (scene === 'turn') {
        const u = Math.min(1, Math.max(0, (t-10)/155));
        g.cameraRig.yaw = -Math.PI/2 + Math.PI*u*u*(3-2*u);
      } else {
        if (t === 6) g.input.keys.add('KeyW');
        if (t === 165) g.input.keys.delete('KeyW');
        if (scene === 'road' && bad)
          document.querySelector('.gmark').style.visibility = t >= 45 && t < 155 ? 'hidden' : '';
      }
    },
    sample() {
      const g = window.game, m = document.querySelector('.gmark'), css = getComputedStyle(m);
      const visible = el => el?.checkVisibility({opacityProperty:true,visibilityProperty:true});
      const plates = [...g.hud.plates].filter(([,p])=>p.shown && visible(p.root))
        .map(([id,p])=>[id,p.root.innerText,p.root.className]).sort();
      const box = m.querySelector('b').getBoundingClientRect();
      const hud = {plates, prompt:visible(g.hud.ibtn) ? g.hud.ibtn.innerText : '',
        tracker:visible(g.hud.tracker) ? g.hud.tracker.innerText : '',
        style:m.className, opacity:+css.opacity, text:m.innerText,
        onScreen:visible(m) && box.left>=0 && box.top>=0 && box.right<=innerWidth && box.bottom<=innerHeight};
      // Reproduce the retired route for UI diagnosis only. Observe the plate
      // projection and exclusions after layout without changing placement.
      let diagnostic;
      if (scene === 'odell') {
        const p = g.hud.plates.get('nquest1');
        if (p) {
          const w=p.w*p.sc+6, h=p.h*p.sc+3, k=g.hud.keep, collisions=[];
          for(let i=0;i<k.length;i+=4) if (p.x+w/2>k[i] && p.x-w/2<k[i+2] &&
            p.y>k[i+1] && p.y-h<k[i+3]) collisions.push(k.slice(i,i+4));
          diagnostic = {x:p.x,y:p.y,w,h,shown:p.shown,collisions,lead:g.hud.nearNpc};
        }
      }
      return {diagnostic,hud,t:tick(), pos:g.player.pos.toArray(), lens:g.camera.position.toArray(),
        hp:this.mob?.hp, events:events.splice(0), gain:yard[8], marker:m.innerText,
        shown:m.classList.contains('on') && css.visibility === 'visible' && +css.opacity > .5,
        transform:m.style.transform, lost:g.glLost, paused:g.paused};
    },
  };
  return clip;
}
