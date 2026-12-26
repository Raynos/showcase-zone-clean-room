import type { Game } from '../game';
import { PADS, TOWN } from '../world/layout';

/**
 * Overview engravings. Coordinates mark the foot of each subject, with
 * shadows towards the southeast. Ink onto small transparent plates on the
 * first Atlas visit and release them on close. The close survey and wrist
 * dial keep the true plan, including the passage under the clock.
 */
const ink = '#3b2b22', straw = '#ffdfa2', brass = '#d19645', rust = '#a94d31', patina = '#467571';
const pale = '#ffefbc', soot = '#493e37', stone = '#c8a77a', cold = '#9bdfd5';

type Artist = (tools: ReturnType<typeof burin>) => void;
function burin(c: CanvasRenderingContext2D) {
  const cut = (path: string, fill = '', w = 1.6, color = ink) => {
    const p = new Path2D(path);
    if (fill) { c.fillStyle=fill; c.fill(p); }
    if (w) { c.strokeStyle=color; c.lineWidth=w; c.stroke(p); }
  };
  const oval = (x:number,y:number,w:number,h:number,fill:string,line=1.4,color=ink) => {
    c.beginPath(); c.ellipse(x,y,w,h,0,0,Math.PI*2);
    if (fill) { c.fillStyle=fill; c.fill(); }
    if (line) { c.strokeStyle=color; c.lineWidth=line; c.stroke(); }
  };
  const at = (x:number,y:number,k:number,draw:()=>void) => {
    c.save(); c.translate(x,y); c.scale(k,k); draw(); c.restore();
  };
  const beam = (p:string,w=4,color=brass) => {
    cut(p,'',w+2); cut(p,'',w,color); cut(p,'',.7,straw);
  };
  const ground = (size=1) => at(0,0,size,()=>{
    cut('M-39 0L-18 -4L-9 -9L26 -7L42 0L26 3L36 5L16 6L11 10L-19 6L-10 4Z','#42251360',0);
    cut('M-34 -4L-23 -6M-38 3H-19M25 2H39M-11 8H8M16 7H23','',1,'#483423a8');
  });
  const pennant = (x:number,y:number) => at(x,y,1,()=>{
    cut('M0 0V-15','',1.6); cut('M0 -14Q4 -16 9 -13L16 -13L11 -10L14 -7Q3 -11 0 -7Z',rust,1.2);
    cut('M1 -13H6','',1,straw);
  });
  const box = (x:number,y:number,k=1) => at(x,y,k,()=>{
    cut('M-9 -14L-2 -17L8 -16L8 -3L2 0L-9 -1Z',straw);
    cut('M-9 -14L2 -13V0L-9 -1Z','#c58545',1.2);
    cut('M2 -13L8 -16V-3L2 0Z','#835030',1);
    cut('M-8 -12L1 -1M1 -12L-8 -3','',2,ink);
    cut('M-8 -12L1 -1','',1,straw);
  });
  const shed = (x:number,y:number,k=1) => at(x,y,k,()=>{
    cut('M-17 -10L-8 -20H11L17 -10V0H-17Z',stone);
    cut('M2 0V-10L10 -20L17 -10V0Z','#8c5d40',1);
    cut('M-20 -10L-10 -21H11L2 -10Z',rust);
    cut('M-18 -10H3L11 -20L19 -10','',1.5,ink);
    cut('M-13 -20H9M-13 -8H-1','',1.3,straw);
    cut('M-11 -5H-7M-4 -5H-1M8 -1V-6H13V-1','',3,ink);
  });
  return {cut,oval,at,beam,ground,pennant,box,shed};
}

/** Terraced cargo and the amber lamp above the last tier. */
const stack: Artist = ({cut,oval,ground,box})=>{
  ground();
  for (const [y,n] of [[-3,4],[-17,3],[-31,2],[-45,1]]) {
    for (let i=0;i<n;i++) box((i-(n-1)*.5)*15,y+i*.7);
  }
  box(-27,4,.8); box(3,6,.86); box(16,6,.8);
  oval(0,-62,4,4,'#ffb83d',2);
  cut('M0 -66V-69M-11 -61H-7M7 -61H11','',1.6,straw);
};

