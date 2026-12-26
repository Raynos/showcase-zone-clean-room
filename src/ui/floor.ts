import type { Game } from '../game';
import { ARENA, LOCKS, VAULT, WORKINGS } from '../world/layout';

type Project = (v: number) => number;
// Metres in the builders' coordinates. Local x, world z. The lightweight
// survey stays separate from the mesh builders, which are streamed at load.
type Room = [number, number, number, number, string];
const PLANS: Record<string, { x: number; z: number; extent: number; rooms: Room[] }> = {
  vault: { x: VAULT.x, z: -5, extent: 180, rooms: [
    [-6,6,60,78,'Lift'], [-12,12,30,60,'Logic'], [-2.5,2.5,26,30,''],
    [-16,16,-8,26,'Combat'], [-2.5,2.5,-12,-8,''], [-10,10,-42,-12,'Ascent'],
    [-18,18,-88,-42,'Exam'],
  ] },
  workings: { x: WORKINGS.x, z: 52, extent: 106, rooms: [
    [-11,11,72,100,'Winding room'], [-1.8,1.8,70.4,72,''], [-12,12,36,70.4,'Benches'],
    [-5.7,-2.3,34.4,36,''], [-14,14,4,34.4,'Crown'],
  ] },
  locks: { x: LOCKS.x, z: 158, extent: 124, rooms: [
    [-14,8,102.5,150,'Culvert'], [8,14,136,144,''], [14,42,118,162,'Bilge'],
    [26.3,29.7,162,166,''], [10,46,166,214,'Graving dock'],
  ] },
  arena: { x: ARENA.x, z: ARENA.z, extent: 142, rooms: [[-62,62,ARENA.z-62,ARENA.z+62,'Titan Works']] },
};

function roomAt(g: Game) {
  const a = PLANS[g.interior ?? ''], p = g.player.pos;
  if (!a) return;
  let best: Room = a.rooms[0], d = Infinity;
  for (const r of a.rooms) {
    const [lo,hi,start,end,name] = r;
    if (!name) continue;
    const gap = Math.max(0,lo-(p.x-a.x),p.x-a.x-hi)**2 + Math.max(0,start-p.z,p.z-end)**2;
    if (gap < d) { best = r; d = gap; }
  }
  return best;
}
export function floorInfo(g: Game) {
  const p = g.player.pos, z = p.z;
  const base = g.interior === 'vault' ? VAULT : g.interior === 'workings' ? WORKINGS : g.interior === 'locks' ? LOCKS : ARENA;
  const h = Math.round((p.y - base.y) * 10) / 10;
  const level = (name: string, hint: string) => ({ name, hint, height: (h > 0 ? '+' : '') + h + ' m' });
  if (g.interior === 'vault') {
    if (z > 60) return level('Arrival lift','North to the logic chamber');
    if (z >= 28) return level('Logic chamber','Four pressure plates · north passage');
    if (z >= -10) return level('Combat hall','Ascent shaft through the north arch');
    if (z < -42) return level('Exam hall','Return lift at the north wall');
    if (h >= 15.4) return level('Upper landing','North door to the exam hall');
    if (h >= 12) return level('South balcony','East shuttle runs north to the upper landing');
    if (h >= 8.3) return level('North gallery','Centre shuttle runs south to the balcony');
    if (h >= 3.7) return level('Lift landing','East lift rises to the north gallery');
    if (h >= 2.3) return level('Transfer deck','Ride east and take the north steps');
    return level('Ascent shaft','West steps climb to the first shuttle');
  }
  if (g.interior === 'workings') {
    if (z > 71.2) {
      if (h >= 6.4) return level('Hoist gallery','North arch to the first bench');
      return level('Winding room','West hoist to the gallery · +7 m');
    }
    if (z < 35.2) return level('Crown','Cage down at the north end');
    if (h < 6.4) return level('Quarry pit','Ladder on the first bench · south end');
    const bench = Math.min(4, 1 + Math.floor((h-6.4)/3.5));
    return level('Bench ' + bench + ' of 4', bench === 4 ? 'Crown door northwest · +17.5 m' : 'West stairs rise north · pit to the east');
  }
  if (g.interior === 'locks') {
    if (z >= 164) return level('Graving dock','Return lift northwest · flooded dock south');
    if (p.x > LOCKS.x + 11.5) return level('Bilge','Dry grates lead south to the dock');
    return h < 3.4 ? level('Lower basin','West stair to the high quay · +4 m') :
      level('High quay','Pontoon crosses east to the bilge');
  }
  return level('Titan Works','Arena floor');
}

