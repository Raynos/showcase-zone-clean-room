import { Vector3 } from 'three';
import { RB } from './atlas';
import type { Ribbons } from './ribbons';

const eye = new Vector3(), axis = new Vector3(), across = new Vector3();

/** A continuous hot jet leaves the nozzle. Its outer flame entrains air and rolls upward. */
export function drawWelderPlume(ribbons: Ribbons, camera: Vector3, nozzle: Vector3, mouth: Vector3, yaw: number,
    range: number, halfAngle: number, age: number, envelope: number) {
  const sway = Math.sin(age*5.1)*halfAngle*.58;
  axis.set(Math.sin(yaw+sway),-.09,Math.cos(yaw+sway)).normalize();
  eye.subVectors(camera,nozzle).normalize();
  across.crossVectors(axis,eye);
  if (across.lengthSq()<.001) across.set(axis.z,0,-axis.x);
  across.normalize();
  for (let strand=0;strand<3;strand++) {
    const pilot = strand===2, fraction=pilot ? .24 : strand===1 ? .69 : .94;
    const span = range*fraction*envelope;
    let open=false;
    for (let i=0;i<=12;i++) {
      const u=i/12;
      const wave=Math.sin(u*15-age*17+strand*2.6);
      const turn=pilot ? 0 : u*u*(.09+.13*wave)*(strand===0 ? 1 : -1);
      const lead=span*(1-Math.exp(-8*u))/8;
      const x=nozzle.x+axis.x*span*u+axis.z*turn+(mouth.x-axis.x)*lead;
      const y=nozzle.y+axis.y*span*u+(mouth.y-axis.y)*lead+u*u*(pilot ? .03 : .41)+u*u*.048*wave;
      const z=nozzle.z+axis.z*span*u-axis.x*turn+(mouth.z-axis.z)*lead;
      const width=(.026+(pilot ? .065 : strand===1 ? .19 : .30)*
        Math.sin(Math.PI*u)**.7*(.80+.20*wave))*envelope;
      const lens=Math.hypot(x-camera.x,y-camera.y,z-camera.z);
      if(lens<.48+width) { open=false;continue; }
      if(!open) { ribbons.imBegin();open=true; }
      const alpha=Math.min(1,(1-u)*4.3)*Math.min(1,(lens-width-.48)*2.8);
      // A narrow pale pilot, copper-orange body and dark red trailing edges.
      const r=pilot ? 1.20 : strand===1 ? 1.13 : .80;
      const g=pilot ? .80 : strand===1 ? .39-.19*u : .24-.19*u;
      const b=pilot ? .36 : strand===1 ? .065 : .037;
      ribbons.imPoint(x-across.x*width,y-across.y*width,z-across.z*width,
        x+across.x*width,y+across.y*width,z+across.z*width,u*1.6-age*.85,
        r,g,b,alpha*(pilot ? .78 : .84),pilot ? RB.TRACER : RB.SMOKE,
        pilot ? .02 : .05+.19*u,.04,pilot ? .65 : .16);
    }
  }
}
