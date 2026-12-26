import { GAUNTLET, LAKE, PADS, ROCK, TOWN, WAGON_HALL } from '../world/layout';
import type { TownInfo } from '../world/town';
import { OUTPOSTS } from '../data/outposts';

/** A surveyed boardwalk remains on the map even when no quest is pinned.
 * Dark edges carry through the contour lines. Bars run across the climb. */
export function drawBoardwalk(c: CanvasRenderingContext2D, walk: {
  stations: readonly { x: number; z: number; tx: number; tz: number }[];
  deck: { x: number; z: number };
}, px: (v: number) => number, pz = px) {
  const { stations, deck } = walk;
  if (!stations.length) return;
  const m = px(1)-px(0);
  c.save(); c.translate(px(0),pz(0)); c.scale(m,m);
  c.lineCap = c.lineJoin = 'round';
  c.beginPath(); c.moveTo(stations[0].x,stations[0].z);
  for (const s of stations) c.lineTo(s.x,s.z);
  c.lineTo(deck.x,deck.z);
  c.strokeStyle = '#432f1d'; c.lineWidth = 3.65; c.stroke();
  c.strokeStyle = '#f7d497'; c.lineWidth = 2.45; c.stroke();
  c.strokeStyle = '#74452b'; c.lineWidth = .42;
  c.beginPath();
  for (const s of stations) {
    c.moveTo(s.x-s.tz,s.z+s.tx); c.lineTo(s.x+s.tz,s.z-s.tx);
  }
  c.stroke(); c.fillStyle = '#e8b66b';
  c.fillRect(deck.x-3.5,deck.z-3.3,7,6.6); c.lineWidth = .8;
  c.strokeRect(deck.x-3.5,deck.z-3.3,7,6.6);
  c.restore();
}

/** Draw on the same axes and from the same ground plans as construction.
 * Porches have an open, pale front. A clock passage keeps its two piers
 * separate so the main street continues through it. */
