import * as THREE from 'three';
import type { Reflector } from 'three/addons/objects/Reflector.js';
import type { Game } from '../game';
import { lightWater, liquidMat } from './energy';

const WATER_LAYER = 6;

/** An obliquely clipped reflection of the machinery surrounding the coolant
 * basin. Outside the yard or on the low tier, the same water reflects the sky. */
export function vatWater(game: Game, x: number, y: number, z: number, width: number, depth: number, bedDepth: number) {
  const water = liquidMat(0, 0x547467, 0x28544f, undefined, bedDepth);
  const surface = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), water);
  surface.name = 'Movers Run coolant';
  surface.rotation.x = -Math.PI / 2;
  surface.position.set(x,y,z);
  game.scene.add(surface);

  const bounds = new THREE.Box3(new THREE.Vector3(x-width/2-4,y-2,z-depth/2-5),
    new THREE.Vector3(x+width/2+4,y+13,z+depth/2+5));
  const box = new THREE.Box3(), clear = new THREE.Color();
  let probe: Reflector | undefined, loading: Promise<void> | undefined;
  let retryAfter = 0;
  async function prepare() {
    const { Reflector } = await import('three/addons/objects/Reflector.js');
    const mirror = new Reflector(surface.geometry, {textureWidth:256,textureHeight:256,multisample:0});
    const shader = mirror.material as THREE.ShaderMaterial;
    water.uniforms.textureMatrix = shader.uniforms.textureMatrix;
    water.uniforms.tDiffuse = shader.uniforms.tDiffuse;
    water.uniforms.uMirrorFade = {value:0};
    water.defines = {ENCLOSED_WATER:1};
    water.needsUpdate = true;
    shader.dispose();
    for (const object of game.chunks.group.children) {
      const geom = (object as THREE.Mesh).geometry;
      if (geom?.boundingBox && box.copy(geom.boundingBox).applyMatrix4(object.matrixWorld).intersectsBox(bounds))
        object.layers.enable(WATER_LAYER);
    }
    game.scene.traverse(o=>{if ((o as THREE.Light).isLight) o.layers.enable(WATER_LAYER);});
    mirror.getReflectionCamera(game.camera).layers.set(WATER_LAYER);
    probe = mirror;
  }
  surface.onBeforeRender = (renderer,scene,camera,geometry,material,group) => {
    if (camera !== game.camera) return;
    const fade = game.renderer.quality.name === 'low' ? 0 : 1-THREE.MathUtils.smoothstep(bounds.distanceToPoint(camera.position),36,64);
    if (!probe) {
      if (fade > 0 && performance.now() >= retryAfter) {
        loading ??= prepare().catch(()=>{
          retryAfter = performance.now() + 30000;
          loading = undefined;
        });
      }
      return;
    }
    water.uniforms.uMirrorFade.value = fade;
    if (fade <= 0) return;
    probe.matrixWorld.copy(surface.matrixWorld);
    const background = scene.background, alpha = renderer.getClearAlpha();
    renderer.getClearColor(clear);
    scene.background = null;
    renderer.setClearColor(0,0);
    surface.visible = false;
    try { probe.onBeforeRender(renderer,scene,camera,geometry,material,group); }
    finally {
      surface.visible = true;
      scene.background = background;
      renderer.setClearColor(clear,alpha);
    }
  };
  return {
    include(object: THREE.Object3D) { object.layers.enable(WATER_LAYER); },
    update() { lightWater(water,game.env); },
  };
}
