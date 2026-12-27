import * as THREE from 'three';
import { CLEAT, HOB, SPAN, WEDGE_FACE } from '../data/rescue';
import type { DockTransfer } from '../systems/dock-transfer';
import { smooth } from '../core/util';
import { CONTACT_TIME, STATIONS, type Station } from '../data/shift';
import type { Game } from '../game';
import { Geo } from '../gfx/geo';
import { worldMat } from '../gfx/material';
import { T } from '../gfx/textures';
import { bandSeal, inspectionLamp } from './dispatch';
import { surveyBearing } from './survey-sight';
import { PAL } from './layout';
import { crateBox, pixelText } from './props';

const brass = { color: 0xc59755, layer: T.BRASS, bevel: .012 };
const iron = { color: 0x424e55, layer: T.METAL, bevel: .015 };
const wood = { color: 0x94633d, layer: T.TIMBER, bevel: .018 };
const ink = 0x213439;
const half = Math.PI / 2;
const copper = { color: 0xc96d3c, layer: T.METAL };
const porcelain = { color: 0xe8dbc4, layer: T.FLAT };
const HEAD = 6.2;
const LEAD = .54;
const LINE_Z = .19;

/** A caged indicator in the station's own mesh. Only the glass changes
 * colour. The wire guards, brass cap and foot stay dark against it. */
function indicator(g: Geo, key: string) {
  const [x,y,z] = key === 'shift_lens' ? [-.385, 1.19, .09]
    : key === 'shift_wedge' ? [-.90, .298, SPAN.track - .11]
    : key === 'shift_bypass' ? [.51, 1.174, 0]
    : key === 'shift_props' ? [-.68, 2.15, .21]
    : key === 'shift_splice' || key === 'shift_relay' ? [0, 1.52, 0]
    : [.45, 1.86, -.04];
  g.push().translate(x,y,z);
  g.cyl(.099,.115,.16,8,{...iron,at:[0,-.165,0]});
  for (const h of [-.105,.105]) g.cyl(.116,.116,.034,10,{...brass,at:[0,h,0]});
  g.cyl(.032,.114,.08,10,{...iron,at:[0,.157,0]});
  for (const side of [-1, 1]) g.box(.018,.206,.018,{...iron,at:[side*.094,0,.033]});
  const start = g.vertexCount;
  g.cyl(.088,.088,.182,10,{color:0x504f46});
  g.pop();
  return [start,g.vertexCount] as const;
}

// No per-frame light or material allocation. The active amber light turns
// green when the physical handle seats, matching the gallery's receipt.
const glass = [0x504f46, 0xffb039, 0x46ffce].map(hex => new THREE.Color(hex));
function signal(mesh: THREE.Mesh, [first,last]: readonly [number, number]) {
  const { color, aEmit } = mesh.geometry.attributes;
  let previous = 0;
  return (state: 0 | 1 | 2) => {
    if (state === previous) return;
    previous = state;
    const c = glass[state];
    for (let i = first; i < last; i++) {
      color.setXYZ(i,c.r,c.g,c.b);
      aEmit.setX(i,state === 1 ? 2.8 : state === 2 ? 1.35 : 0);
    }
    color.needsUpdate = aEmit.needsUpdate = true;
  };
}

function sign(g: Geo, text: string, y: number, z: number, width: number, h: number) {
  g.box(width, h, .042, { ...brass, at: [0, y, z] });
  g.box(width - .055, h - .045, .03, { at: [0, y, z + .018], color: ink });
  g.push().translate(0, y, z + .037);
  pixelText(g, text, Math.min(h * .12, width / (text.length * 5.6)), { color: PAL.cream, emit: .16, depth: .005 });
  g.pop();
}

/** One crooked seal, readable from behind while the carrier runs toward the sun. */
export function missingCase() {
  const g = new Geo();
  crateBox(g, .83, .66, .74, { color: PAL.orange });
  for (const yaw of [0, Math.PI, -half]) {
    g.push().rotateY(yaw).translate(0, .35, yaw === -half ? .424 : .383).rotateZ(-.12);
    sign(g, '412', 0, 0, .5, .255);
    g.pop();
  }
  return g.mesh(worldMat());
}

/** The spare carried on to crew certification. The same brass heel as the
 * chock under the span, scaled to a dock worker's grip. */
export function spareWedge() {
  const g = new Geo();
  g.extrude([[-.32,0],[.16,0],[.16,.15],[-.32,.011]], .155,
    { color:0x2eb8ab,layer:T.TIMBER,emit:.14,at:[0,-.049,0],rot:[0,half,0] });
  g.box(.175, .17, .041, { ...brass, at: [0, .028, -.15] });
  g.box(.168, .024, .49, { ...brass, at: [0, .032, .08], rot: [.28, 0, 0] });
  return g.mesh(worldMat());
}