/** Raised jib at the docks, hammerhead and plate sling at Slipway One. */
const crane = (slip:boolean): Artist => ({cut,oval,at,ground,beam,box,shed})=>{
  ground();
  if (slip) {
    cut('M-40 -5L-34 3L35 5L42 -6L4 -4Z','#825440');
    cut('M-31 -1H29M-20 -13V0M21 -10V-1','',1.6);
    shed(-23,-3,.76);
  } else { box(-26,-4,.84); box(-14,0); box(29,0,.73); }
  at(-4,0,1,()=>{
    cut('M-13 -2L-7 -37H6L14 -3L8 -1H-12Z','#392c2640');
    cut('M-11 -3L9 -15L-8 -25L6 -34M12 -3L-9 -15L7 -25L-6 -34','',2.2);
    beam('M-12 -2L-6 -36H5L13 -2',3.8,slip?rust:brass);
    beam('M-9 -16H9M-7 -28H7',2.2);
    cut('M-6 -37L0 -58L8 -37Z',stone);
    cut(slip?'M-25 -46L0 -58L42 -40M0 -58L22 -40':'M-20 -42L0 -58L34 -65M0 -58L22 -51','',1.4);
    if (slip) {
      cut('M-25 -41H42V-36L7 -33H-25Z',rust);
      cut('M-24 -39H40','',1.5,straw);
      cut('M-23 -41V-49H-9V-41M-22 -33V-27H-12V-33',soot);
      cut('M28 -35V-21L15 -14M33 -35V-21L41 -14','',1.5);
      cut('M15 -14L41 -15V-8L15 -7Z',patina);
      cut('M18 -13H38','',1,cold);
    } else {
      cut('M-18 -41L-6 -42L33 -66L36 -62L5 -34H-19Z',brass);
      cut('M0 -40L7 -38L6 -45L13 -43L12 -49L19 -48L18 -53L25 -54L25 -57L31 -59','',1.4);
      cut('M33 -60V-36M35 -60V-36M34 -35L27 -28M34 -35L40 -28','',1.3);
      box(34,-17,.8);
    }
    cut('M-9 -40H4V-31H-9Z',patina); cut('M-7 -37H2','',2,cold);
    oval(0,-58,2.6,2.6,'#f65732',1);
    oval(slip?42:35,slip?-40:-63,2.6,2.6,'#f65732',1);
  });
};

const plumb: Artist = ({cut,oval,ground,beam})=>{
  ground();
  cut('M-37 -1L-32 -13H-19L-13 -8H27L36 2L25 6H-24Z','#ad6b46');
  cut('M-31 -11L-29 -5H-17L-13 1H27','',2,straw);
  beam('M0 -56L4 -12',4,soot);
  cut('M-18 -20H18M0 -50V-25','',2.6);
  cut('M-7 -26L0 -35L7 -26L0 -8Z',straw);
  cut('M0 -34L7 -26L0 -8Z',brass,.75);
  beam('M-27 -2L-1 -57H2L27 -2',5.5,'#9c6437');
  for (const i of [-1,1]) {
    for (let j=1;j<=3;j++) oval(i*(j*6.1+1),-56+13*j,5.2,2.6,cold,1.15);
  }
  oval(0,-55,6,4,brass);
  cut('M-6 -58L0 -65L6 -58Z',patina);
  oval(0,-64,2.8,2.8,pale);
};

const smelter: Artist = ({cut,oval,at,ground,beam})=>{
  ground();
  cut('M-12 -52Q-25 -58 -15 -61Q-22 -67 -14 -68Q-1 -72 5 -63Q22 -68 34 -63L28 -60L42 -54Q29 -58 16 -53L3 -57Z','#514a3fb0',1,'#514a3f');
  const chimney = ()=>{
    cut('M-9 -9L-5 -53H6L10 -9Z','#995132');
    cut('M-8 -12L-4 -51H0L-1 -12Z',brass,0);
    cut('M2 -51L5 -51L10 -9H4Z',soot,0);
    cut('M-6 -44H6M-8 -31H8M-8 -20H8','',3.1);
    cut('M-8 -49V-55H8V-49Z',soot);
    oval(0,-55,8,2.7,'#fd883d');
    cut('M-5 -55Q-10 -60 -5 -65L-2 -58L3 -67L4 -61L7 -63Q8 -57 5 -55Z','#e84819',.9,'#a94622');
    cut('M-2 -55L1 -61L3 -55Z','#ffe48b',0);
  };
  at(12,-3,.87,chimney); at(-11,1,1,chimney);
  beam('M-28 -5V-21L-23 -26H21L28 -19V-4',4,soot);
  cut('M-23 0V-15L-16 -20H13L21 -13V2Z','#78503d');
  cut('M-30 -10H-22V0H-30ZM22 -12H29V0H22Z',brass);
  for (const i of [-12,0,12]) at(i,0,1,()=>{
    cut('M-5 -1V-9Q0 -17 5 -9V-1Z','#ea6725',2);
    cut('M-3 -1L0 -9L3 -1Z','#fff096',0);
  });
};

