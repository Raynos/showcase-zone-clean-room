import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MeshBasicMaterial } from 'three';
import { AudioDirector } from '../src/core/audio/director';
import { clockHands } from '../src/world/clock-hands';

test('all four dials stop at 4:12, follow time after repair and share one set of moving geometry', () => {
  const { mesh, setTime } = clockHands(new MeshBasicMaterial());
  const pos = mesh.geometry.attributes.position;
  const verify = (h: number) => {
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2, c = Math.cos(a), s = Math.sin(a);
      for (const minute of [false, true]) {
        const angle = h * Math.PI * (minute ? 2 : 1/6), length = minute ? 1.41 : .99;
        let best = Infinity;
        for (let j = 0; j < pos.count; j++) {
          const x = pos.getX(j), y = pos.getY(j), z = pos.getZ(j);
          if (x * s + z * c < 3.7) continue;
          const error = Math.hypot(x * c - z * s - length * Math.sin(angle), y - length * Math.cos(angle));
          best = Math.min(best, error);
        }
        assert.ok(best < .0001, 'dial ' + i + (minute ? ' minute' : ' hour') + ' at ' + h + ', error ' + best);
      }
    }
  };
  setTime(7.75, false);
  verify(4.2);
  const version = pos.version;
  setTime(18.2, false);
  assert.equal(pos.version, version);
  for (const h of [0, .25, 1, 4.2, 9.75, 12, 15.5, 18.75, 23.5, 0]) {
    setTime(h, true);
    verify(h);
  }
  assert.equal(mesh.geometry.attributes.position, pos);
  assert.equal(pos.version, version + 10);
  setTime(.0003, true);
  assert.equal(pos.version, version + 10);
  mesh.geometry.dispose(); mesh.material.dispose();
});

test('Brasswick ticking and hour strikes need both the restored strike and the heart, with no catch-up', () => {
  const flags: Record<string, number> = {};
  const game: any = { started: true, env: { hour: 7 }, player: { pos: {x:-65,y:2,z:0} },
    state: { flag: (k: string) => flags[k] ?? 0, d: { flags } }, mobs:{list:[]} };
  const audio: string[] = [];
  let ticking = false;
  const engine: any = {
    play(id:string) { if (id.startsWith('clock_')) audio.push(id); },
    loopKey() {},
    loopAt(id:string, _s:string, v:number) { if (id === 'clock') ticking = !!v; },
  };
  const director = new AudioDirector(engine,game) as any;
  const at = (hour: number) => { game.env.hour = hour; director.ambience(.1); return audio.splice(0); };
  assert.deepEqual(at(7), []);
  assert.deepEqual(at(8), []);
  flags.clock_repair = 5;
  assert.deepEqual(at(9), []);
  assert.equal(ticking, false);
  flags.shift_bell = 1;
  assert.deepEqual(at(9.9), []);
  assert.ok(ticking);
  assert.deepEqual(at(10), ['clock_chime',...Array(4).fill('clock_strike')]);
  assert.deepEqual(at(10.1), []);
  game.env.forcedHour = 17;
  assert.deepEqual(at(11), []);
  game.env.forcedHour = null;
  assert.deepEqual(at(23), []);
  assert.deepEqual(at(0), ['clock_chime',...Array(4).fill('clock_strike')]);
  assert.deepEqual(at(1), ['clock_chime','clock_strike']);
  game.cameraRig = {cine:{}};
  assert.deepEqual(at(2), []);
  game.cameraRig.cine = null;
  assert.deepEqual(at(2.1), []);
  game.interior = 'locks';
  assert.deepEqual(at(3), []);
  assert.equal(ticking, false);
  game.interior = '';
  flags.clock_repair = 4;
  assert.deepEqual(at(4), []);
  assert.equal(ticking, false);
});