function gallery(g: Geo, ticket: Geo) {
  // Each of the three sealed columns contacts the warped head timber.
  for (let i = -1; i <= 1; i++) {
    const x = i * 1.09, h = .82 - .038 * i;
    for (let j = 0; j < 3; j++) {
      crateBox(g, 1.04, h, .96, { at: [x, h * j, 0], alt: !((i + j) % 2) });
      const tilt = .12 * (i + 1 - j);
      g.at(x - .1 + tilt * .4, h*j, .484 - .0416*h, 0, () => bandSeal(g,h,tilt));
      if (i && j === 1) g.at(x + i*(.524 - .0416*h), h*j, .08, i*half, () => bandSeal(g,h,-tilt));
    }
    g.colBox(1.05, h * 3, .96, { at: [x, h * 1.5, 0] });
  }
  for (const x of [-1.85, 1.85]) {
    g.box(.28, 3.5, .32, { ...wood, at: [x, .9, -.32], col: true });
    g.beam([x, 1.85, -.32], [x * .74, 2.52, -.32], .16, .16, wood);
    g.box(.31, .22, .36, { ...iron, at: [x, 1.96, -.32] });
  }
  g.box(4.37, .29, 1.18, { ...wood, at: [0, 2.6, -.06], rot: [0, 0, -.104], col: true });
  for (let i = -2; i <= 2; i++) {
    g.box(.92, .6, 1.54, { at: [i * .88, 3 - i * .09, -.08], color: 0x917e65, layer: T.ROCK, bevel: .16, rot: [.06 * i, .04 * i, -.11] });
  }
  for (const x of [-1.59, .24]) {
    g.box(.13, .47, .38, { ...iron, at: [x, 2.71, .668] });
    g.box(.083, .083, .045, { ...brass, at: [x, 2.74, .936] });
  }
  g.at(-.675, 2.74, .89, 0, () => {
    g.box(2.02, .47, .07, { ...brass });
    g.box(1.96, .415, .025, { at: [0,0,.037], color: ink });
    g.at(0, 0, .055, 0, () => pixelText(g, 'GALLERY 1', .047, { color: PAL.cream, emit: .35, depth: .008 }));
  });
  inspectionLamp(g);
  // Inspection clips a green receipt to the far end of the beam. Wax stays intact.
  g.box(.48, .085, .24, { ...iron, at: [1.59, 2.5, .625] });
  ticket.box(.46, .4, .04, { at: [1.59,-.185,0], color: 0x196651, emit: .28 });
  ticket.box(.48, .047, .068, { ...brass, at: [1.59,0,0] });
  ticket.extrude([[-.15,.005],[-.098,.056],[-.04,-.006],[.1,.14],[.156,.085],[-.04,-.113]], .012,
    { at: [1.59,-.216,.024], color: PAL.cream, emit: .6 });
}

/** Dock paint at the two working positions. A pair of split boot treads
 * and corner strokes read differently from a circular attack warning. */
function footing(game: Game, station: Station, root: THREE.Group) {
  if (!station.mark) return;
  const { x, z } = station.mark, cast = station.flag === 'shift_hob';
  const g = new Geo(), to = cast ? HOB : WEDGE_FACE;
  const paint = { color: 0xffcf67, layer: T.FLAT, emit: .86 };
  const tread = { color: 0xffedbb, layer: T.FLAT, emit: .65 };
  if (!cast) g.translate(0,0,-.28); // toes clear the steel runner
  for (const side of [-1,1]) {
    g.at(.177*side,0,.06*side,.16*side,() => {
      g.box(.14,.011,.093,{...tread,at:[0,0,-.137]});
      g.box(.166,.011,.138,{...tread,at:[0,0,.04]});
      g.box(.124,.011,.046,{...tread,at:[0,0,.146]});
    });
    for (const f of [-1,1]) {
      g.box(.18,.012,.044,{...paint,at:[.37*side,0,.381*f]});
      g.box(.044,.012,.128,{...paint,at:[.438*side,0,.296*f]});
    }
  }
  const mark = g.mesh(worldMat());
  mark.name = cast ? 'Rescue footing' : 'Wedge footing';
  const yaw = Math.atan2(to.x-x,to.z-z), c = Math.cos(yaw), s = Math.sin(yaw);
  const ground = (u:number,v:number) => game.terrain.h(x+u*c+v*s,z+v*c-u*s);
  mark.position.set(x,ground(0,0)+.022,z).sub(root.position);
  mark.rotation.set(Math.atan(ground(0,-.5)-ground(0,.5)), yaw, Math.atan(ground(.5,0)-ground(-.5,0)), 'YXZ');
  mark.visible = false;
  // Hob's root has intact and collapsed versions. The paint belongs to
  // the yard in front of the damaged span, clear of the moving floor.
  (cast ? root.children[1] : root).add(mark);
  return mark;
}

function mooring(g: Geo, ground: number) {
  g.at(CLEAT.x-SPAN.x,ground,CLEAT.z-SPAN.z,0,() => {
    g.cyl(.19,.226,.075,10,{...iron,at:[0,.038,0]});
    g.cyl(.082,.111,CLEAT.height,10,{...brass,at:[0,.14,0]});
    g.box(.4,.071,.112,{...iron,at:[0,CLEAT.height+.045,0]});
    const line = { color: 0xefab4a, layer: T.TIMBER, emit: .33 };
    for (const r of [.12,.214,.281]) g.torus(r,.029,5,16,{...line,at:[0,r < .2 ? .17 : .039,0],rot:[half,0,0]});
    g.tube([[0,.038,.28],[-.26,.04,.18],[-.205,.05,-.114],[-.117,.15,-.05],[0,.215,.103]],.027,5,{...line,div:13});
  });
}