const coil: Artist = ({cut,oval,ground,at})=>{
  ground();
  for (const sign of [-1,1]) at(sign*27,0,.62,()=>{
    cut('M-8 -1L-3 -41H3L8 -1Z',soot);
    for (const y of [-19,-27,-35]) oval(0,y,7,3,cold);
  });
  oval(0,-4,23,8,soot);
  oval(0,-8,20,6,brass);
  cut('M-11 -10L-6 -52H6L11 -10Z',patina);
  cut('M-2 -10V-52','',4,soot);
  for (const y of [-15,-25,-35,-45]) {
    oval(0,y,15,5,patina); oval(0,y-2,15,4,cold);
    oval(0,y-4,9,2,brass,1);
  }
  cut('M-23 -53L-8 -60H8L23 -53Q16 -44 -16 -48Z',patina);
  oval(0,-54,24,5,brass);
  oval(0,-56,16,4,pale);
  cut('M-6 -56L0 -68L6 -56Z',cold);
  const arc='M-2 -66L-32 -54L-23 -50L-41 -46L-27 -28M3 -66L34 -57L27 -51L41 -43L26 -26';
  cut(arc,'',4,patina); cut(arc,'',2,'#edfff5');
};

const clock: Artist = ({cut,oval,ground,shed})=>{
  ground();
  shed(-22,0,.88); shed(25,0,.77);
  cut('M-15 3L-13 -40L6 -48L16 -41V1H4V-13Q-4 -23 -10 -13V3Z',straw);
  cut('M6 -42L16 -39V0H6Z','#9e6339',1);
  cut('M-19 -38L-3 -62L10 -52L19 -37L6 -33Z',patina);
  cut('M-3 -61L7 -36L16 -38Z','#244441',1);
  cut('M-18 -39L6 -35L19 -39M-16 -21L5 -19L16 -23','',2.6);
  cut('M-13 -40L-3 -58L2 -39','',1.6,cold);
  cut('M-3 -61V-68M11 -14V-8','',2.1);
  oval(-3,-66,2.3,2.3,brass);
  oval(-4,-30,11,11,brass); oval(-4,-30,8.6,8.6,pale,1);
  cut('M-4 -36V-30L1 -28','',1.9);
  cut('M-10 -13Q-3 -23 4 -13V3H-10Z',soot,1);
  cut('M-8 3L-1 -8H3L4 3Z',stone,0);
};

const trestles = (kind: 'climb'|'physics'|'grapple'): Artist => ({cut,oval,at,ground,beam,pennant,shed})=>{
  ground();
  const tower = (x:number,y:number,k:number)=>at(x,y,k,()=>{
    cut('M-10 -3L-7 -44H7L10 -3Z','#684a304f',2);
    cut('M-10 -2L8 -18L-8 -30L7 -43M10 -2L-8 -18L8 -30L-7 -43','',2.5);
    beam('M-10 0L-7 -42M10 0L7 -42',3,stone);
    beam('M-11 -14H11M-12 -40H12',4);
    cut('M-11 -43L-7 -50H9L12 -43Z',patina);
    pennant(-4,-50);
  });
  if (kind==='grapple') {
    tower(-24,-3,.57); tower(24,-3,.79); tower(0,2,1);
    cut('M-24 -30Q-15 -24 0 -45Q12 -30 24 -39','',2.6);
    for (const [x,y] of [[-27,-24],[13,-35]]) oval(x,y,5,5,cold,2);
  } else if (kind==='physics') {
    tower(22,-1,.9); shed(-18,0,.95);
    beam('M-30 -10Q2 -17 18 -34',6,patina);
    oval(5,-32,8,8,soot,2); oval(2,-35,2.6,2.6,pale,0);
    cut('M-20 -5V-12M5 -4V-20','',3.8);
  } else {
    tower(-26,-2,1); tower(26,0,.8);
    cut('M-26 -42Q-3 -28 26 -34M-26 -32Q-3 -18 26 -24','',2);
    for (let i=-20;i<24;i+=6) {
      const t=(i+26)/52;
      at(i,-42+28*t-20*t*t,1,()=> cut('M0 0V10','',2));
    }
    beam('M-26 -32Q-3 -18 26 -24',4);
  }
};

const range: Artist = ({cut,oval,ground,beam,pennant})=>{
  ground();
  cut('M-32 -1V-24L-27 -37H27L33 -24V-1Z','#97704a');
  cut('M-36 -28L-27 -39H26L36 -28Z',patina);
  beam('M-35 -27H35M-29 -25V0M29 -25V0',3,brass);
  pennant(0,-39);
  for (const x of [-19,0,19]) {
    for (const r of [8,5,2.4]) oval(x,-14,r,r,r===5?rust:pale,r===8?1.6:0);
  }
};

