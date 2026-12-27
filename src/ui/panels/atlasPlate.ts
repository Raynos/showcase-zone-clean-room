import type { Game } from '../../game';
import { clamp01 } from '../../core/util';
import { OUTPOSTS, POSTS_OFF } from '../../data/outposts';
import { BLAST_WALL, GATE, GAUNTLET, HALF, LAKE, PADS, ROAD_SAMPLES, ROADS, TOWN, roadDist } from '../../world/layout';
import { rockWalk } from '../../world/west/rock';
import { drawBoardwalk, streetPlan } from '../survey';

type Paper = CanvasRenderingContext2D;
const ink = '#493226', ivory = '#fff1c9', teal = '#31635b';
const tau = Math.PI * 2;
const width = HALF * 2;
const scale = 2;
const px = (x: number) => (x + HALF) * scale;
const plates = new WeakMap<Game, HTMLCanvasElement>();

// Paper, shadow and sunlit rock are separate inks. Relief comes from the
// actual ledges, so each break in the eastern ridges is a pass on the map.
const paper = [
  [205, 212, 154], [242, 204, 126], [215, 202, 160], [232, 163, 108],
  [211, 166, 146], [169, 193, 191], [150, 207, 185],
];
function relief(g: Game, c: Paper, roll: () => number) {
  const n = width * scale;
  const img = c.createImageData(n, n), rgba = img.data;
  const stride = width + 5, samples = new Float32Array(stride * stride);
  for (let z = 0; z < stride; z++) for (let x = 0; x < stride; x++) {
    samples[z * stride + x] = g.terrain.h(x - HALF - 2, z - HALF - 2);
  }
  // Broad patches of broken colour, independent of the fine paper grain.
  const wash = new Float32Array(33 * 33);
  for (let i = 0; i < wash.length; i++) wash[i] = roll();
  for (let j = 0, o = 0; j < n; j++) {
    const z = j / scale - HALF, fz = (j % scale) / scale;
    const row = (Math.floor(j / scale) + 2) * stride;
    const wz = j % 32 / 32;
    for (let i = 0; i < n; i++, o += 4) {
      const x = i / scale - HALF, fx = (i % scale) / scale;
      const k = row + Math.floor(i / scale) + 2;
      const h0 = samples[k] * (1-fx) + samples[k+1] * fx;
      const h1 = samples[k+stride] * (1-fx) + samples[k+stride+1] * fx;
      const h = h0 + (h1-h0) * fz;
      const grain = (roll() - .5) * 14;
      rgba[o+3] = 255;
      if (x < -112 && z > 85 && (x-LAKE.x)**2 + (z-LAKE.z)**2 < (LAKE.r+20)**2 && h < LAKE.level + .27) {
        const depth = LAKE.level - h;
        const light = clamp01(1 - depth / 3.1);
        const tide = depth < 0 ? 116 : depth < .22 ? -25 :
          depth < 2 && depth % .52 < .09 ? 44 : 0;
        const t = tide + grain;
        rgba[o] = 35 + light*102 + t;
        rgba[o+1] = 107 + light*80 + t;
        rgba[o+2] = 119 + light*44 + t*.72;
        continue;
      }
      const a = x < BLAST_WALL.x1 ? 0 : x < 120 ? z < -80 ? 6 : z < 80 ? 1 : 2 : z < -80 ? 5 : z < 80 ? 4 : 3;
      const base = paper[a];
      const dx = (samples[k+2] - samples[k-2]) / 4;
      const dz = (samples[k+2*stride] - samples[k-2*stride]) / 4;
      const slope = Math.sqrt(dx*dx + dz*dz);
      const stone = clamp01((h-3)*.09 + slope*.57);
      const sun = (.75*dz + .66*dx) / Math.sqrt(.4 + slope*slope);
      const u = (j >> 5)*33 + (i >> 5), wx = i % 32 / 32;
      const wave = (wash[u]*(1-wx) + wash[u+1]*wx)*(1-wz) + (wash[u+33]*(1-wx)+wash[u+34]*wx)*wz;
      const light = Math.floor(wave*5) - 2;
      // Leave the flat yards clear. The interval widens for crags to
      // avoid solid shadows where a slope climbs several metres in a pixel.
      const interval = h < 4 ? 2 : 4;
      const contour = Math.abs(h - Math.round(h/interval)*interval);
      const key = slope > .035 && contour < Math.min(.55, slope*.25) ? 16+stone*22 : 0;
      const hatch = sun < -.33 && (i+j)%7 < 2 ? 30 : sun < -.69 && (i-j+n)%9 < 2 ? 24 : 0;
      const tone = grain + light*4 + sun*(32+stone*40) - hatch - key;
      rgba[o] = base[0]*(1-stone) + stone*191 + tone + (!a ? light*9 : 0);
      rgba[o+1] = base[1]*(1-stone) + stone*159 + tone;
      rgba[o+2] = base[2]*(1-stone) + stone*118 + tone*.74;
    }
  }
  c.putImageData(img, 0, 0);
}