function span(g: Geo, collapsed: boolean) {
  // The broken bridge sits to the east of the working dock path. Its tilted
  // deck is a single walkable slab, with no level invisible roof above it.
  for (const x of [-3.3, 3.3]) for (const z of [-.91, .91]) {
    const y = x > 0 ? (collapsed ? .13 : 2.16) : 2.27;
    g.box(.29, y + 1, .29, { ...wood, at: [x, y / 2 - .5, z], col: true });
    g.box(.35, .24, .35, { ...iron, at: [x, y - .12, z] });
    if (x < 0 || !collapsed) {
      g.box(.325, .15, .325, { ...brass, at: [x, y - .54, z] });
      g.beam([x,y-.68,z],[x*.61,y-.28,z],.13,.155,wood);
    } else {
      // Splinters on the sheared pile, with its missing cheek lying in the mud.
      g.at(x,y,z,0,() => {
        g.extrude([[-.14,0],[-.12,.47],[-.063,.17],[.021,.31],[.06,.08],[.143,.2],[.14,0]], .22,
          { layer:T.TIMBER,color:0xc79864 });
        g.box(1.63,.18,.22,{...wood,at:[.98,-.09,.17],rot:[0,-.28,-.12]});
      });
    }
  }
}

function spanDeck(g: Geo, collapsed: boolean) {
  for (let i = 0; i < 17; i++) {
    g.box(.38, .14, 2.12, { ...wood, at: [i * .39, -.07, 0], color: i % 3 ? PAL.wood : PAL.woodLight });
  }
  g.colBox(6.6, .23, 2.1, { at: [3.12, -.115, 0] });
  for (const z of [-.82, .82]) g.box(6.6, .19, .22, { ...wood, at: [3.1, -.228, z], color: PAL.woodDark });
  for (let i = 0; i < 4; i++) {
    if (i === 2 && collapsed) continue;
    const x = i * 2;
    g.box(.1, .83, .1, { ...wood, at: [x, .39, -.95] });
    g.box(.14,.14,.15,{...iron,at:[x,.059,-.95]});
    g.box(.135,.068,.138,{...brass,at:[x,.857,-.95]});
    if (i < (collapsed ? 1 : 3)) g.tube([[x,.54,-.95],[x+1,.32,-.99],[x+2,.54,-.95]],.025,5,
      {color:0xb88a50,layer:T.TIMBER,div:8});
  }
  if (collapsed) {
    // Hob slips through the torn rail. Its remaining sections are still solid.
    g.box(2.36, .09, .11, { ...wood, at: [1.04, .78, -.95], col: true });
    g.box(.49, .09, .11, { ...wood, at: [5.88, .78, -.95], col: true });
    g.tube([[2,.54,-.95],[2.32,.35,-1.09],[2.37,-.21,-1.14]],.026,5,{color:0xc89651,layer:T.TIMBER,div:7});
    g.tube([[6,.54,-.95],[5.82,.26,-1.04],[5.80,.07,-1.07]],.024,5,{color:0xc89651,layer:T.TIMBER,div:5});
    // The fork marks repeat the elite Pallet's actual tine width and pitch.
    const scale = 1.18 * 1.55;
    for (const side of [-1,1]) {
      const x = 5.32 + side * .4 * scale;
      g.box(.216*scale,.165,.053,{at:[x,-.226,-.98],color:0x543728,layer:T.TIMBER});
      for (let i = 0; i < 4; i++) {
        g.box(.083,.11+Math.sin(4*i)*.047,.021,{at:[x+.093*(i-1.5),-.207,-1.012],
          color:i%2 ? 0xf6b94b : 0xe0ae70, rot:[0,0,.06*i], layer:T.TIMBER});
      }
    }
    // A steel foot on the timber comes to rest on the brass-faced wedge.
    g.extrude([[4.68,-.08],[4.68,-.44],[5.03,-.162],[5.03,-.08]], .78, {...iron,at:[0,0,SPAN.track+.2]});
    g.box(.48,.049,.505,{...brass,at:[4.862,-.332,SPAN.track],rot:[0,0,.667]});
    for (const x of [4.76,4.94]) g.cyl(.043,.043,.055,6,{...brass,at:[x,-.164,SPAN.track-.204],rot:[half,0,0]});
  } else g.box(6.25, .09, .11, { ...wood, at: [3, .78, -.95], col: true });
  // A white tide mark and iron splice plates read the angle of the collapsed deck.
  g.box(6.51,.052,.028,{at:[3.1,-.171,-.94],color:0xe2c187});
  for (const x of collapsed ? [.26,2.11,4.08] : [.26,2.11,4.08,5.97]) {
    g.box(.31,.25,.036,{...iron,at:[x,-.206,-.972]});
    for (const side of [-1,1]) g.cyl(.036,.036,.042,6,{...brass,at:[x+side*.083,-.206,-1],rot:[half,0,0]});
  }
}