const ramps: Artist = ({cut,ground,pennant,beam,box})=>{
  ground();
  cut('M-31 -5L-39 -26L-28 -36Q-4 -3 18 -36H34V-6L0 4Z',patina);
  cut('M-39 -26H-27L-17 -35H-28Z',brass);
  cut('M-27 -26Q-10 6 9 -26L18 -36Q1 -10 -17 -35Z',straw);
  cut('M-30 -24Q-8 12 11 -24L9 -4H-30Z',rust);
  cut('M-21 -14Q-7 3 5 -15','',1.8,straw);
  beam('M-38 -26H-28M9 -26H23L33 -36',3);
  pennant(-32,-32); pennant(26,-36);
  box(27,3,.78);
};

const platforms: Artist = ({cut,oval,at,ground,pennant})=>{
  ground();
  oval(0,-7,34,10,patina);
  cut('M-31 -13L-26 -18H31L36 -13Z',cold,1);
  for (const [x,y] of [[-20,-5],[0,-18],[21,-31]]) at(x,y,1,()=>{
    cut('M-7 0V-11H8V0Z',soot);
    cut('M-10 -11H6L11 -15H-6Z',straw);
    cut('M-10 -11V-7H6V-11Z',brass,1);
    cut('M-4 -6V-1M1 -6V-1','',1.5,cold);
  });
  pennant(20,-44);
};

const orrery: Artist = ({cut,oval,ground})=>{
  ground(.58); oval(0,-1,20,5,patina);
  cut('M-6 -3L0 -24L7 -3Z',brass);
  oval(0,-23,14,14,'',4);
  oval(0,-23,14,14,'',2,straw);
  oval(0,-23,5,5,brass);
  cut('M-15 -33C-26 -16 28 -4 16 -20C6 -35 -25 -36 -15 -26','',3);
  cut('M-15 -33C-26 -16 28 -4 16 -20C6 -35 -25 -36 -15 -26','',1.5,pale);
};

const courseArt = { range, physics:trestles('physics'), climb:trestles('climb'),
  grapple:trestles('grapple'), hover:ramps, movers:platforms };
const eastern = [stack,crane(false),plumb,smelter,crane(true),coil];

interface Picture { image: HTMLCanvasElement; x:number; z:number; scale:number; }
interface SurveyData { dressing?: {info?:{anchors?:Record<string,{x:number;z:number}>}}; }

export function landmarks(g: Game) {
  const list:Picture[] = [];
  const add = (artist:Artist,x:number,z:number,scale:number)=>{
    const image = document.createElement('canvas');
    image.width=288; image.height=264;
    const c=image.getContext('2d')!;
    c.scale(3,3); c.translate(48,73); c.lineJoin=c.lineCap='round';
    artist(burin(c));
    list.push({image,x,z,scale});
  };
  // The stack and the quarry can move with the dressing seed. Keep their
  // position, orientation and exact routes independent of illustration size.
  const compile = ()=>{
    const sites=(g as Game & SurveyData).dressing?.info?.anchors;
    eastern.forEach((artist,i)=>{
      const at=sites?.['L'+(i+1)];
      if (at) add(artist,at.x,at.z,i===0?.58:i===5?.61:.81);
    });
    for (const [id,artist] of Object.entries(courseArt)) {
      const {x0,x1,z0,z1}=PADS[id];
      add(artist,(x0+x1)/2,(z0+z1)/2+(z1-z0)*.18,id==='hover'?.92:id==='grapple'?.56:.7);
    }
    add(clock,-72.5,2,.78); add(orrery,TOWN.plazaX,TOWN.plazaZ,.62);
  };
  // Protected silhouettes, for the lettering pass. Same centre+size
  // convention as the live pin collision rectangles.
  const pictures:number[]=[];
  return (c:CanvasRenderingContext2D,sx:(v:number)=>number,sz:(v:number)=>number,z:number) => {
    pictures.length=0;
    if (z>2.3 || z<.31) return pictures;
    if (!list.length) compile();
    c.save();
    c.globalAlpha=Math.min(1, (2.3-z)*2, (z-.31)*12);
    for (const {image,x,z:y,scale} of list) {
      const k=z*scale, a=sx(x), b=sz(y);
      c.drawImage(image,a-48*k,b-73*k,96*k,88*k);
      if (c.globalAlpha>.4) pictures.push(a,b-24*k,54*k,48*k);
    }
    c.restore();
    return pictures;
  };
}