export function streetPlan(c: CanvasRenderingContext2D, town: TownInfo, px: (v: number) => number, pz = px) {
  const m = px(1) - px(0);
  c.save(); c.translate(px(0),pz(0)); c.scale(m,m);
  c.lineWidth = .5; c.strokeStyle = '#493a2b'; c.lineJoin = 'round';
  const detail = m > 2.1;
  if (detail) {
    c.save();
    c.strokeStyle = '#905b39'; c.lineWidth = .18;
    for (const side of [-1,1]) {
      c.beginPath(); c.moveTo(TOWN.x0,side*3.6); c.lineTo(TOWN.plazaX-15.7,side*3.6); c.stroke();
    }
    // The brass clock in the square and the pool in its centre.
    c.translate(TOWN.plazaX,TOWN.plazaZ);
    for (const [r,ink] of [[17,'#f0dbb3'],[16.3,'#dbc59b'],[12.4,'#f1daac'],[7.5,'#cca362'],[6.9,'#efd8ac'],[4.1,'#6e6251'],[3.6,'#47716f']] as const) {
      c.fillStyle = ink; c.beginPath(); c.arc(0,0,r,0,Math.PI*2); c.fill(); c.stroke();
    }
    for (let i=0;i<12;i++) {
      c.rotate(Math.PI/6);
      c.fillStyle = '#6a4b33'; c.fillRect(-.18,7,.36,1.3);
    }
    c.strokeStyle = '#f2d08b'; c.rotate(-.6);
    c.beginPath(); c.ellipse(0,0,2.4,1.3,0,0,Math.PI*2); c.stroke();
    c.beginPath(); c.arc(0,0,1,0,Math.PI*2); c.fillStyle = '#e8af55'; c.fill();
    c.restore();
  }
  for (const {x,z,w,d,yaw,open=0,kind} of town.roofs) {
    const a = w/2, b = d/2;
    c.save(); c.translate(x,z); c.rotate(-yaw);
    if (kind === 'arch') {
      for (const side of [-1,1]) {
        const left = side < 0 ? -a : open/2;
        c.fillStyle = '#536260'; c.fillRect(left,-b,a-open/2,d); c.strokeRect(left,-b,a-open/2,d);
        c.fillStyle = '#d6ad62'; c.fillRect(left,-b,a-open/2,1.4);
      }
    } else if (kind === 'stall') {
      c.fillStyle = '#9b503c'; c.fillRect(-a,-b,w,d); c.strokeRect(-a,-b,w,d);
      c.fillStyle = '#f7dc9c'; c.fillRect(-a/3,-b,w/3,d);
    } else {
      const depth = d - open;
      if (!detail) { c.fillStyle = '#3827116b'; c.fillRect(-a+.9,-b+1.2,w,depth); }
      c.fillStyle = open ? '#425957' : '#894738';
      c.fillRect(-a,-b,w,depth); c.strokeRect(-a,-b,w,depth);
      c.fillStyle = open ? '#789189' : '#c58857';
      if (kind === 'front') c.fillRect(-a,-b,a,depth);
      else c.fillRect(-a,-b,w,depth/2);
      if (detail) {
        c.save(); c.lineWidth = .13; c.strokeStyle = '#402c2699'; c.beginPath();
        if (kind === 'front') {
          for (let i = -a+.82; i<a; i+=.82) { c.moveTo(i,-b); c.lineTo(i,b-open); }
        } else {
          for (let i = -b+.82; i<b-open; i+=.82) { c.moveTo(-a,i); c.lineTo(a,i); }
        }
        c.stroke(); c.lineWidth = .3; c.strokeRect(-a,-b,w,depth);
        c.restore();
      }
      c.strokeStyle = '#f0c996'; c.beginPath();
      if (kind === 'front') { c.moveTo(0,-b); c.lineTo(0,b-open); }
      else {
        const tip = kind === 'hip' ? a*.5 : a;
        c.moveTo(-tip,-open/2); c.lineTo(tip,-open/2);
        if (kind === 'hip') for (const side of [-1,1]) {
          c.moveTo(side*a,-b); c.lineTo(side*tip,-open/2); c.lineTo(side*a,b-open);
        }
      }
      c.stroke();
      if (open) {
        c.fillStyle = '#efd095'; c.fillRect(-a,b-open,w,open);
        c.fillStyle = '#5c4836';
        for (const side of [-1,1]) c.fillRect(side*a-.6,b-1,1.2,1.2);
      }
    }
    c.restore();
  }
  if (detail) {
    c.fillStyle = '#523c31'; c.strokeStyle = '#ead4a0'; c.lineWidth = .25;
    for (const {x,z} of town.chimneys) {
      c.fillRect(x-.54,z-.54,1.08,1.08); c.strokeRect(x-.54,z-.54,1.08,1.08);
    }
  }
  // Twin side aisles north of the range gate. The long loading bay stays open.
  const x = (WAGON_HALL.x0+WAGON_HALL.x1)/2, z = (WAGON_HALL.z0+WAGON_HALL.z1)/2;
  for (const side of [-1,1]) {
    c.fillStyle = '#68584a'; c.fillRect(x+side*6.8-.6,z-13.75,1.2,27.5);
    for (let i=0;i<=5;i++) {
      c.fillStyle = '#d9b679'; c.fillRect(x+side*6.8-1.2,z-14.95+i*5.5,2.4,2.4);
      c.strokeRect(x+side*6.8-1.2,z-14.95+i*5.5,2.4,2.4);
    }
  }
  c.restore();
}

/** Relief symbols for the Brasswick survey. Draw once, under the roads and live
 * marks. The shapes are shared by the atlas, map pin crops and the wrist dial. */