function workbench(g: Geo, type: string) {
  const board = type === 'shift_tag';
  const log = type === 'shift_vault_log';
  for (const x of [-.49, .49]) {
    g.box(.14, 1.84, .15, { ...wood, at: [x, .59, -.07] });
    g.box(.17, .16, .17, { ...brass, at: [x, 1.4, -.07] });
    g.beam([x,.46,-.07],[x,.85,.354],.088,.081,iron);
    g.box(.18,.23,.2,{...iron,at:[x,.106,-.07]});
  }
  g.colBox(1.1, 1.35, .48, { at: [0, .68, -.02] });
  g.box(1.24, .96, .12, { ...wood, at: [0, 1.17, -.08] });
  g.box(1.3, .095, .68, { ...wood, at: [0, .88, .12] });
  g.box(1.32, .09, .3, { ...iron, at: [0, 1.7, -.07] });
  g.box(1.32,.031,.03,{...brass,at:[0,.877,.466]});
  for (const x of [-.55,.55]) g.cyl(.047,.047,.059,6,{...brass,at:[x,1.48,.019],rot:[half,0,0]});
  sign(g, board ? 'ROLL CALL' : log ? 'DUTY LOG' : 'CREW', 1.48, .006, 1.04, .26);
  if (!board) {
    // Bound duty book or loose crew sheet, with the original reversed die and
    // an inkwell. Leave the line in the right margin for the player's stamp.
    g.box(.78,.021,.37,{at:[0,.933,.222],color:log ? 0x562d18 : 0x284842});
    g.box(.72,.013,.34,{at:[0,.944,.222],color:0xebd0a4});
    if (log) for (const z of [.085,.215,.344]) g.torus(.034,.008,4,8,{...brass,at:[-.344,.957,z]});
    else g.box(.21,.019,.07,{...brass,at:[0,.96,.064]});
    g.cyl(.063,.075,.084,8,{...iron,at:[-.48,.972,.24]});
    g.cyl(.045,.034,.032,7,{...brass,at:[-.48,1.02,.24]});
    g.beam([-.48,1.02,.24],[-.551,1.264,.163],.014,.014,wood);
    g.extrude([[0,0],[-.067,.081],[-.066,.157],[-.012,.089]],.012,
      {at:[-.513,1.13,.205],color:0xffe4a2});
    g.cyl(.059,.078,.052,8,{...brass,at:[.49,.949,.292]});
    g.cyl(.051,.022,.132,9,{...wood,at:[.49,1.031,.292]});
  }
  for (let i = -2; i <= 2; i++) {
    if (board) {
      g.box(.045, .055, .13, { ...iron, at: [i * .19, 1.24, .056] });
      if (i !== 0) {
        g.box(.117, .19, .033, { ...brass, at: [i * .19, 1.145, .13] });
        for (const y of [1.106,1.165]) g.box(.066,.01,.006,{at:[i*.19,y,.149],color:ink});
      }
    } else {
      g.box(.53 - .04 * i, .004, .011, { at: [-.03, .954, .22 + i * .049], color: ink });
    }
  }
}

