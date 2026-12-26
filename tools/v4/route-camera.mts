// node --import tsx tools/v4/route-camera.mts
// Isolate the camera from AI randomness. Walk the real colliders, then frame
// a mite across a landed-drop collider on a clear, flat section of the street.
// Visibility here is geometric. Check thin trim and near fades in the renderer.
import { buildGame, close } from '../../tests/built-world';

const dt = 1 / 30;
let failures = 0;
try {
  const { game } = await buildGame();
  const { player, camera, physics, chunks, input } = game;
  // These controllers are installed dynamically by startSystems.
  type Door = { setDoor(open: boolean, snap: boolean): void };
  const rooms = game as unknown as {
    vault: { setDoor(index: number, open: boolean, snap: boolean): void };
    workings: Door;
    locks: Door;
  };
  const Rig = game.cameraRig.constructor as typeof import('../../src/core/camera').CameraRig;
  const v = (x: number, y: number, z: number) => player.pos.clone().set(x, y, z);
  const up = v(0, 1, 0);
  player.controllable = true;
  // Same half extents and mounting height as traffic.placeLanded.
  physics.addBox(-60, .95, 0, 1.15, 1.15, 1.15);
  physics.step(dt);
  for (const aspect of [844 / 390, 390 / 844]) {
    function check(name: string, start: number[], yaw: number, walk: number, aim?: number[]) {
      const rig = game.cameraRig = new Rig(camera, physics);
      rig.occ = chunks.camOcc;
      rig.setAspect(aspect);
      rig.snap(yaw);
      player.teleport(start[0], start[1], start[2]);
      physics.step(dt);
      const enemy = aim ? v(aim[0], aim[3] ?? 0, aim[1]) : null;
      const height = aim?.[2] ?? .7;
      const visible = (pt: typeof up) => {
        const p = pt.clone().project(camera), ray = pt.clone().sub(camera.position);
        const len = ray.length();
        ray.normalize();
        return Math.abs(p.x) < .97 && Math.abs(p.y) < .92 && Math.abs(p.z) < 1 && len > 1.25
          && !physics.raycast(camera.position, ray, len - .1)
          && chunks.camOcc.wall(camera.position, ray, len - .1) === null;
      };
      let hidden = 0, blocked = 0, steep = 0, closest = Infinity;
      const pos = player.pos;
      for (let i = 0; i < 90; i++) {
        input.moveX = 0;
        input.moveY = i < Math.abs(walk) ? Math.sign(walk) : 0;
        rig.setStick(input.moveX, input.moveY);
        player.update(dt);
        physics.step(dt);
        input.endFrame();
        const focus = pos.clone().add(up);
        rig.update(dt, focus, {
          lookX: 0, lookY: 0, zoom: 0, moveHeading: player.moveHeading, speed: player.speed2d,
          latch: i < Math.abs(walk), aimTarget: enemy, aimHeight: height, meleeDuel: !!enemy, danger: !!enemy,
        });
        closest = Math.min(closest, focus.distanceTo(camera.position));
        if (![.85, 1.25, 1.6].some(y => visible(pos.clone().addScaledVector(up, y)))) hidden++;
        // Allow half a second to acquire the target.
        if (enemy && i >= 15) {
          if (![.56, .88].some(y => visible(enemy.clone().addScaledVector(up, height * y)))) blocked++;
          if (height >= 3 && camera.getWorldDirection(v(0, 0, 0)).y < -.965) steep++;
        }
      }
      const moved = Math.hypot(pos.x - start[0], pos.z - start[2]);
      const passed = closest > 1.25 && !hidden && !blocked && !steep && (!walk || moved > 3) && (!game.interior || !walk || Math.abs(pos.z - start[2]) > 6);
      if (!passed) failures++;
      console.log(JSON.stringify({ name, portrait: aspect < 1, hidden, blocked, steep, closest, moved, end: pos.toArray(), passed }));
    }
    for (const s of [-1, 1]) {
      for (const x of [12.9, 13.1, 13.3]) check('timber ' + s + '/' + x, [x, .05, 0], s > 0 ? Math.PI : 0, 54);
    }
    check('east road', [2, .05, 0], -Math.PI / 2, 72);
    check('back out by stable', [-102.31, .05, 8.49], 1.86, -40);
    check('stable window', [-96.64, .05, 10.49], 1.57, 0);
    check('rock ascent', [-159.27, 11.51, -176.23], .21, 84);
    check('rock rail', [-163.11, 20.89, -194.12], .09, 50);
    check('drop behind', [-58.4, .05, 0], -Math.PI / 2, 0, [-55, 0]);
    check('drop between', [-62, .05, 0], -Math.PI / 2, 0, [-57.6, 0]);
    check('drop corner', [-61.8, .05, -.7], -Math.PI / 2, 0, [-58.2, -.8]);
    check('drop near', [-62.8, .05, 0], -Math.PI / 2, 0, [-58.4, 0]);
    check('drop approach', [-62.8, .05, 0], -Math.PI / 2, 0, [-57, 0]);
    check('clear duel', [-53, .05, 0], -Math.PI / 2, 0, [-50, 0]);
    // Condensed trajectories from live fights. Score from first acquisition, including
    // the frame on which the second attacker becomes the new threat.
    function coverage(name: string, yaw: number, count: number,
      sample: (i: number) => { focus: typeof up; target: typeof up; height: number; danger: boolean },
      { step = 1/60, pitch = .2, checkStrip = false } = {}) {
      const rig = game.cameraRig = new Rig(camera, physics);
      rig.occ = chunks.camOcc;
      camera.fov = aspect < 1 ? 64 : 52;
      rig.setAspect(aspect);
      rig.snap(yaw, pitch);
      const seen = (point: typeof up, margin = 1) => {
        const ray = point.clone().sub(camera.position), len = ray.length();
        const ndc = point.clone().project(camera);
        ray.normalize();
        return Math.max(Math.abs(ndc.x), Math.abs(ndc.z)) < 1 && Math.abs(ndc.y) < margin &&
          !physics.raycast(camera.position, ray, len - .1) && chunks.camOcc.wall(camera.position, ray, len - .1) === null;
      };
      let missed = 0, dangerMissed = 0, dangerFrames = 0;
      for (let i = 0; i < count; i++) {
        const {focus, target, height, danger} = sample(i);
        rig.update(step, focus, {lookX:0, lookY:0, zoom:0, speed:0, moveHeading:null,
          aimTarget:target, aimHeight:height, meleeDuel:true, danger});
        if (danger) dangerFrames++;
        const margin = checkStrip && danger ? .5 : 1;
        if (!seen(focus, margin) || !seen(target.clone().addScaledVector(up, height * .56), margin)
          || (checkStrip && danger && !seen(target.clone().addScaledVector(up, height), margin))) {
          missed++;
          if (danger) dangerMissed++;
        }
      }
      const passed = missed <= count * .05 && !dangerMissed;
      if (!passed) failures++;
      console.log(JSON.stringify({ name, portrait:aspect<1, count, missed, dangerFrames, dangerMissed, passed }));
    }
    const drop = physics.toggle(physics.addBox(42, game.terrain.h(42, 0)+.95, 0, 1.15, 1.15, 1.15));
    physics.step(dt);
    coverage('drop flank and switch', -Math.PI/2, 106, i => {
      const focus = v(37.5,1.02,0);
      if (i < 80) return {focus, target:v(38.11,-.09,3.45).lerp(v(37.1,0,1.21),Math.min(1,i/41)),
        height:.7, danger:i>=41};
      const t = Math.min(1,(i-80)/11);
      return {focus, target:v(38.7,-.06,-1.85).lerp(v(37.5,0,0),t), height:1.66-.96*t, danger:i<94};
    });
    physics.remove(drop);
    // Closed g56, one metre east of the blade. Replay the mortar and
    // three burst wind-up windows from the 30 Hz Rivet Row trace. Keep
    // the head below the boss strip and Rook above the attack controls.
    const ground = (x: number) => game.terrain.h(x, -165);
    coverage('Old Reliable at freight gate', -Math.PI/2, 236, i => ({
      focus:v(121, ground(121)+1, -165),
      target:v(132, ground(132), -165 + i * .007),
      height:1.9 * 1.55,
      danger:(i>=30 && i<55) || (i>=90 && i<112) || (i>=163 && i<185) || i>=232,
    }), {step:1/30, pitch:.13, checkStrip:true});
    // Plumb Line Prime winds up a dive at the foot of the hillside.
    for (const [x, z] of [[175, 93], [175.85, 91.77]]) {
      coverage('Plumb Prime downhill ' + x, -Math.PI/2, 55, i => ({
        focus:v(x, game.terrain.h(x, z)+1, z),
        target:v(185, game.terrain.h(185, 93), 93),
        height:2.5 * 1.55, danger:i>=30,
      }), {step:1/30, pitch:.13, checkStrip:true});
    }
    // Use the actual sliding door colliders. With the door shut the
    // player has only 40 cm of space between their centre and the wood.
    const inside = (id: string | null) => { game.interior = id; chunks.show(id); };
    inside('vault');
    rooms.vault.setDoor(3, false, true);
    for (const x of [197.4, 200, 202.6]) {
      check('Warden shut ' + x, [x, -53.97, -43.7], 0, 0, [200, -47, 3.2, -54]);
    }
    coverage('Warden roll-through', -.58, 144, i => {
      const t = Math.min(1, Math.max(0,(i-20)/29));
      return {focus:v(197.4,-52.97,-43.7).lerp(v(201.05,-52.97,-49.27),t),
        target:v(200,-54,-47), height:3.2, danger:i>=61 && i<122};
    });
    rooms.vault.setDoor(3, true, true);
    for (const x of [197.5, 200, 202.5]) check('Warden open ' + x, [x, -53.97, -40], 0, 50);
    inside('workings');
    check('last stair', [117.2, 164.05, 51], 0, 58);
    check('stair corner', [118.82, 164.05, 44.4], -2.2, 0, [121, 46, 2.1, 164]);
    rooms.workings.setDoor(false, true);
    check('Crown shut', [124, 167.53, 34.3], 0, 0, [124, 30, 2.47, 167.5]);
    rooms.workings.setDoor(true, true);
    for (const x of [122.8, 124, 125.2]) check('Crown open ' + x, [x, 167.53, 38], 0, 50);
    inside('locks');
    rooms.locks.setDoor(true, true);
    for (const x of [96.8, 98, 99.2]) check('Locks open ' + x, [x, -56.55, 161.5], Math.PI, 50);
    inside(null);
  }
} finally {
  await close();
}
if (failures) process.exitCode = 1;