// Ground marks, groves, little outpost roofs and the open loading yards.
// All line work below is in metres. Plate registration stays fixed on zoom.
function landscape(g: Game, c: Paper, roll: () => number) {
  function mark(p: Path2D, colour: string, edge = '', w = .5) {
    if (colour) { c.fillStyle = colour; c.fill(p); }
    if (edge) { c.strokeStyle = edge; c.lineWidth = w; c.stroke(p); }
  }
  const grass = new Path2D('M-3 0l-1 -1m3 1l-1 -2m2 2l1 -2m1 2l1 -1');
  const scuff = new Path2D('M-3 0h4m1 1h2');
  const wave = new Path2D('M-5 0q2 -2 4 0q2 -2 4 0M-2 2h5');
  for (let i = 0; i < 2050; i++) {
    const x = roll()*width-HALF, z = roll()*width-HALF;
    if (Math.hypot(x-LAKE.x,z-LAKE.z) < LAKE.r+4 || g.terrain.h(x,z)>9) continue;
    c.save(); c.translate(x,z);
    mark(x < 4 && i%3===0 ? grass : scuff, '', i%2 ? '#75522555' : '#fffee7b0', .6);
    c.restore();
  }
  for (let j = -6; j <= 6; j++) for (let i = -3; i <= 3; i++) {
    const x = i*11+(j%2)*4+roll()*2, z = j*5+roll();
    if (x*x+z*z > 750 || roll() < .25) continue;
    c.save(); c.translate(LAKE.x+x, LAKE.z+z);
    mark(wave,'','#d9f7d9ac',.66); c.restore();
  }
  const jetty = (g as Game & {dressing?: {info: {anchors: Record<string, {x:number; z:number}>}}}).dressing?.info.anchors.jetty_end;
  if (jetty) {
    c.save(); c.translate(LAKE.x, LAKE.z); c.rotate(Math.atan2(jetty.z-LAKE.z,jetty.x-LAKE.x));
    c.fillStyle = '#ad6a3f'; c.fillRect(21,-1.6,23,3.2); c.fillRect(18,-4,6,8);
    mark(new Path2D('M43 -1.5H24V-4H18V4H24V1.5H43'),'','#593921',.8);
    mark(new Path2D('M20 -3V3M22 -3V3M26 -1V1M30 -1V1M34 -1V1M38 -1V1M42 -1V1'),'',ivory,.6);
    c.restore();
  }
  const reserved = [TOWN,...Object.values(PADS)];
  const trees = [];
  for (let i = 0; i < 56; i++) {
    const west = i < 49, x = west ? -236+roll()*213 : 26+roll()*60, z = west ? -220+roll()*440 : -55+roll()*110;
    const warm = i%4===0;
    for (let j = 0; j < 11; j++) {
      const a = x + (roll()-.5)*34, b = z + (roll()-.5)*24;
      if (roadDist(a,b)<2 || g.terrain.h(a,b)>6 || Math.hypot(a-LAKE.x,b-LAKE.z)<LAKE.r+8 ||
          reserved.some(p=>a>p.x0-3 && a<p.x1+4 && b>p.z0-3 && b<p.z1+12)) continue;
      trees.push({x:a,z:b,warm,pine:!warm && roll()<.55, size:.58+roll()*.68});
    }
  }
  const foliage = new Path2D('M-1 -1Q-6 -1 -5 -6Q-6 -9 -3 -10Q0 -15 3 -11Q6 -10 5 -6Q6 -2 2 -2Z');
  const shade = new Path2D('M-5 -4Q-1 -2 0 -6Q5 -6 3 -11Q6 -10 5 -6Q6 -2 2 -2L-1 -1Q-4 -1 -5 -4');
  const fir = new Path2D('M-1 0V-2L-5 -2L-2 -7H-4L-1 -11H-3L0 -17L3 -11H2L4 -7H2L5 -2H1V0Z');
  const firShade = new Path2D('M0 -16L3 -11H2L4 -7H2L5 -2H0Z');
  const branch = new Path2D('M0 0V-7M0 -3L3 -6M0 -4L-2 -6');
  const gloss = new Path2D('M-4 -7L-3 -9M-2 -10L0 -11');
  const ground = new Path2D('M-5 0L0 -2L10 1L6 2L-3 1Z');
  for (const {x,z,pine,warm,size} of trees.sort((a,b)=>a.z-b.z)) {
    c.save(); c.translate(x,z); c.scale(size,size);
    mark(ground,'#52472d56');
    if (pine) {
      mark(fir, '#6e9873', '#3c5038',.6); mark(firShade,teal);
    } else {
      mark(foliage,warm?'#f6b558':'#95ac59', '#584728',.6);
      mark(shade,warm?'#be6034':'#567b4c');
      mark(branch,'',ink,.68); mark(gloss,'',ivory,.76);
    }
    c.restore();
  }
  const roof = new Path2D('M-6 0V-6L-2 -11H5L8 -5V0Z');
  const tiles = new Path2D('M-7 -5L-3 -11H6L2 -5Z');
  const door = new Path2D('M-4 -2H-3M-1.5 -2H0M5 0V-4');
  const gable = new Path2D('M2 -5L6 -11L8 -5V0H2Z');
  if (!POSTS_OFF) for (const {x,z} of OUTPOSTS) {
    for (const [dx,dz,k] of [[-6,-1,.8],[5,3,1],[-3,8,.6]]) {
      c.save(); c.translate(x+dx,z+dz); c.scale(k,k);
      mark(ground,'#543c285c'); mark(roof,ivory,ink,.75); mark(gable,'#c58448',ink,.4);
      mark(tiles,dx>0?'#b54e2d':teal,ink,.65); mark(door,'',ink,1.45);
      c.fillStyle='#f9ce79'; c.fillRect(-4,-10.4,8,.6);
      c.restore();
    }
  }
  for (const {x,z} of GAUNTLET.courts) {
    c.fillStyle = '#7d715264'; c.fillRect(x-11,z-11,22,22);
    c.lineWidth = 1.4; c.strokeStyle = '#644836'; c.strokeRect(x-10,z-10,20,20);
    c.strokeStyle = ivory; c.lineWidth = .65; c.strokeRect(x-9,z-9,18,18);
  }
  // Bare ground runs beyond the work pads in scalloped shoulders. Keep
  // the true extent of each yard visible between the boundary stakes.
  for (const p of Object.values(PADS)) {
    const w = p.x1-p.x0, h = p.z1-p.z0, r = Math.min(10,h*.31,w*.26);
    c.save(); c.translate(p.x0,p.z0);
    const shape = new Path2D();
    shape.moveTo(r*.4,1);
    shape.bezierCurveTo(w*.38,3,w*.62,-5,w-r,0);
    shape.quadraticCurveTo(w+1,1,w-1,r);
    shape.lineTo(w+2,h*.58); shape.lineTo(w-1,h-r*.5);
    shape.quadraticCurveTo(w-r,h+3,w-r*2,h+1);
    shape.lineTo(w*.23,h-1); shape.quadraticCurveTo(0,h+1,-1,h-r);
    shape.lineTo(1,h*.49); shape.lineTo(-1,r); shape.closePath();
    mark(shape,'#f2d89c99','#debc7977',4.5);
    mark(shape,'#f7daa2aa','#84622c6e',.6);
    c.setLineDash([3,3.5]); mark(shape,'','#fff6c9',1); c.setLineDash([]);
    for (const x of [0,w]) for (const z of [0,h]) {
      c.fillStyle = '#956139'; c.fillRect(x-1,z-1,2,2);
      c.fillStyle = ivory; c.fillRect(x-.56,z-.55,1,1);
    }
    c.restore();
  }
}

