import * as THREE from 'three';
import { Geo } from '../geo';
import { WorldMaterial } from '../material';
import { T } from '../textures';

type Form = 'arrow' | 'bolt' | 'javelin' | 'orb';
const forms: Form[] = ['arrow', 'bolt', 'javelin', 'orb'];
const white = new THREE.Color(0xffffff);

function flightGeometry(form: Form) {
  const g = new Geo();
  // +Z is the velocity direction. The hit sample is at the nose of the model.
  g.rotateX(Math.PI / 2);
  if (form === 'orb') {
    g.mat(0xd4be9e, T.METAL).sphere(.112, 12, 8, { at: [0,-.17,0], scale: [1,1.48,1] });
    g.mat(0xfff0cc, T.FLAT, .8).cyl(.112,.112,.047,12,{at:[0,-.18,0]});
    g.mat(0x756b5c,T.METAL).cyl(.087,.065,.07,10,{at:[0,-.29,0]});
    return g.build();
  }

  const lance = form === 'javelin', quarrel = form === 'bolt';
  const length = lance ? 1.64 : quarrel ? .47 : .73;
  const head = lance ? .28 : quarrel ? .09 : .07;
  const radius = lance ? .023 : quarrel ? .013 : .008;
  g.mat(quarrel ? 0x73777a : 0xa0815b, quarrel ? T.METAL : T.TIMBER);
  g.cyl(radius,radius*.85,length-head,8,{at:[0,-(length+head)/2,0]});
  g.mat(0xabb2ac,T.METAL).cone(radius*(lance?3.1:2.2),head,4,{at:[0,-head/2,0],scale:[1,1,.52]});
  g.mat(0x93805e,T.BRASS).cyl(radius*1.30,radius*1.24,head*.24,8,{at:[0,-head,0]});
  if (lance) {
    g.mat(0x555955,T.METAL).cyl(radius,radius*.45,.09,8,{at:[0,-length+.04,0]});
  } else {
    // Raked vanes surround the nock; one ochre cock feather is visible in flight.
    for (let i=0;i<3;i++) {
      g.push().rotateY(i*Math.PI*2/3).translate(0,-length+.076,radius*.64).rotateX(-.12);
      g.mat(i===0?0xa46645:0xcebea0,T.FLAT).prism(.006,.029,quarrel?.074:.105,{rot:[Math.PI/2,0,0]});
      g.pop();
    }
  }
  return g.build();
}

/** Only the kinds currently in flight submit a mesh; the wave has its own shaped ribbon. */
export class FlightModels {
  private batches: Record<Form, THREE.InstancedMesh>;
  private tint = new THREE.Color();

  constructor(scene: THREE.Scene, capacity: number) {
    const material = new WorldMaterial();
    const makeBatch = (form: Form) => {
      const batch = new THREE.InstancedMesh(flightGeometry(form),material,capacity);
      batch.name = 'In flight / '+form;
      batch.count=0; batch.frustumCulled=false; batch.receiveShadow=true;
      batch.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      batch.setColorAt(0,white);
      scene.add(batch);
      return batch;
    };
    this.batches = {
      arrow: makeBatch('arrow'), bolt: makeBatch('bolt'),
      javelin: makeBatch('javelin'), orb: makeBatch('orb'),
    };
  }

  clear() { for (const form of forms) this.batches[form].count=0; }

  draw(kind: Form | 'shell' | 'wave', transform: THREE.Matrix4, color: number, special: boolean) {
    if (kind==='wave') return;
    const form=kind==='shell'?'orb':kind, batch=this.batches[form];
    const tint=form==='orb'?this.tint.setHex(color):special?this.tint.setHex(color).lerp(white,.62):white;
    batch.setMatrixAt(batch.count,transform);
    batch.setColorAt(batch.count,tint);
    batch.count++;
  }

  finish() {
    for (const form of forms) {
      const batch=this.batches[form];
      batch.visible=batch.count>0;
      if (batch.visible) {
        batch.instanceMatrix.needsUpdate=true;
        batch.instanceColor!.needsUpdate=true;
      }
    }
  }
}