function instrument(g: Geo, move: Geo, key: string): number {
  // Return the moving part's pivot height.
  if (key === 'shift_lens') {
    for (let i = 0; i < 3; i++) {
      g.push().rotateY(i * Math.PI * 2 / 3);
      g.beam([0, -.4, .58], [0, 1.3, .07], .092, .083, wood);
      g.box(.11,.092,.11,{...brass,at:[0,.54,.302],rot:[-.294,0,0]});
      g.beam([0,.68,.26],[0,.68,.012],.032,.033,iron);
      g.pop();
    }
    g.colBox(.52, 1.48, .52, { at: [0, .72, 0] });
    g.cyl(.2, .32, .155, 16, { ...brass, at: [0, 1.32, 0] });
    g.beam([-.115,1.30,.02],[-.384,1.018,.09],.07,.085,iron);
    g.cyl(.242,.29,.041,16,{...iron,at:[0,1.413,0]});
    for (let i=0; i<16; i++) {
      g.push().rotateY(i*Math.PI/8);
      g.box(.017,.008,i%4 ? .049 : .093,{at:[0,1.438,.18],color:0xffd584,emit:.36});
      g.pop();
    }
    move.cyl(.09, .1, .25, 10, { ...iron, at: [0, -.14, 0] });
    move.cyl(.165, .08, 1.02, 18, { ...brass, rot: [half, 0, 0] });
    for (const z of [-.52, .5]) move.cyl(.17, .17, .095, 18, { ...iron, at: [0, 0, z], rot: [half, 0, 0] });
    move.cyl(.138, .138, .055, 18, { color: 0x50bfc6, emit: .36, at: [0, 0, .527], rot: [half, 0, 0] });
    for (const z of [-.565,.556]) {
      move.torus(.146,.021,5,16,{...brass,at:[0,0,z]});
      move.cyl(.119,.119,.016,16,{at:[0,0,z],rot:[half,0,0],color:0x288491,emit:.63});
      move.box(.055,.024,.047,{at:[-.042,.067,z],rot:[0,0,.52],color:0x9cfbff,emit:1.6});
    }
    move.cyl(.144,.145,.12,12,{...iron,rot:[half,0,0]});
    move.cyl(.057,.057,.41,8,{...brass,rot:[0,0,half]});
    move.extrude([[-.056,-.143],[.056,-.143],[0,-.21]],.067,{...brass,at:[0,0,.211],rot:[half,0,0]});
    return 1.6;
  }
  const jack = key === 'shift_props', pipe = key === 'shift_bypass';
  g.box(.85, .45, .84, { ...iron, at: [0, -.06, 0] });
  g.cyl(.255, .32, 1.26, 12, { ...iron, at: [0, .78, 0] });
  g.colBox(.59, 1.56, .63, { at: [0, .7, 0] });
  for (const y of [.26, .94, 1.34]) g.cyl(.34, .34, .077, 12, { ...brass, at: [0, y, 0] });
  if (jack) {
    for (const x of [-1, 1]) {
      g.beam([x, -.3, 0], [x * .57, 2.85, 0], .22, .26, { ...wood, col: true });
      g.beam([x * .63, 2.42, 0], [x * 1.41, 2.79, 0], .16, .2, wood);
      g.box(.248,.29,.285,{...iron,at:[x*.637,2.38,0],rot:[0,0,x*.137]});
      g.cyl(.051,.051,.328,6,{...brass,at:[x*.637,2.38,0],rot:[half,0,0]});
      g.box(.23,.088,.72,{...iron,at:[x*1.39,2.779,0]});
      // Polished chevrons reveal how far the piston has extended.
      for (let i=0; i<4; i++) move.box(.24,.054,.044,
        {at:[x*.099,-.224-.242*i,.146],rot:[0,0,-x*.42],color:0xf5c363,emit:.32});
    }
    g.box(3.5, .26, .68, { ...wood, at: [0, 2.93, 0], col: true });
    // The jack holds the failed edge of the riveters' covered work bay.
    // Split boarding rests across the lintel, with a bent length of rail on top.
    for (let i=-3; i<=3; i++) {
      const l = 1.98 + .19 * (i % 3);
      g.box(.452,.124,l,{...wood,at:[i*.458,3.123,-.44],rot:[.034*(i%2),0,0],
        color:i%2 ? PAL.woodLight : PAL.wood});
      g.box(.069,.086,.216,{...iron,at:[i*.458,3.191,-.496+l/2]});
    }
    g.beam([-1.56,3.32,-.36],[.42,3.29,-.07],.325,.209,iron);
    g.beam([.33,3.29,-.08],[1.34,3.511,-.025],.325,.209,iron);
    for (const x of [-1.25,-.66,.15,.61,1.02]) g.box(.067,.114,.07,{...brass,at:[x,3.428+Math.max(0,x-.41)*.202,-.153+.113*x]});
    move.cyl(.157, .2, 1.26, 12, { ...brass, at: [0, -.63, 0] });
    move.box(.428,1.02,.046,{...iron,at:[0,-.62,.119]});
    move.box(1.14, .19, .62, { ...iron });
    move.box(1.09,.059,.59,{...brass,at:[0,.089,0]});
    for (let i=0; i<5; i++) move.cyl(.2,.2,.045,10,{...iron,at:[0,-.253-.218*i,0]});
    g.tube([[.18,.65,0],[.5,.64,.12],[.74,.38,.13],[.92,.05,.15]],.048,6,{...copper,div:10});
    return 1.64;
  }
  if (pipe) {
    g.tube([[-.9, -.3, 0], [-.9, .66, 0], [-.72, .92, 0], [0, .92, 0], [.66, .92, 0], [.85, .72, 0], [.85, -.3, 0]], .133, 10, { ...brass, curve: true });
    g.cyl(.065, .065, .45, 10, { ...brass, at: [0, 1, .26], rot: [half, 0, 0] });
    for (const x of [-.9,.85]) {
      for (const y of [.089,.558]) g.cyl(.177,.177,.088,8,{...iron,at:[x,y,0]});
      g.cyl(.135,.135,.172,10,{at:[x,.33,0],color:0xb63222,layer:T.METAL});
    }
    g.torus(.368,.028,5,28,{...iron,at:[0,1,.369]});
    for (let i=0; i<=12; i++) {
      g.push().translate(0,1,.39).rotateZ((1-i/12)*Math.PI*1.5);
      g.box(.074,.031,.025,{at:[.392,0,0],color:i===0?0x5ce5bc:i===12?0xea3624:0xf5ce79,emit:.38});
      g.pop();
    }
    move.torus(.31, .043, 8, 20, { at: [0, 0, .47], color: 0xb8321f, layer: T.METAL });
    for (const a of [0, 1.047, 2.094]) move.box(.6, .043, .052, { ...iron, at: [0, 0, .47], rot: [0, 0, a] });
    move.cyl(.04, .04, .18, 8, { ...brass, at: [.3, 0, .55], rot: [half, 0, 0] });
    move.extrude([[.288,.055],[.44,0],[.288,-.055]],.021,{at:[0,0,.519],color:0xffdc85,emit:.5});
    return 1;
  }
  const splice = key === 'shift_splice';
  // A telephone pair on porcelain spools. Keep both masts within the
  // existing plinths so they never take a path away from the player.
  g.box(.16,HEAD-.22,.16,{...wood,at:[0,HEAD/2-.12,-LINE_Z]});
  g.box(1.38,.116,.145,{...wood,at:[0,HEAD-.31,-LINE_Z]});
  for (const s of [-1,1]) {
    g.beam([0,HEAD-.83,-LINE_Z],[s*.44,HEAD-.32,-LINE_Z],.071,.071,iron);
    for (let i=0; i<3; i++) g.cyl(.085,.106,.068,8,{...porcelain,at:[s*LEAD,HEAD-.21+i*.082,-LINE_Z]});
    g.tube([[s*.23,1.73,0],[s*.21,2.03,-LINE_Z],[s*.106,2.18,-LINE_Z],
      [s*.106,HEAD-.58,-LINE_Z],[s*LEAD,HEAD-.36,-LINE_Z-.109],[s*LEAD,HEAD,-LINE_Z]],.027,5,{...copper,curve:false,div:16});
  }
  for (const y of [2.2,4.64,HEAD-.76]) g.box(.27,.082,.187,{...iron,at:[0,y,-LINE_Z]});
  for (const x of [-.23, .23]) {
    for (let i = 0; i < 4; i++) g.cyl(.09, .133, .078, 10, { ...porcelain, at: [x, 1.42 + i * .09, 0] });
    g.cyl(.045,.053,.39,8,{...copper,at:[x,1.57,0]});
    g.tube([[x, 1.71, 0], [x * 2.5, 1.3, 0], [x * 2.46, .48, 0], [x, .42, 0]], .047, 7, copper);
    g.cyl(.076,.076,.134,8,{...iron,at:[x*2.54,.89,0]});
    g.box(.098,.094,.246,{...copper,at:[x,1.34,.197]});
    g.box(.107,.12,.262,{...brass,at:[x,.90,.197]});
    g.cyl(.062,.062,.08,7,{...iron,at:[x,.904,.326],rot:[half,0,0]});
    if (splice) {
      // Two porcelain jaws. The hinged copper jumper bridges the break.
      g.cyl(.067,.067,.167,10,{...porcelain,at:[x,1.352,.346],rot:[half,0,0]});
      move.tube([[x,0,0],[x*1.48,.22,0],[x,.46,0],[0,.46,0]],.034,7,{...copper,div:11});
      move.cyl(.047,.056,.126,7,{...brass,at:[x*.43,.46,0],rot:[0,0,half]});
    } else move.box(.055, .47, .05, { ...brass, at: [x, .23, 0] });
  }
  if (!splice) {
    move.box(.56, .1, .08, { ...iron, at: [0, .46, 0] });
    move.cyl(.055,.055,.29,8,{color:0xae351d,at:[0,.46,.053],rot:[0,0,half]});
  }
  return .89;
}

