// Dev-server art board. Draw the same skinned, textured models used in Rook's hands.
import * as THREE from 'three';
import { makeWeaponModel } from '../../src/entities/humanoid/weapons';
import { WEAPON_ORDER } from '../../src/data/weapons';

export async function photographWeapons(game) {
  const gl = game.renderer.gl;
  const resolution = 320;
  const scene = new THREE.Scene();
  scene.environment = game.scene.environment;
  const key = new THREE.DirectionalLight(0xffeccd, 3.1);
  key.position.set(-3, 4, 2);
  const edge = new THREE.DirectionalLight(0xbccbda, 2.1);
  edge.position.set(2, 2, -3);
  scene.add(key, edge, new THREE.HemisphereLight(0xe0e8eb, 0x937659, 1.5));
  const target = new THREE.WebGLRenderTarget(resolution, resolution, { samples: 4 });
  target.texture.colorSpace = THREE.SRGBColorSpace;
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 30);
  const savedTarget = gl.getRenderTarget(), clearColor = gl.getClearColor(new THREE.Color());
  const clearAlpha = gl.getClearAlpha();
  const canvas = Object.assign(document.createElement('canvas'), { width:resolution, height:resolution });
  const ctx = canvas.getContext('2d');
  const image = ctx.createImageData(resolution, resolution);
  const pixels = new Uint8Array(image.data.length), point = new THREE.Vector3();
  const sheet = Object.assign(document.createElement('canvas'), { width:4*resolution, height:4*resolution });
  const painter = sheet.getContext('2d');
  const result = {};
  try {
    gl.setClearColor(0, 0);
    for (const id of WEAPON_ORDER) {
      const weapon = makeWeaponModel(id);
      const gun = weapon.kind === 'rifle' || weapon.kind === 'crossbow';
      scene.add(weapon.object);
      if (gun) weapon.object.rotation.x = -Math.PI / 2;
      scene.updateMatrixWorld(true);
      const vertices = [];
      weapon.object.traverse(mesh => {
        if (!mesh.isMesh || !mesh.visible) return;
        mesh.skeleton?.update();
        for (const i of new Set(mesh.geometry.index.array)) {
          vertices.push(mesh.getVertexPosition(i, new THREE.Vector3()).applyMatrix4(mesh.matrixWorld));
        }
      });
      const centre = new THREE.Box3().setFromPoints(vertices).getCenter(new THREE.Vector3());
      const bounds = new THREE.Box3();
      const aim = angle => {
        camera.position.set(-5*Math.cos(angle), .62, 5*Math.sin(angle)).add(centre);
        camera.lookAt(centre);
        camera.rotateZ(.62);
        camera.updateMatrixWorld();
      };
      for (let step = 0; step < 16; step++) {
        aim(.36 + step * Math.PI / 8);
        for (const vertex of vertices) bounds.expandByPoint(point.copy(vertex).applyMatrix4(camera.matrixWorldInverse));
      }
      const half = Math.max(Math.abs(bounds.min.x), bounds.max.x, Math.abs(bounds.min.y), bounds.max.y) * 1.055;
      camera.left = camera.bottom = -half;
      camera.right = camera.top = half;
      camera.updateProjectionMatrix();
      painter.clearRect(0,0,sheet.width,sheet.height);
      for (let step = 0; step < 16; step++) {
        aim(.36 + step * Math.PI / 8);
        gl.setRenderTarget(target);
        gl.clear();
        gl.render(scene, camera);
        gl.readRenderTargetPixels(target, 0, 0, resolution, resolution, pixels);
        for (let y = 0; y < resolution; y++) {
          const from = (resolution - y - 1) * resolution * 4;
          image.data.set(pixels.subarray(from, from + resolution * 4), y * resolution * 4);
        }
        ctx.putImageData(image, 0, 0);
        painter.drawImage(canvas, step % 4 * resolution, Math.floor(step / 4) * resolution);
      }
      result[id] = sheet.toDataURL('image/webp', .94).split(',')[1];
      scene.remove(weapon.object);
    }
  } finally {
    gl.setRenderTarget(savedTarget);
    gl.setClearColor(clearColor, clearAlpha);
    target.dispose();
  }
  return result;
}