export function survey(ctx: CanvasRenderingContext2D, px: (v: number) => number) {
  let seed = 411;
  const roll = () => (seed = Math.imul(seed, 16807) >>> 0) / 0x100000000;
  const stamp = (paths: [string, string][]) => {
    const marks = paths.map(([d, fill]) => ({ path: new Path2D(d), fill }));
    return (x: number, z: number, size: number) => {
      ctx.save();
      ctx.translate(px(x), px(z)); ctx.scale(size, size);
      ctx.lineWidth = 1.4; ctx.strokeStyle = '#493e2e';
      for (const m of marks) {
        ctx.fillStyle = m.fill;
        ctx.fill(m.path); ctx.stroke(m.path);
      }
      ctx.restore();
    };
  };
  const peak = stamp([
    ['M-22 5L-10 -10L-7 -9L0 -23L8 -11L9 -6L20 7L3 3Z', '#d3bf8b'],
    ['M0 -23L8 -11L9 -6L20 7L4 1L1 -11L-3 -9Z', '#786648'],
    ['M-10 -10L-7 -9L0 -23L-3 -9L-7 -5Z', '#f4e1bc'],
    ['M-16 3l6 -7M-10 2l4 -5M-3 2l4 -6M10 1L7 -4', 'transparent'],
  ]);
  const pine = stamp([
    ['M0 0v5M0 -19L-5 -9H-2L-7 0H7L2 -9H5Z', '#5b7350'],
    ['M0 -17L0 0L7 0L2 -9H4Z', '#374e41'],
  ]);
  const house = stamp([
    ['M-11 -5V3H8V-6L0 -12Z', '#af7147'],
    ['M-14 -4L-7 -12L6 -12L0 -4Z', '#f3bc78'],
    ['M0 -4L6 -12L12 -4ZM-2 3V-2H2V3Z', '#654331'],
  ]);
  ctx.save();
  ctx.globalAlpha = .8;
  const yards = Object.values(PADS);
  for (let i = 0; i < 105; i++) {
    const x = -242 + roll() * 230, z = -240 + roll() * 482;
    for (let j = 0; j < 9; j++) {
      const a = x + roll()*18, b = z + roll()*16;
      if (a < -245 || a > -7 || Math.abs(b)>243 ||
        Math.hypot(a - LAKE.x, b - LAKE.z)<LAKE.r+10 ||
        Math.hypot(a - ROCK.x, b - ROCK.z)<ROCK.r-6 ||
        [TOWN, ...yards].some(p => a>p.x0-3 && a<p.x1+3 && b>p.z0-3 && b<p.z1+8)) continue;
      pine(a, b, .58 + roll()*.56);
    }
  }
  for (const [x, z, n, dx, dz] of [
    [-240,-232,25,19,0], [-240,240,25,19,0], [232,-230,26,0,18],
    [14,81,12,19,0], [14,-79,12,19,0], [118,-235,26,0,18],
  ]) for (let i=0; i<n; i++) {
    const a=x+i*dx, b=z+i*dz;
    if (Math.hypot(a-ROCK.x,b-ROCK.z)<ROCK.r) continue;
    peak(a+roll()*6,b+roll()*5,.73+roll()*.8);
    peak(a-6,b+roll()*7+4,.45+roll()*.52);
  }
  peak(ROCK.x-22,ROCK.z+4,2.3); peak(ROCK.x+18,ROCK.z+11,2.1); peak(ROCK.x,ROCK.z+15,3.1);
  for (const {x,z} of GAUNTLET.courts) {
    ctx.strokeStyle = '#4a3e31'; ctx.lineWidth = 4; ctx.strokeRect(px(x)-21,px(z)-21,42,42);
    ctx.strokeStyle = '#f1db9e'; ctx.lineWidth = 1.5; ctx.strokeRect(px(x)-18,px(z)-18,36,36);
  }
  for (const {x,z} of OUTPOSTS) {
    house(x-5,z,1.3); house(x+5,z+3,1.1); house(x+1,z+9,1.4);
  }
  ctx.lineWidth = 1.25;
  ctx.strokeStyle = '#dbefd4aa';
  ctx.beginPath();
  for (let i=0; i<105; i++) {
    const a = (roll()-.5)*60,b = (roll()-.5)*60;
    if (a*a+b*b>750) continue;
    const x=px(LAKE.x+a), y=px(LAKE.z+b);
    ctx.moveTo(x,y); ctx.quadraticCurveTo(x+4,y-3,x+8,y); ctx.quadraticCurveTo(x+12,y-3,x+16,y);
  }
  ctx.stroke();
  ctx.restore();
}
