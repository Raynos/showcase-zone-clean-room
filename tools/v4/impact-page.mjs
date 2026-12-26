/**
 * B3 contact check, for a disposable dev profile only. Changes equipment,
 * level, encounters and position. Open /?dev&q=medium at 852 x 393, wait
 * for game.started, then evaluate this file in that page. For example
 *
 *   agent-browser eval --stdin < tools/v4/impact-page.mjs
 *   agent-browser eval 'impactAudit.run()'
 *   agent-browser wait --fn 'impactAudit.done' --timeout 720000
 *   agent-browser eval 'impactAudit.summary()'
 *
 * The game runs on its own animation clock, with real rigs, inputs, camera,
 * shaders, recoil, attack and reload timings. The hero is invulnerable and
 * each target has enough health to survive ten hits. Melee targets fight
 * normally. A ranged target holds its ground, but can recoil and stagger.
 * Follow it between shots when knockback carries it over the ridge.
 *
 * This measures the lit pixels at each connection on the world canvas.
 * Inspect HUD overlap, animation, hand placement and deaths separately.
 */
(() => {
  if (!location.search.includes('dev') || !window.game?.started) throw Error('Use a fresh dev game');
  const g = window.game, ai = g.mobs, hero = g.player, c = g.combat, st = g.state, input = g.input;
  const canvas = g.renderer.gl.domElement, patch = document.createElement('canvas');
  patch.width = patch.height = 24;
  const ctx = patch.getContext('2d', { willReadFrequently:true });
  const project = p => {
    const q = p.clone().project(g.camera);
    return [Math.round((1 + q.x) * innerWidth / 2), Math.round((1 - q.y) * innerHeight / 2), q.z];
  };
  function sample(point) {
    const [x, y, z] = project(point), scale = canvas.width / innerWidth;
    const framed = x > 24 && x < innerWidth - 24 && y > 40 && y < innerHeight - 35 && z > 0 && z < 1;
    if (!framed) return { x, y, lit:0 };
    ctx.drawImage(canvas, (x-12)*scale, (y-12)*scale, 24*scale, 24*scale, 0, 0, 24, 24);
    const pixels = ctx.getImageData(0,0,24,24).data;
    let lit = 0;
    for (let i=0; i<pixels.length; i+=4) {
      const r=pixels[i], green=pixels[i+1], b=pixels[i+2];
      if (green >= 154 && Math.max(r,green,b) + Math.min(r,green,b) >= 379 &&
          Math.hypot(i/4%24-12, Math.floor(i/96)-12) < 12) lit++;
    }
    return { x, y, lit };
  }

  // Distance of the spark to the segment of steel on the contact frame.
  function edgeDistance(point) {
    const w = hero.weaponModel, a = w.base.getWorldPosition(point.clone()), tip = w.tip.getWorldPosition(point.clone());
    if (c.kind === 'spear') a.lerp(tip, -2.55);
    const axis = tip.sub(a), t = point.clone().sub(a).dot(axis) / axis.lengthSq();
    return +a.addScaledVector(axis, Math.max(0,Math.min(1,t))).distanceTo(point).toFixed(3);
  }
  const weapons = ['shop_blade','rebar_pike','trainer_bow','bolt_driver','rivet_rifle',
    'bandsaw','jack_lance','tension_bow','twin_driver','rail_rifle','arc_cutter','stormrod','arcstring'];
  let plan, row, target, pending, started, tapAt, ranged, finish, count;
  const audit = window.impactAudit = {
    done:true, results:[],
    summary() {
      return this.results.map(r => ({
        weapon:r.id, target:r.kind, hits:r.hits.length,
        lit:r.hits.filter(h=>h.samples.some(s=>s.lit>=4)).length,
        frames:r.frames, elapsed:r.elapsed, reloadFrames:r.reloadFrames, drawFrames:r.drawFrames,
      }));
    },
    run(ids=weapons, n=10) {
      if (!this.done) throw Error('A run is active');
      this.done=false;
      this.results=[];
      count=n;
      plan=ids.flatMap(id=>[[id,'mite'],[id,'pallet']]);
      const random=Math.random, frame=g.frame, impact=g.fx.impact, shotImpact=g.fx.shotImpact;
      const record = (fn,melee) => function(point,...args) {
        if (row && row.hits.length<count) {
          const hit = { time:g.time, action:hero.action ?? hero.pose.shoot, samples:[] };
          if (melee) { hit.distance=edgeDistance(point); hit.pose=hero.actionT; }
          pending={ hit, point:point.clone() };
          row.hits.push(hit);
        }
        return fn.call(this,point,...args);
      };
      g.fx.impact=record(impact,true);
      g.fx.shotImpact=record(shotImpact,false);
      finish=()=>{
        input.release('attack'); input.release('aim');
        Math.random=random; g.frame=frame;
        g.fx.impact=impact; g.fx.shotImpact=shotImpact;
        this.done=true;
      };
      document.getElementById('dev')?.remove();
      st.god=true; g.env.forcedHour=g.env.hour=10.5;
      g.renderer.autoRes=false; g.renderer.resScale=1; g.renderer.resize(true);
      g.frame = time => {
        try {
          frame.call(g,time);
          step();
        } catch (error) { finish(); throw error; }
      };
      next();
      return true;
    },
  };
  function move(x,z) {
    hero.teleport(x,g.terrain.h(x,z),z,Math.PI/2);
    g.cameraRig.snap(-Math.PI/2,.13);
  }
  function next() {
    if (!plan.length) { finish(); return; }
    input.release('attack'); input.release('aim');
    const [id,kind]=plan.shift();
    ai.clear(); ai.camps=[]; ai.elites=[]; ai.spawnQueue=[]; ai.attackers.clear();
    c.resetForTest(); c.target=null; c.autoTargetOff=false;
    let seed=3129;
    Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    st.d.level=20; st.d.hp=st.maxHp; st.d.energy=st.maxEnergy;
    st.giveWeapon(id); st.equip(id,st.d.active); c.setHolster(false);
    if (st.weapon.id!==id) throw Error('Could not equip '+id);
    target=ai.spawn(kind,{level:1,x:31,z:-17,aggro:true});
    target.hp=target.maxHp=99999; target.yaw=-Math.PI/2;
    ranged=!['sword','spear'].includes(st.weapon.kind);
    if (ranged) { target.def={...target.def,speed:0}; target.gcd=1e6; }
    move(ranged?21:27.3,-17);
    c.target=target;
    tapAt=0; started=g.time; pending=null;
    row={ id,kind,hits:[],frames:0,drawFrames:0,reloadFrames:0 };
    audit.results.push(row);
  }
  function tap() { input.press('attack'); input.release('attack'); }
  function step() {
    const gun=c.shooter;
    row.elapsed=+(g.time-started).toFixed(3); row.frames++;
    if (gun.reloading) row.reloadFrames++;
    if (gun.drawing) row.drawFrames++;
    if (pending) {
      const { hit, point }=pending;
      hit.samples.push(sample(point));
      if (g.time-hit.time>=.08 || hit.samples.length===4) pending=null;
    }
    if ((row.hits.length>=count && !pending) || row.elapsed>Math.max(40,count*4)) { next(); return; }
    if (ranged) {
      if (!pending && target.pos.distanceTo(hero.pos)>12) { move(target.pos.x-9.5,target.pos.z); return; }
      // Track the aim as a player would, then wait for actual line of sight.
      const q=target.center(target.pos.clone()).project(g.camera);
      if (Math.abs(q.z)<1) {
        const tan=Math.tan(g.camera.fov*Math.PI/360);
        g.cameraRig.yaw-=Math.atan(q.x*tan*g.camera.aspect)*.79;
        g.cameraRig.pitch-=Math.atan(q.y*tan)*.79;
      }
    }
    if (row.elapsed<1.22 || row.hits.length>=count) return;
    if (!ranged) {
      if (g.time>tapAt) { tap(); tapAt=g.time+.155; }
    } else if (c.kind==='bow') {
      if (!gun.drawing && gun.fireCd<=0) input.press('attack');
      else if (gun.draw>.78 && gun.aim?.h===target) input.release('attack');
    } else if (!gun.reloading && gun.fireCd<=0 && gun.aim?.h===target) tap();
  }
  return true;
})();
