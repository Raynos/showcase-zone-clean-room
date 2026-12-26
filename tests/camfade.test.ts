import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ShaderLib } from 'three';
import type { Game } from '../src/game';
import { GU, WorldMaterial } from '../src/gfx/material';
import { HeroSightLine, startCamFade } from '../src/systems/camfade';

const lens = { x: 0, y: 1.7, z: 5 }, feet = { x: 0, y: 0, z: 0 };

test('A passing head uses neutral lens and post cutouts while Rook retains the live ones', () => {
  function inspect(wholeBodyFade: boolean) {
    const m = new WorldMaterial({ rim: true });
    m.wholeBodyFade = wholeBodyFade;
    const shader = { ...ShaderLib.standard, uniforms: { ...ShaderLib.standard.uniforms } };
    m.onBeforeCompile(shader as Parameters<typeof m.onBeforeCompile>[0], {} as Parameters<typeof m.onBeforeCompile>[1]);
    return { shader, key: m.customProgramCacheKey() };
  }
  const npc = inspect(true), hero = inspect(false);
  assert.equal(npc.key, hero.key);
  assert.equal(npc.shader.fragmentShader, hero.shader.fragmentShader);
  assert.equal(hero.shader.uniforms.uNearFade, GU.uNearFade);
  assert.equal(hero.shader.uniforms.uHeroV, GU.uHeroV);
  assert.notEqual(npc.shader.uniforms.uNearFade, GU.uNearFade);
  assert.notEqual(npc.shader.uniforms.uHeroV, GU.uHeroV);
  assert.equal(npc.shader.uniforms.uNearFade.value.y, 0);
  assert.equal(npc.shader.uniforms.uHeroV.value.w, 0);
});

test('Crossings only affect Rook’s projected silhouette between the hero and the lens', () => {
  const line = new HeroSightLine();
  line.reset(lens, feet);
  const cover = (x: number, z: number, y = 0) => line.amount(x, y, z, .27, 1.8);
  assert.equal(cover(.65, 3.85), 0, 'pedestrian at the edge of the opening shot');
  assert.equal(cover(0, 5.3), 0, 'behind lens');
  assert.equal(cover(0, -.3), 0, 'behind player');
  assert.equal(cover(0, 0), 0, 'beside player');
  assert.equal(cover(0, 2.5, 5), 0, 'upper level');
  assert.equal(cover(0, 2.5), 1);
  assert.ok(cover(.25, 2.5) > .3 && cover(.25, 2.5) < .7);
  assert.equal(line.lensClearance(.2, 0, 3.8, 1.8), 1, 'intact straw hat at 1.2m');
  assert.equal(line.lensClearance(.27, 0, 5, 1.8), 0, 'brim crosses the lens');
  assert.equal(line.lensClearance(.27, 0, 5.1, 1.8), 0, 'hold until pack clears');
  assert.ok(line.lensClearance(.2, 0, 4.55, 1.8) > 0 && line.lensClearance(.2, 0, 4.55, 1.8) < 1);
});

test('Body and hand prop blend together without an alpha hash and restore the opaque path', () => {
  const material = () => ({ opacity: 1, alphaHash: false, transparent: false });
  const body = material(), cargo = material();
  const pedestrian = {
    x: 0, z: 2.5, y: 0, height: 1.8, fade: 1, lod: 0,
    rig: { materials: [body, cargo] },
  };
  const game = {
    hooks: {}, npcs: { list: [pedestrian] }, mobs: { list: [] },
    player: { pos: feet }, camera: { position: lens }, cameraRig: { eyeAmount: 0, cineAmount: 0 },
  } as unknown as Game;
  startCamFade(game);
  const step = () => {
    game.hooks.camFade(1 / 24);
    assert.deepEqual(body, cargo);
    assert.equal(body.alphaHash, false);
    return body.opacity;
  };
  const entry = step();
  assert.ok(entry < 1 && entry > .45);
  assert.ok(step() < entry);
  for (let i = 0; i < 10; i++) step();
  assert.ok(body.transparent && Math.abs(body.opacity - .22) < .001);
  pedestrian.x = .7;
  const exit = step();
  assert.ok(exit > .22 && exit < 1);
  for (let i = 0; i < 8; i++) step();
  assert.equal(body.opacity, 1);
  assert.equal(body.transparent, false);
  pedestrian.x = 0;
  step();
  pedestrian.fade = body.opacity = cargo.opacity = .47;
  body.alphaHash = cargo.alphaHash = true;
  game.hooks.camFade(1 / 24);
  assert.equal(body.opacity, .47, 'resident schedule has ownership');
  assert.equal(body.alphaHash, true);
  assert.equal(body.transparent, false);
});