/** Grounded. A pulse runs along the span towards the open relay. The pair
 * carries a steady current once the switch closes. One mesh, no light pass. */
export function yardLine(game: Game) {
  const a = STATIONS.find(s => s.flag === 'shift_splice')!;
  const b = STATIONS.find(s => s.flag === 'shift_relay')!;
  const wire = new Geo(), height = (s: Station) => game.terrain.h(s.x, s.z) + HEAD;
  const y0 = height(a), y1 = height(b), dx = b.x - a.x, dz = b.z - a.z;
  for (const side of [-1, 1]) {
    const points: [number,number,number][] = [];
    for (let i = 0; i <= 16; i++) {
      const t = i / 16;
      points.push([t * dx + side * LEAD, (y1 - y0) * t - 5.8 * t * (1 - t), t * dz]);
    }
    wire.tube(points, .044, 5, { color: 0xa86540, curve: false, div: 52 });
  }
  // Continue the same pulse down the ceramic pillars. A short player
  // standing at either switch can see the direction without looking up.
  const spanCount = wire.vertexCount, insulators: number[] = [];
  for (const far of [0,1]) for (let i = 0; i <= 8; i++) {
    const u = i / 8;
    for (const side of [-1,1])
      wire.cyl(.087,.087,.124,8,{at:[far*dx + side*.106,far*(y1-y0)-4.01+3.46*u,far*dz],color:0xd7aa70});
    while (insulators.length < wire.vertexCount - spanCount)
      insulators.push(far ? 1 - .16*u : .16*u);
  }
  const mesh = wire.mesh(worldMat(), false);
  mesh.name = 'yard-line';
  mesh.position.set(a.x, y0, a.z + LINE_Z);
  mesh.visible = false;
  game.scene.add(mesh);
  const { position, color, aEmit } = mesh.geometry.attributes;
  const phases = Float32Array.from({ length: position.count }, (_, i) => i < spanCount ? .16 + .68 * position.getZ(i) / dz : insulators[i-spanCount]);
  const signal = [0xa86540, 0xffc56b, 0x4fcac5].map(hex => new THREE.Color(hex));
  let last = 0, time = 0, closing = 0;
  return (dt: number) => {
    const p = game.player.pos;
    mesh.visible = !game.interior && Math.abs(p.x - (a.x + b.x) / 2) < 115 && Math.abs(p.z - (a.z + b.z) / 2) < 108;
    if (!mesh.visible) return;
    const switched = game.state.flag(b.flag);
    closing = switched ? closing + dt : 0;
    const stage = switched && (last !== 1 || closing >= CONTACT_TIME.shift_relay!) ? 2 : game.state.flag(a.flag) ? 1 : 0;
    if (stage !== last) {
      const c = signal[stage];
      for (let i = 0; i < color.count; i++) {
        color.setXYZ(i, c.r, c.g, c.b);
        aEmit.setX(i, stage === 2 ? .6 : 0);
      }
      color.needsUpdate = aEmit.needsUpdate = true;
      time = 0; last = stage;
    }
    if (stage !== 1) return;
    time = (time + dt) % 4.25;
    for (let i = 0; i < phases.length; i++) {
      const wave = Math.max(0, 1 - Math.abs(time - .37 - phases[i] * 3.12) / .32);
      aEmit.setX(i, 4.8 * wave * wave);
    }
    aEmit.needsUpdate = true;
  };
}

