import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildGame, close, load } from './built-world';
import { CamOccluders } from '../src/core/camocc';

test('picking a melee target in a crowd', async t => {
  try {
    const { game:g } = await buildGame();
    const { cast } = await load<typeof import('../src/systems/ballistics')>('/src/systems/ballistics.ts');
    const { combat, camera:cam, cameraRig:rig, input } = g;
    const centre = cam.position.clone();
    const project = (pos: typeof centre, s: {x:number;y:number;d:number}) => {
      const point = pos.clone().project(cam);
      s.x = (1+point.x)*g.renderer.width/2;
      s.y = (1-point.y)*g.renderer.height/2;
      s.d = cam.position.z-pos.z;
      return point.z>0 && point.z<1 && Math.abs(point.x)<1.15 && Math.abs(point.y)<1.15;
    };
    Object.assign(g,{hud:{project}});
    g.player.teleport(65,30,78,Math.PI);
    g.started = true;
    g.paused = false;
    g.player.controllable = true;
    const pick = (x:number,y:number) => {
      const commit = input.prepareTap?.(x,y);
      assert.ok(commit);
      commit();
      return combat.target;
    };
    const robot = (x:number,z:number) => {
      const m = g.mobs.spawn('riveter',{level:4,x,z,floor:30,noLoot:true});
      m.yaw = m.rig.root.rotation.y = 0;
      m.pose.action = m.state = 'idle';
      for(let j=0;j<24;j++) m.rig.update(1/60,m.pose);
      m.rig.root.updateMatrixWorld(true);
      return m;
    };
    const far = robot(65,68), front = robot(65.14,74);
    far.center(centre);
    cam.position.set(65,centre.y,80);
    cam.lookAt(centre);
    cam.updateMatrixWorld();
    for (const [width,height] of [[393,852],[852,393],[1440,900]]) {
      Object.assign(g,{renderer:{width,height}});
      input.isTouch = width < 1000;
      cam.aspect=width/height; cam.fov=60; cam.updateProjectionMatrix();
      const x=width/2, y=height/2;
      await t.test(width+' × '+height+' · a foreground plate beats the exact centre behind it', () => {
        const dir = cam.getWorldDirection(centre.clone());
        assert.ok(cast(g,cam.position,dir,55)[0].h===front,'actual rendered plate on the ray');
        combat.target = null;
        assert.ok(pick(x,y)===front && combat.targetChosen);
        front.rig.root.visible = false;
        try { assert.ok(pick(x,y)===far); }
        finally { front.rig.root.visible = true; }
      });
      await t.test(width+' × '+height+' · a tap stays with a moving machine and lets a dead one go', () => {
        combat.target = far;
        const hit = input.prepareTap?.(x,y);
        assert.ok(hit && combat.target===far);
        const before=front.pos.x;
        try {
          front.pos.x+=2;
          hit();
          assert.ok(combat.target===front);
        } finally { front.pos.x=before; }
        const gone = input.prepareTap?.(x,y);
        combat.target = null;
        front.alive=false;
        try { gone?.(); assert.ok(combat.target===null); }
        finally { front.alive=true; }
      });
      await t.test(width+' × '+height+' · empty space keeps the previous pick, the body still responds', () => {
        combat.target = front;
        front.rig.root.visible = false;
        try {
          assert.ok(pick(x-69,y)===front,'no 70 px magnet around a distant machine');
          assert.ok(pick(x,y)===far);
        } finally { front.rig.root.visible = true; }
      });
      await t.test(width+' × '+height+' · cycling reaches a clear attacker first and can still return', () => {
        const occ = new CamOccluders();
        occ.addBox(65,centre.y,76,.7,3,.3); occ.finish();
        rig.occ = occ;
        const clear = robot(67.7,69);
        combat.target = null;
        try {
          (combat as any).cycle();
          assert.ok(combat.target===clear,'the nearest projection is behind a post');
          (combat as any).cycle();
          assert.ok(combat.target===front);
        } finally { rig.occ = null; clear.rig.root.visible = false; }
      });
      await t.test(width+' × '+height+' · neither cover nor a spawning machine takes the tap', () => {
        combat.target = null;
        const occ = new CamOccluders();
        occ.addBox(65,centre.y,76,3,3,.3); occ.finish();
        rig.occ = occ;
        try { assert.ok(pick(x,y)===null,'solid set hides both machines'); }
        finally { rig.occ = null; }
        front.state = 'spawn'; far.state = 'spawn';
        try { assert.ok(pick(x,y)===null); }
        finally { front.state = far.state = 'idle'; }
      });
    }
  } finally { await close(); }
});