export function interiorFit(g: Game, w: number, h: number, detail = true) {
  const plan = PLANS[g.interior ?? ''], room = roomAt(g);
  if (!plan || !room) return null;
  const [a,b,c,d] = room;
  const k = detail ? Math.min(w/(b-a+14), h/(d-c+10)) : Math.min(w/(plan.extent*(g.interior === 'arena'?1:.84)),h/plan.extent);
  const cx = plan.x + (detail ? (a+b)/2 : g.interior === 'locks' ? 16 : 0);
  const cz = detail ? (c+d)/2 : plan.z;
  return { x: (v:number) => w/2+(v-cx)*k, z: (v:number) => h/2+(v-cz)*k, k };
}

/** Gold identifies the current elevation. Unlit decks remain visible for
 * planning the next level. Moving platforms are sampled from the actual rigs. */
export function floorPlan(g: Game, c: CanvasRenderingContext2D, x: Project, z: Project, k: number, mini = false, overview = false) {
  const plan = PLANS[g.interior ?? ''], current = roomAt(g);
  if (!plan || !current) return;
  const p = g.player.pos, X = (dx: number) => x(plan.x + dx);
  const detail = !overview && !mini;
  const [left,right,north,south] = current;
  const marks = [{x:x(p.x), z:z(p.z), half:13}];
  const captions: Array<{text:string; cx:number; y:number; col:string}> = [];
  c.save(); c.lineJoin = 'round'; c.lineCap = 'round';
  c.textBaseline = 'middle'; c.textAlign = 'center'; c.font = 'bold 12px Georgia, serif';
  const box = (a: number,b: number,c0: number,d: number,fill: string,ink = '#908971') => {
    c.fillStyle = fill; c.strokeStyle = ink; c.lineWidth = 1;
    c.fillRect(X(a),z(c0),(b-a)*k,(d-c0)*k);
    c.strokeRect(X(a),z(c0),(b-a)*k,(d-c0)*k);
  };
  const pad = (a:number,b:number,c0:number,d:number,active:boolean) =>
    box(a,b,c0,d,active?'#9e7944':'#374b4a',active?'#ffe3a6':'#72827a');
  const line = (ax:number,az:number,bx:number,bz:number,col:string,w=1) => {
    c.lineWidth=w; c.strokeStyle=col; c.beginPath(); c.moveTo(X(ax),z(az)); c.lineTo(X(bx),z(bz)); c.stroke();
  };
  const pin = (dx:number,cz:number,text:string,col='#ffe1a1') => {
    if (!detail || dx < left-1 || dx > right+1 || cz < north-1 || cz > south+1) return;
    const half = c.measureText(text).width/2+3, y = z(cz);
    const side = dx < (left+right)/2 ? -1 : 1;
    let cx = X(dx);
    const hits = (px:number) => marks.some(m => Math.abs(px-m.x) < half + m.half && Math.abs(y-m.z)<16);
    const callout = text.length > 2 && k < 7 && Math.abs(dx-(left+right)/2)>2;
    if (hits(cx) || callout) {
      if (text.length <= 1) return;
      const edge = X(side<0 ? left : right);
      cx = edge + side*(half+7);
      if (hits(cx)) return;
      c.lineWidth=1; c.strokeStyle='#d2ba86aa'; c.beginPath();
      c.moveTo(X(dx),y); c.lineTo(edge+side*6,y); c.stroke();
    }
    marks.push({x:cx,z:y,half});
    captions.push({text,cx,y,col});
  };
  const stairs = (a:number,b:number,from:number,to:number) => {
    box(a,b,Math.min(from,to),Math.max(from,to),'#715e38','#dfc58c');
    const n=mini?3:7;
    for(let i=1;i<n;i++) line(a,from+(to-from)*i/n,b,from+(to-from)*i/n,'#e4c996');
    pin((a+b)/2,(from+to)/2,from>to?'↑':'↓');
  };
  for (const r of plan.rooms) {
    const [a,b,start,end] = r, here = r === current;
    if (g.interior === 'arena') {
      c.strokeStyle='#c5b185'; c.lineWidth=2; c.fillStyle='#304744';
      c.beginPath(); c.arc(X(0),z(ARENA.z),62*k,0,Math.PI*2); c.fill(); c.stroke();
    } else {
      box(a,b,start,end,here?'#385655':'#273c3b',here?'#fadf9b':'#7c8274');
      if (detail && here) {
        // Spaced paving joints and brass corners retain a sense of scale.
        for (let u=a+2;u<b;u+=2) line(u,start,u,end,'#202b2744');
        for (let v=start+2;v<end;v+=2) line(a,v,b,v,'#202b2744');
        for (const u of [a,b]) for (const v of [start,end]) {
          const dx = u===a ? 1 : -1, dz = v===start ? 1 : -1;
          line(u,v,u+dx*1.6,v,'#d9c38b',3); line(u,v,u,v+dz*1.6,'#d9c38b',3);
        }
      }
    }
  }
  if (g.interior === 'vault') {
    const h=p.y-VAULT.y, low=h<8, high=h>14.8;
    for (const dx of [-6.5,6.5]) for (const cz of [51.5,38.5]) pad(dx-1,dx+1,cz-1,cz+1,true);
    pin(0,45,'Plates');
    // The upper landing and gallery occupy the same map coordinates.
    if (!high) pad(-9.5,5.5,-41.5,-37.5,!low);
    else pad(-9.5,9.5,-42,-38.5,true);
    if (high) {
      // The player is looking across an open shaft. A faint outline of the
      // south balcony and the descending rail locate the way back down.
      pad(-9.5,9.5,-16,-12.5,false);
      c.setLineDash([3,4]); line(5.5,-18,3.5,-36.4,'#bdd1c0',1.6); c.setLineDash([]);
      pin(-2,-25,'Shaft below','#b2cbbe');
      pin(-3.5,-14.3,'Balcony +12.6 m','#b2cbbe');
    }
    if (!high) {
      pad(-9.5,-5.5,-19.5,-15.5,low); pad(-9.5,-5.5,-25.5,-21,low);
      pad(5,9.5,-27,-22,low); pad(5,9.5,-33.5,-29,low);
      pad(-9.5,9.5,-16,-12.5,!low && h>11.4);
      for(const [a,b,d,e,active] of [[-3.6,-24.2,3,-24.2,+low],[-.5,-35.4,-.5,-17.9,+!low],[5.5,-18,3.5,-36.4,+!low]]) {
        line(a,b,d,e,active?'#f3c878':'#81928a',active?2.6:1.4);
        if (detail) for (const t of [.2,.5,.8]) {
          const xx=a+(d-a)*t, zz=b+(e-b)*t;
          pin(xx,zz,d===3?'›':e>b?'▾':'▴',active?'#fff3c1':'#9bb4a8');
        }
      }
      for(const m of g.movers.list) {
        const q=m.obj.position, a=q.x-VAULT.x;
        if (!m.active || q.z < -42 || q.z > -12 || Math.abs(a)>10 || q.y<VAULT.y-.3 || q.y>VAULT.y+16.8) continue;
        pad(a-1.6,a+1.6,q.z-1.6,q.z+1.6,Math.abs(q.y-p.y)<3.7);
      }
      pin(7.2,-36.2,'Lift');
      if (low) pin(-7.5,-17.5,'Steps');
      else pin(-3.5,-14.3,'Balcony');
    } else {
      pin(0,-43,'Exam door');
      line(-3,-42,3,-42,'#ffcf78',4);
    }
    pin(0,-83.5,'Exit lift'); pin(0,-74,'Warden');
  } else if (g.interior === 'workings') {
    const h=p.y-WORKINGS.y, upper=h>6.2;
    pad(-11,11,72,76.8,upper);
    pad(-10.2,-7,76.8,80,true);
    if (!upper) {
      for(const [a,b] of [[-6.6,85],[-4.8,90.6],[4.8,90.6],[6.6,85]]) pad(a-1.1,a+1.1,b-1.1,b+1.1,true);
      pin(0,85,'Jib'); pin(-2.6,78.4,'Cage');
    } else {
      pin(0,70.1,'Benches'); line(-1.8,71.2,1.8,71.2,'#ffdf92',3);
    }
    pin(-8.6,78.4,'Lift');
    box(3,12,36,70.4,'#162729','#62736d');
    for(const [a,b,y] of [[62,70.4,7],[53,62,10.5],[44,53,14],[36,44,17.5]]) {
      pad(-12,3,a,b,Math.abs(h-y)<1.9);
      if (a!==36) stairs(-12,-9.6,a+6.3,a);
      pin(-3,(a+b)/2,'+'+y);
    }
    pin(7.5,51,'Pit','#adc6ba'); pin(4.5,66.5,'Ladder');
    line(2.7,66.5,3.9,66.5,'#fadc88',3);
    line(-5.7,35.2,-2.3,35.2,'#ffdf92',3);
    pin(-4,35.2,'Crown door'); pin(0,7.6,'Cage down');
  } else if (g.interior === 'locks') {
    const raised=p.y-LOCKS.y>3.35;
    pad(-14,2,116,150,raised); stairs(-14,-9,108,116);
    box(2,8,102.5,150,'#1b424e','#59858a');
    for(const d of [118,132]) line(2,d,8,d,'#bb9f6c',2);
    for(const m of g.movers.list) {
      const q=m.obj.position;
      if (Math.abs(q.x-LOCKS.x-5)<.1 && q.z>=107 && q.z<=142 && Math.abs(q.y-LOCKS.y)<6)
        pad(2.1,7.9,q.z-2.5,q.z+2.5,true);
    }
    pin(-5,127,'Quay'); pin(-4,106,'Basin');
    box(14,42,118,162,'#214850','#779495');
    for (const [a,b,w,d] of [[21,124,2.2,2],[34.5,123.5,2.4,1.8],[27.5,131.5,1.8,2.4],[37.5,136.5,1.8,1.8],[28.5,142.5,1.6,1.6],[22,150,2.4,2],[35.5,148,2,2.4]])
      pad(a-w,a+w,b-d,b+d,raised);
    box(10,46,200,214,'#214850','#779495'); pin(16.5,169.4,'Lift'); pin(39,171,'Chest');
  } else {
    for(let a=Math.PI/8; a<Math.PI*2; a+=Math.PI/2) {
      const dx=45*Math.sin(a), cz=ARENA.z+45*Math.cos(a);
      pad(dx-1.8,dx+1.8,cz-1.8,cz+1.8,true);
    }
  }
  for (const {text,cx,y,col} of captions) {
    c.lineWidth=3; c.strokeStyle='#132424'; c.fillStyle=col;
    c.strokeText(text,cx,y); c.fillText(text,cx,y);
  }
  if (overview) for(const r of plan.rooms) {
    const [a,b,start,end,name]=r;
    if (!name) continue;
    c.fillStyle=r===current?'#fff0bb':'#c6d6c5';
    const left=g.interior==='locks' && a<0;
    c.textAlign=left?'right':'left';
    c.fillText(name, X(left?a:b)+(left?-6:6),z((start+end)/2));
  }
  c.restore();
}