/** Moving handles fit within the machinery. The one walkable piece that
 * changes shape has two physical states, marked as gates for the world stamp. */
export function fixture(game: Game, station: Station, active: () => boolean, dock: DockTransfer) {
  const { x, z, flag } = station, g = new Geo(), move = new Geo();
  const root = new THREE.Group();
  const y = station.floor ?? (flag === 'shift_wedge' ? game.terrain.h(SPAN.x, SPAN.z) : game.terrain.h(x, z));
  root.position.set(x, y, z);
  root.name = flag;
  root.visible = false;
  const yaw = station.yaw;
  const lens = flag === 'shift_lens' ? surveyBearing(game, station) : null;
  const bearing = lens ? Math.atan2(Math.sin(lens.yaw - yaw), Math.cos(lens.yaw - yaw)) : 0;
  g.rotateY(yaw);
  let height = 0;
  let flex: (() => void) | undefined;
  switch (flag) {
    case 'shift_stack': gallery(g, move); break;
    case 'shift_hob': {
      // The offer comes from Odell in town. By the time the player walks
      // back to the docks the bridge matches the last frame, even on skip.
      const decks = [false, true].map(collapsed => {
        const piles = new Geo(), deck = new Geo();
        span(piles, collapsed);
        if (collapsed) mooring(piles, game.terrain.h(CLEAT.x,CLEAT.z) - y);
        spanDeck(deck, collapsed);
        const mesh = piles.mesh(worldMat()), slab = deck.mesh(worldMat());
        slab.position.set(SPAN.hinge, SPAN.height, 0);
        slab.name = collapsed ? 'Hinged timber' : 'Intact span';
        mesh.add(slab);
        const supports = game.physics.addStatic(piles.colliders, undefined, root.position);
        const floor = game.physics.addStatic(deck.colliders, undefined, root.position);
        const shapes = [...supports, ...floor], pos = new THREE.Vector3(), quat = new THREE.Quaternion();
        // Only the boards pivot. Every collidable surface uses the same pivot
        // and timing as the rendered slab, including its two surviving rails.
        const tilt = () => {
          const pitch = collapsed ? dock.pitch : -.018;
          if (pitch === slab.rotation.z) return;
          slab.rotation.z = pitch;
          for (let i = 0; i < floor.length; i++) {
            const spec = deck.colliders[i];
            floor[i].setTranslation(pos.copy(spec.pos).applyQuaternion(slab.quaternion).add(slab.position).add(root.position));
            floor[i].setRotation(quat.multiplyQuaternions(slab.quaternion, spec.quat));
          }
        };
        tilt();
        if (collapsed) flex = tilt;
        for (const s of shapes) game.physics.toggle(s);
        root.add(mesh);
        return { collapsed, mesh, shapes };
      });
      const apply = () => {
        for (const d of decks) {
          d.mesh.visible = d.collapsed === !!game.state.flag('shift_span');
          for (const s of d.shapes) s.setEnabled(d.mesh.visible);
        }
      };
      apply();
      game.state.events.on('flag', ({ key }) => { if (key === 'shift_span') apply(); });
      break;
    }
    case 'shift_wedge':
      g.box(2.75,.43,.6,{...wood,at:[.43,-.213,SPAN.track]});
      g.box(2.76,.103,.612,{...iron,at:[.43,.009,SPAN.track]});
      for(const x of [-.68,.3,1.46]) g.box(.127,.41,.631,{...iron,at:[x,-.212,SPAN.track]});
      for (const side of [-1,1]) g.box(2.55,.076,.048,{...brass,at:[.48,.039,SPAN.track+.255*side]});
      move.extrude([[-.58,0],[.58,0],[.58,.446],[-.58,.035]], .45, {color:0x2eb8ab,layer:T.TIMBER,emit:.21});
      move.box(1.23,.042,.464,{...brass,at:[0,.237,0],rot:[0,0,.341],emit:.24});
      move.box(.092,.46,.482,{...brass,at:[.55,.23,0],emit:.29});
      move.box(.109,.184,.321,{...iron,at:[.561,.252,0]});
      for (const i of [-1,1]) move.box(.212,.056,.032,{at:[.24,.194+.057*i,-.23],color:0xfff5c2,rot:[0,0,.56*i],emit:.56});
      break;
    case 'shift_crew': case 'shift_tag': case 'shift_vault_log':
      workbench(g, flag);
      if (flag === 'shift_tag') {
        move.box(.15, .224, .04, { ...brass, at: [0, 1.15, .13] });
        move.box(.112,.172,.014,{at:[0,1.15,.155],color:0xb53b20,emit:.23});
        move.torus(.054,.012,4,10,{...brass,at:[0,1.257,.126]});
        move.at(0,1.144,.164,0,() => pixelText(move,'B',.022,{color:PAL.cream,emit:.72,depth:.01}));
      } else {
        move.cyl(.083,.086,.012,10,{color:0xb62e21,at:[.24,.959,.31]});
        move.box(.068,.005,.068,{color:PAL.cream,at:[.24,.968,.31],rot:[0,.785,0]});
      }
      break;
    default: height = instrument(g, move, flag);
  }
  let glow: ReturnType<typeof signal> | undefined;
  if (g.pos.length) {
    const lens = flag !== 'shift_stack' ? indicator(g,flag) : null;
    const shell = g.mesh(worldMat());
    root.add(shell);
    if (lens) glow = signal(shell,lens);
    game.physics.addStatic(g.colliders, undefined, root.position);
  }
  const part = move.pos.length ? move.mesh(worldMat()) : null;
  if (part) {
    part.rotation.order = 'YXZ';
    root.add(part);
    if (flag === 'shift_splice' || flag === 'shift_relay') {
      // Rotate about the copper pins on the front of the enclosure.
      part.position.set(.347 * Math.sin(yaw),height,.347 * Math.cos(yaw));
    }
  }
  let wheel: THREE.Mesh | undefined, pawl: THREE.Mesh | undefined;
  if (flag === 'shift_props') {
    // A ratchet backs the upper collar once the jack takes the weight.
    const handle = new Geo(), dog = new Geo();
    handle.torus(.327,.037,5,24,{...brass});
    for (let i = 0; i < 3; i++) handle.box(.649,.054,.047,{...iron,rot:[0,0,i*Math.PI/3]});
    handle.cyl(.062,.062,.25,7,{...brass,rot:[half,0,0]});
    handle.cyl(.054,.054,.174,7,{at:[.294,0,.095],rot:[half,0,0],color:0xad4126,layer:T.METAL});
    for (let i=0; i<9; i++) {
      const a = i*Math.PI*2/9;
      handle.box(.074,.069,.086,{...brass,at:[.359*Math.cos(a),.359*Math.sin(a),0],rot:[0,0,a]});
    }
    dog.box(.381,.113,.117,{...iron,at:[.181,0,0]});
    dog.box(.107,.184,.145,{...brass,at:[.325,.037,0]});
    dog.cyl(.082,.082,.168,8,{...brass,rot:[half,0,0]});
    wheel = handle.mesh(worldMat());
    pawl = dog.mesh(worldMat());
    wheel.name = 'Windlass'; pawl.name = 'Safety catch';
    wheel.position.set(0,.821,.372);
    pawl.position.set(-.65,.653,.374);
    root.add(wheel,pawl);
  }
  const mark = footing(game, station, root);
  game.scene.add(root);
  let t = +!!game.state.flag(flag);
  return (dt: number) => {
    const p = game.player.pos;
    root.visible = !game.interior && Math.abs(p.x - x) < 95 && Math.abs(p.z - z) < 95
      && !(game.cameraRig.cine && (flag === 'shift_hob' || flag === 'shift_wedge'));
    flex?.();
    if (flag === 'shift_wedge') root.visible &&= !!game.state.flag('shift_span');
    if (mark) mark.visible = root.visible && !game.travelling && Math.hypot(p.x-x,p.z-z) < 23 && active();
    if (!root.visible || !part) return;
    const previous = t, duration = CONTACT_TIME[flag] ?? .74;
    t = flag === 'shift_wedge' ? dock.stroke : game.state.flag(flag) ? Math.min(1, t + dt / duration) : 0;
    glow?.(t === 1 ? 2 : t > 0 || active() ? 1 : 0);
    const k = t * t * (3 - 2 * t);
    part.position.y = height;
    part.rotation.y = yaw;
    switch (flag) {
      case 'shift_stack':
        part.visible = k > 0;
        part.position.set(.75 * Math.sin(yaw), 2.5, .75 * Math.cos(yaw));
        part.rotation.set((k - 1) * half, yaw, 0, 'YXZ');
        break;
      case 'shift_tag': part.visible = !k; break;
      case 'shift_wedge': part.position.set(dock.wedgeX, .061, SPAN.track); break;
      case 'shift_lens': part.rotation.set(lens!.pitch * k, yaw + bearing * k, 0, 'YXZ'); break;
      case 'shift_bypass': part.rotation.z = k * Math.PI * 1.5; break;
      case 'shift_splice': case 'shift_relay': part.rotation.x = 1.36 * (1 - k); break;
      case 'shift_props': {
        const rise = smooth(0,.79,t);
        // The brass plating meets the underside at 2.80 m. The gear then
        // returns just one tooth to take the slack out of the old brace.
        part.position.y += 1.0415 * rise;
        wheel!.rotation.z = -rise * Math.PI * 2.6 + .142 * smooth(.8,.97,t);
        pawl!.rotation.z = -.96 * (1 - smooth(.66,.95,t));
        if (previous < .79 && t >= .79) {
          const pos = { x, y:y+2.788, z:z+.21 };
          game.fx.emit(pos, { count:16, gravity:9, radius:.35, up:.22, speed:[.25,.91], life:[.25,.65],
            size:[.042,.079],color:0xe7c08f,glow:1,additive:false });
          game.sfx('hit_wood',{pos,pitch:.71});
          game.haptic(22);
        }
        break;
      }
      default: part.visible = k > 0;
    }
  };
}