function works(g: Game, c: Paper) {
  const roads = ROADS.map((r,i)=>{
    const p = new Path2D();
    for (const [x,z] of ROAD_SAMPLES[i]) p.lineTo(x,z);
    return {p,kind:r.kind,w:r.w};
  });
  for (const pass of [0,1,2]) for (const {kind,p,w} of roads) {
    const trail = kind==='trail', track = kind==='track';
    c.lineWidth = pass===0 ? w+1.6 : pass===1 ? w+.3 : .58;
    if (pass===0) c.strokeStyle = trail ? '#906b3d' : '#6e4224';
    else if (pass===1) c.strokeStyle = track ? '#bf6338' : ivory;
    else { c.strokeStyle = track ? '#ffce8d' : '#b98044'; c.setLineDash([2.5,2.4]); }
    if (trail && pass===1) c.setLineDash([4,3.4]);
    if (!trail || pass!==2) c.stroke(p);
    c.setLineDash([]);
  }
  const {x0,x1,z0,z1,plazaX,plazaR} = TOWN;
  const gate = GATE.east.x;
  c.fillStyle = '#4c34254f'; c.fillRect(gate+3,-HALF,3,width);
  c.fillStyle = '#e4c18d'; c.fillRect(x0,z0,x1-x0,z1-z0);
  // Paving courses in alternating runs and the two pale carriageways.
  c.beginPath();
  for (let j=0; j<42; j++) {
    const y = z0+j*2;
    c.moveTo(x0,y); c.lineTo(x1,y);
    for (let x=x0+2*(j%2);x<x1;x+=4) { c.moveTo(x,y); c.lineTo(x,y+2); }
  }
  c.strokeStyle='#8b59282b'; c.lineWidth=.22; c.stroke();
  c.fillStyle='#f7dda8'; c.fillRect(x0,-5,x1-x0,10); c.fillRect(plazaX-4,z0,8,z1-z0);
  c.fillStyle = ivory; c.fillRect(x0,-3,x1-x0+7,6); c.fillRect(plazaX-2.6,z0,5.2,z1-z0);
  c.beginPath(); c.arc(plazaX,0,plazaR,0,tau); c.fill();
  c.strokeStyle = '#b27b3b'; c.lineWidth = .7;
  c.beginPath(); c.arc(plazaX,0,plazaR*.75,0,tau); c.stroke();

  // Engrave the rails and shadow side of the thick blast wall separately
  // from the narrow town parapets. Neither crosses an open gate.
  c.lineCap = 'butt';
  const band = (path:Path2D,colour:string,w:number,dash:number[]=[]) => {
    c.strokeStyle=colour; c.lineWidth=w; c.setLineDash(dash); c.stroke(path); c.setLineDash([]);
  };
  const blast = new Path2D(`M${gate} -250V-4M${gate} 4V250`);
  band(blast,ink,6.3); band(blast,'#41625b',5.2); band(blast,'#1e3839',2.8);
  band(blast,'#de9850',5.4,[2,10]); band(blast,'#f9ce85',4.4,[1,11]);
  const stable = g.town?.stableGate?.x;
  const gap = stable ? 'H'+(stable-2.5)+'M'+(stable+2.5)+' '+z1 : '';
  const wall = new Path2D(`M${x0} -4V${z0}H${plazaX-4}M${plazaX+4} ${z0}H${x1}M${x0} 4V${z1}${gap}H${plazaX-4}M${plazaX+4} ${z1}H${x1}`);
  c.save(); c.translate(1.3,2.1); band(wall,'#60341266',4); c.restore();
  band(wall,'#533a2b',3.6); band(wall,'#ac7a4c',2.65); band(wall,'#ffda8a',2.1,[3.7,.55]);
  c.lineCap='round';

  const cap = (x:number,z:number,r:number) => {
    c.fillStyle = '#473428'; c.fillRect(x-r,z-r,r*2,r*2);
    c.fillStyle = '#ffdb8f'; c.fillRect(x-r+.55,z-r+.55,r*2-1.1,r*2-1.1);
    c.fillStyle = teal; c.fillRect(x-r+1,z-r+1,r*2-2,r*2-2);
    c.beginPath(); c.moveTo(x-r+1,z-r+1); c.lineTo(x+r-1,z-r+1); c.lineTo(x-r+1,z+r-1);
    c.fillStyle = '#87ada0'; c.fill();
  };
  for (const sign of [-1,1]) {
    const z = sign*z1;
    for (const x of [x0,x1]) cap(x,z,3);
    for (const x of [plazaX-5,plazaX+5]) cap(x,z,2.55);
    cap(x0,sign*5.3,2.7); cap(gate,sign*6.6,3.45);
    for (const x of [-95,-82,-69,-56,-43]) {
      c.fillStyle='#68513955'; c.fillRect(x-3,z*.8,6,2);
    }
  }

  // Eaves and doorways print below the actual roof plans. Never put a
  // fictitious facade in front of an arch or open porch.
  for (const {x,z,yaw,w,d,kind,open=0} of g.town.roofs) {
    if (kind==='arch' || kind==='stall') continue;
    c.save(); c.translate(x+1,z+1.7); c.rotate(-yaw);
    c.fillStyle='#6a40295e'; c.fillRect(-w/2,-d/2,w,d-open); c.restore();
    if (open || Math.abs(Math.sin(yaw))>.01) continue;
    const y=z+d/2;
    c.fillStyle='#53332b'; c.fillRect(x-w/2+.3,y-.2,w-.6,2.1);
    c.fillStyle='#ffdb93'; c.fillRect(x-w/2+.7,y+.1,w-1.4,1.35);
    for (let j=-1;j<=1;j++) {
      c.fillStyle=ink; c.fillRect(x+w*j*.29-.55,y+.25,1.1,j ? .9 : 1.4);
    }
  }

  // Ember trees in the north gardens and well court, then the stone well.
  const crown = new Path2D('M-1 -.5Q-4 -1 -3 -4Q-3.6 -6 -1 -6Q.6 -9 2 -6Q4 -5 3 -3Q3 0 -1 -.5');
  const lobe = new Path2D('M-3 -3Q-4 -6 -1 -6Q.6 -9 2 -6Q2 -3.5 .5 -4Q0 -1 -3 -3');
  const stem = new Path2D('M0 1V-4M0 -1.8L2 -3.5M0 -2L-1.75 -3.4');
  for (const [x,z] of [[-99,-37],[-88,-36],[-77,-37],[-67,-36],[-56,-36],[-17,-36],[-44,-28],
    [-68,37],[-56,37],[-47,37],[-44,34],[-31,37],[-17,37],[0,36]]) {
    c.fillStyle='#64412377'; c.beginPath(); c.ellipse(x+1,z+1,3,1.75,.45,0,tau); c.fill();
    c.save(); c.translate(x,z);
    const green = x===-31 || x===-47 || x===-17 || x===-56;
    c.scale(.8,.64+Math.abs(x%5)*.027);
    c.fillStyle=green?'#487053':'#b34b29'; c.fill(crown);
    c.fillStyle=green?'#b8bd60':'#f4a044'; c.fill(lobe);
    c.lineWidth=.55; c.strokeStyle=ink; c.stroke(crown); c.stroke(stem);
    c.fillStyle=ivory; c.fillRect(-2.3,-5.8,1.3,.6); c.restore();
  }
  c.beginPath(); c.arc(-38.4,29.6,1.72,0,tau); c.fillStyle=teal; c.fill();
  c.lineWidth=.86; c.strokeStyle=ink; c.stroke(); c.lineWidth=.53; c.strokeStyle=ivory; c.stroke();
}

/** Just the atlas pays for this plate, once on first use. Street details,
 * freight repairs and the live guide are printed over it at screen scale. */
export function atlasPlate(g: Game) {
  const old = plates.get(g);
  if (old) return old;
  const sheet = document.createElement('canvas');
  sheet.width = sheet.height = width*3;
  const c = sheet.getContext('2d')!;
  let seed = 7123;
  const roll = () => (seed = Math.imul(16807,seed)>>>0)/4294967296;
  const ground = document.createElement('canvas');
  ground.width = ground.height = width*scale;
  relief(g,ground.getContext('2d')!,roll);
  c.scale(1.5,1.5);
  c.drawImage(ground,0,0); ground.width = ground.height = 0;
  c.lineJoin = c.lineCap = 'round';
  c.save(); c.translate(px(0),px(0)); c.scale(scale,scale);
  landscape(g,c,roll);
  works(g,c);
  c.restore();
  drawBoardwalk(c,rockWalk(),px);
  if (g.town?.roofs) streetPlan(c,g.town,px);
  plates.set(g,sheet);
  return sheet;
}
