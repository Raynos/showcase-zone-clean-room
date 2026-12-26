// Run from /dev/robots.html with the actual production skins and rig code.
// await (await import('/art/robots/check-rigs.ts')).checkRigs()
import { SkinnedMesh, Vector3 } from 'three';
import { loadModels } from '../../src/gfx/models';
import { ROBOT_KINDS, makeRobot, type RobotKind, type RobotPose, type RobotRig } from '../../src/entities/robots';

// Highest full-detail triangle count among the pre-remaster outfits.
const budgets: Record<RobotKind, number> = {
  mite: 8618, pallet: 21208, drone: 6398, welder: 9992, riveter: 9378,
  sentry: 19888, warden: 16124, foreman: 13394, titan: 32682,
};
const rest: RobotPose = { action:'idle', t:0, time:1, speed:0, damage:0, charge:0, aimYaw:0, aimPitch:0, phase:1 };
function expect(ok: boolean, message: string) {
  if (!ok) throw Error(message);
}
function skin(rig: RobotRig) {
  const list: SkinnedMesh[] = [];
  rig.root.traverse(o => { if (o instanceof SkinnedMesh) list.push(o); });
  expect(list.length === 1,'Expected a single skin');
  return list[0];
}

// Use the real skinned vertices as an independent check of the contact solver.
// The index contains both levels of detail, only visit the active range.
function bounds(m: SkinnedMesh, joint?: string) {
  m.updateWorldMatrix(true,false);
  const g = m.geometry, index = g.index!, point = new Vector3();
  const used = new Uint8Array(g.attributes.position.count);
  const end = Math.min(index.count,g.drawRange.start+g.drawRange.count);
  let min = Infinity, max = -Infinity;
  for (let j=g.drawRange.start; j<end; j++) {
    const i = index.getX(j);
    if (used[i]) continue;
    used[i] = 1;
    if (joint && m.skeleton.bones[g.attributes.skinIndex.getX(i)].name !== joint) continue;
    m.getVertexPosition(i,point).applyMatrix4(m.matrixWorld);
    min = Math.min(min,point.y); max = Math.max(max,point.y);
  }
  return { min,max };
}
function distance(a: SkinnedMesh, b: SkinnedMesh) {
  let change = 0;
  a.skeleton.bones.forEach((bone,i) => {
    const other = b.skeleton.bones[i];
    change = Math.max(change,bone.position.distanceTo(other.position),bone.quaternion.angleTo(other.quaternion));
  });
  return change;
}

export async function checkRigs() {
  await loadModels(ROBOT_KINDS);
  let outfits = 0;
  for (const kind of ROBOT_KINDS) {
    for (const variant of ['normal','rare','night','elite','nightElite'] as const) {
      const r = makeRobot(kind,{variant});
      try {
        r.update(0,rest);
        const m = skin(r), g = m.geometry;
        const count = Math.min(g.index!.count,g.drawRange.count)/3;
        expect(count > 0 && count <= budgets[kind],kind+' '+variant+' triangle count '+count);
        for (let i=1; i<=24; i++) {
          r.update(.55/24,{ ...rest,action:'death',damage:1,t:i/24,aimYaw:.65,phase:3 });
        }
        r.root.updateMatrixWorld(true);
        const {min} = bounds(m);
        expect(Math.abs(min) < .012,kind+' '+variant+' wreck clearance '+min);
        outfits++;
      } finally { r.dispose(); }
    }
    const rigs = [0,1,2].map(() => makeRobot(kind,{variant:'normal'}));
    try {
      const [control,light,heavy] = rigs.map(skin);
      for (const r of rigs) r.update(0,rest);
      for (let i=0; i<2; i++) {
        for (let frame=0; frame<2; frame++) {
          rigs.forEach((r,j) => r.update(1/30,{ ...rest, damage:[0,.04,.23][j]*(1+i) }));
        }
        for (const [a,b] of [[control,light],[control,heavy],[light,heavy]]) {
          expect(distance(a,b) > .018,kind+' hit '+(i+1)+' had indistinguishable poses');
        }
      }
    } finally { rigs.forEach(r => r.dispose()); }
  }

  const titan = makeRobot('titan',{variant:'normal'});
  try {
    const m = skin(titan);
    for (let frame=0; frame<=32; frame++) {
      const plantedFist = frame >= 30;
      titan.root.rotation.x = -.12*frame/30;
      titan.root.scale.set(1.02,.94,1.02);
      titan.update(1/30,{...rest,action:plantedFist ? 'attack' : 'windup',cue:'slam',t:frame/30,plantedFist});
      titan.root.updateMatrixWorld(true);
      const shoe = bounds(m,'shoeR'), fixed = bounds(m,'foreL');
      expect(Math.abs(fixed.max-16.6) < .08,'Fixed hammer left the beam at '+frame);
      expect(shoe.max < 16.66 && shoe.min >= -.01,'Ram outside the hall at '+frame);
      if (plantedFist) expect(shoe.min < .02,'Ram missed the floor');
      expect(Math.abs(bounds(m,'shinR').min) < .01,'Boot lifted at '+frame);
    }
  } finally { titan.dispose(); }
  return { outfits, families:ROBOT_KINDS.length, ramFrames:33 };
}
