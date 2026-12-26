import type { Game } from '../game';
import { HALF, TOWN } from '../world/layout';
import { NORTH_FACE } from '../world/northface';

type Project = (value: number) => number;
export const FACE_X = NORTH_FACE.x;

/** The headwall lies beyond the northern map edge. Draw it in elevation as
 * a margin illustration, separate from the path up the Rock. The fault
 * widens in three stages. Jack and trestle repairs still show broken stone. */
export function surveyShift(g: Game, c: CanvasRenderingContext2D, x: Project, z: Project, scale: number) {
  const stage = g.state.flag('shift_crack');
  const chapter = Math.min(13, g.state.flag('shift_chapter'));
  const party = !!g.state.flag('shift_party');
  const stroke = (points: number[][], line: string, width: number, fill?: string) => {
    c.strokeStyle = line; c.lineWidth = width; c.beginPath();
    c.moveTo(points[0][0],points[0][1]);
    for (let i=1;i<points.length;i++) c.lineTo(points[i][0],points[i][1]);
    if (fill) { c.closePath(); c.fillStyle = fill; c.fill(); }
    c.stroke();
  };
  c.save(); c.lineJoin = 'round';
  c.translate(x(FACE_X),z(-HALF+2)); c.scale(scale,scale);
  stroke([[-29,20],[-13,5],[-7,8],[-1,0],[7,4],[15,13],[20,12],[28,21],[10,19],[-7,21]],
    '#4e412d',1.1,'#d6bb88');
  stroke([[3,2],[7,4],[15,13],[20,12],[28,21],[6,17],[3,9]],'#675039',.7,'#8a6946');
  stroke([[-18,11],[-13,5],[-7,8],[-1,0],[2,4],[-6,12],[-13,9]],'#746046',.5,'#f4e6c7');
  for (let i=0;i<5;i++) stroke([[-22+3*i,17],[-16+3*i,12]],'#846a43',.8);
  if (stage) {
    const split = [[0,1],[2,5],[-1,8],[1,10],[-3,15],[-1,17],[-3,20]];
    const seam = split.slice(0,stage === 1 ? 3 : stage === 2 ? 5 : 7);
    stroke(seam,'#35261c',stage>=3 ? 3.5 : 1.8);
    if (stage<4) stroke(seam,'#da6241',1);
    for(let i=0; i<(stage===4?1:stage===5?3:0); i++) {
      const y=15-5*i;
      for(const a of [1,-1]) {
        const bar = [[-6,y-2*a],[7,y+2*a]];
        stroke(bar,'#4a3221',2.2); stroke(bar,'#f4c878',1.1);
      }
    }
  }
  c.restore();
  if (!chapter && !party) return;
  // Match TownLife's lamp-post chords. A pennant for every finished job.
  c.save(); c.translate(x(TOWN.plazaX),z(TOWN.plazaZ)); c.scale(scale,scale);
  const point = (deg: number) => [Math.cos(deg*Math.PI/180)*(TOWN.plazaR-1.6), Math.sin(deg*Math.PI/180)*(TOWN.plazaR-1.6)];
  const line = (from: number,to: number,count: number,pennants: boolean) => {
    const a=point(from), b=point(to);
    stroke([a,b],'#472d1b',.7);
    for(let i=1;i<=count;i++) {
      const u = i/(pennants?14:7), dx = a[0]+(b[0]-a[0])*u, dz = a[1]+(b[1]-a[1])*u;
      if (pennants) {
        const colour = stage>0 && stage<4 ? (i%2 ? '#c14b21':'#f8a63f') : ['#dc4c23','#19837e','#ffb43b','#fff2cb'][i%4];
        stroke([[dx,dz-.66],[dx-2,dz],[dx,dz+.66]],'#563320',.22,colour);
      } else {
        c.beginPath(); c.arc(dx,dz,.74,0,Math.PI*2);
        c.fillStyle = i%3 ? '#fdde7b':'#91fbeb'; c.fill();
      }
    }
  };
  line(140,220,chapter,true);
  if (party) for(const [a,b] of [[75,105],[105,140],[220,255],[255,285]]) line(a,b,6,false);
  c.restore();
}
