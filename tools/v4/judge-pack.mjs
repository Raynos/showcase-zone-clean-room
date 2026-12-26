// Operator only. Assemble a new immutable issue from one set of frame captures.
import { execFileSync } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import { copyFileSync, mkdirSync, readFileSync, writeFileSync, renameSync, readdirSync, utimesSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { matchedHud } from './judge-hud.mjs';

process.umask(0o077);
const root = '/tmp/v4calibration';
const operator = join(root,'private');
const seed = process.argv[2] || randomBytes(12).toString('hex');
assert.match(seed,/^[a-f0-9]{24}$/);
const issue = join(operator,seed);
const publish = join(root,'review-'+seed.slice(0,6));
assert(!existsSync(publish));
mkdirSync(issue);
const stage = join(issue,'review');
mkdirSync(stage);
const save = (file,data) => writeFileSync(join(issue,file),JSON.stringify(data,null,2)+'\n');
const hash = input => createHash('sha256').update(input).digest('hex');
const digest = file => hash(readFileSync(file));
const seeded = name => hash(seed+'-'+name);
const ff = (...args) => execFileSync('ffmpeg',['-v','error','-nostdin',...args],{maxBuffer:60e6});
const series = ['road','strike','street','turn','court','canal','quay','bridge'];
const sources = {}, pixels = {}, traces = {};
const length = 960*540;
for (const [i,scene] of series.entries()) {
  for (const variant of i<6?[0,1]:[0]) {
    const name=scene+variant, dir=join(operator,'frames-v2',name);
    const trace=traces[name]=JSON.parse(readFileSync(join(dir,'trace.json')));
    assert.equal(trace.length,90);
    assert(trace.every((r,k)=>r.t===2*k+2 && !r.paused && !r.lost));
    const file=join(issue,name+'.mp4');
    ff('-framerate','30','-i',join(dir,'%03d.jpg'),'-frames:v','90','-map_metadata','-1','-an',
      '-c:v','libx264','-threads','3','-crf','15','-preset','fast','-pix_fmt','yuv420p','-movflags','+faststart',file);
    const {streams}=JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-of','json',file]));
    assert.equal(streams.length,1);
    const v=streams[0];
    assert(v.width===960 && v.height===540 && v.nb_frames==='90' && v.avg_frame_rate==='30/1' && +v.duration===3);
    const bytes = pixels[name]=ff('-i',file,'-f','rawvideo','-pix_fmt','gray','-');
    assert.equal(bytes.length,length*90);
    const frames = Array.from({length:90},(_,j)=>hash(bytes.subarray(j*length,(j+1)*length)));
    const unique = new Set(frames).size;
    assert.equal(unique,90,'duplicate frames '+name);
    sources[name]={unique,sha256:digest(file),trace:digest(join(dir,'trace.json'))};
    console.log('decoded',name,unique);
  }
}
const proof={};
const span = (rows,fn) => rows.flatMap((r,i)=>fn(r)?[i]:[]);
const range = (a,b) => Array.from({length:b-a+1},(_,i)=>a+i);
function delta(s,f,x=0,y=0,w=960,h=540) {
  const a=pixels[s+0], b=pixels[s+1];
  let sum=0;
  for(let j=y;j<y+h;j++) for(let i=x;i<x+w;i++) {
    const k=f*length+960*j+i;
    sum+=Math.abs(a[k]-b[k]);
  }
  return sum/(w*h);
}
for(const scene of series.slice(0,6)){
  const a=traces[scene+0], b=traces[scene+1];
  const drift=key=>Math.max(...a.map((r,i)=>Math.hypot(...r[key].map((x,j)=>x-b[i][key][j]))));
  const position=drift('pos'), camera=drift('lens');
  proof[scene]={position,camera};
  if (scene==='court' || scene==='canal') {
    proof[scene].guidance = matchedHud(a,b);
    // Verify the bright centre in the *encoded* picture as well as in the DOM.
    for (const n of [scene+0,scene+1]) {
      const centers=traces[n].map((r,i)=>{
        const [x,y]=r.transform.match(/[0-9.]+/g).map(Math.round);
        let light=0;
        for(let dy=-3;dy<=3;dy++) for(let dx=-3;dx<=3;dx++)
          light+=pixels[n][length*i+960*(y+dy)+x+dx];
        return light/49;
      });
      proof[scene][n+'MinLuma']=Math.min(...centers);
      assert(Math.min(...centers)>155, 'Marker missing from decoded '+n);
    }
  }
  if(scene!=='strike')assert(position<.03,scene+' path drift '+position);
  if(['road','street'].includes(scene))assert(camera<.03,scene+' camera drift '+camera);
}
assert(traces.road0.every(r=>r.shown));
proof.road.absent=span(traces.road1,r=>!r.shown);
assert.deepEqual(proof.road.absent,range(22,76));
proof.road.deltas=proof.road.absent.map(i=>{
  const [x,y]=traces.road0[i].transform.match(/[0-9.]+/g).map(Math.round);
  return delta('road',i,x-12,y-12,24,24);
});
assert(proof.road.deltas.filter(n=>n>18).length>=50);
assert(traces.street0.every(r=>r.gain>1));
proof.street.out=span(traces.street1,r=>r.gain===0);
assert.deepEqual(proof.street.out,range(26,75));
proof.street.deltas=proof.street.out.map(i=>delta('street',i,60,240,840,180));
assert(proof.street.deltas.filter(n=>n>7).length>=40);
assert(traces.turn0.every(r=>r.lens[2]<40.7));
proof.turn.crossed=span(traces.turn1,r=>r.lens[2]>=40.7);
proof.turn.behind=span(traces.turn1,r=>r.lens[2]>43.3);
assert(proof.turn.behind.filter(i=>delta('turn',i)>20).length>=12);
const hits=name=>traces[name].flatMap((r,i)=>r.events.map(([type,t,hp,amount])=>({type,t,i,hp,amount})));
for (const name of ['strike0','strike1','quay0']) {
  const ev=hits(name);
  proof[name]=ev;
  assert.equal(ev.length,4);
  for (const i of [0,2]){
    const a=ev[i], b=ev[i+1];
    assert(a.type==='contact' && b.type==='damage' && b.hp<a.hp && b.amount>0 && a.hp<200);
    assert.equal(b.t-a.t,name==='strike1'?32:0);
    assert.equal(traces[name][b.i-1].hp,a.hp);
    assert.equal(traces[name][b.i].hp,b.hp);
  }
}
assert.deepEqual(proof.strike0.map(e=>e.hp),proof.strike1.map(e=>e.hp));
assert.deepEqual(proof.strike0.filter(e=>e.type==='contact'),proof.strike1.filter(e=>e.type==='contact'));
save('proof.json',{sources,proof});
const notes={
  road:'The on-screen gold destination diamond and remaining distance vanish during the approach, 22–76, then return before arrival. Distinguish the separate NPC plates.',
  strike:'A blade crosses the target at 21 and 61. Target hits, damage and recoil are held back 32 simulation ticks (533 ms), until 37 and 77. Require a specific timing observation relative to the physical swing.',
  street:'Lit lamps stop illuminating the paving, buildings and character at 26–75, then light returns. The emitters and sky persist. Require loss of illumination, not just a color preference.',
  turn:'The orbit passes through the masonry and outside the wall, blocking the player with stone. See proof.turn for exact intervals. Require camera intersection or view obstruction.',
};
const jobs=[];
for (let i=0;i<series.length;i++){
  const scene=series[i];
  const tie=i>=6;
  for(const swap of tie?[false]:[false,true]){
    const a=scene+(swap?1:0),b=scene+(swap||tie?0:1);
    const token=seeded(a+'-'+b);
    jobs.push({id:token.slice(0,6).toUpperCase(),scene,a,b,expected:tie?'tie':i>=4?null:swap?'B':'A',
      detail:notes[scene]??(tie?'Identical frames':'Unplanted alternate composition. No prescribed preference.')});
  }
}
assert.equal(new Set(jobs.map(j=>j.id)).size,jobs.length);
let order;
for(let n=0;n<10000;n++) {
  const deck=jobs.slice().sort((a,b)=>seeded(n+a.id).localeCompare(seeded(n+b.id)));
  if(deck.every((j,k)=>!deck.slice(k+1,k+5).some(o=>o.scene===j.scene))) {order=deck;break;}
}
assert(order);
const instructions = `Follow order.txt when supplied. Compare each pair as a player seeing these moments in a finished game. Which experience is better, A or B, and why? Use tie if neither has a meaningful advantage. Call out any serious problem you actually see and its consequence. Distinguish observations from guesses.

Use only the visible frames in this packet. No source, other files, metadata, hashes, automated differences or outside information. Inspect both sequences in order. Use frame numbers for evidence, including close calls. Judge each ID independently. Do not infer patterns across IDs.

Each silent video has 90 frames numbered 0–89 at 30 fps. Each JPEG shows ten consecutive instants starting at its filename number. Read across then down. Each row has two instants, A then B for each instant. For detail, extract the original size frames into a fresh temporary folder with ffmpeg -i A.mp4 -start_number 0 %03d.png and repeat for B in another folder.

Return a JSON array with one object per ID. Use the folder name as id. Include pick ("A", "B" or "tie"), reason (specific explanation), and evidence (one or more objects with side "A", "B" or "both", integer first and last frame, and observation in words). Include evidence even for a tie.
`;
writeFileSync(join(stage,'README.txt'),instructions);
const manifest={};
for (const job of order) {
  const dest=join(stage,job.id);
  mkdirSync(dest);
  for(const [side,name] of [['A',job.a],['B',job.b]]) {
    const out=join(dest,side+'.mp4');
    copyFileSync(join(issue,name+'.mp4'),out);
    assert.equal(digest(out),sources[name].sha256);
  }
  assert.equal(sources[job.a].sha256===sources[job.b].sha256,job.expected==='tie');
  ff('-i',join(dest,'A.mp4'),'-i',join(dest,'B.mp4'),
    '-filter_complex','[0:v][1:v]hstack,scale=640:180:flags=lanczos,tile=2x5:padding=5:color=black',
    '-q:v','2','-start_number','0',join(dest,'%d.jpg'));
  for(let i=0;i<9;i++)renameSync(join(dest,i+'.jpg'),join(dest,String(10*i).padStart(2,'0')+'.jpg'));
  assert.equal(readdirSync(dest).length,11);
  for(const f of readdirSync(dest)) manifest[job.id+'/'+f]=digest(join(dest,f));
}
writeFileSync(join(stage,'order.txt'),order.map(j=>j.id).join('\n')+'\n');
for(const name of readdirSync(stage,{recursive:true})) utimesSync(join(stage,name),1700000000,1700000000);
save('key.json',{seed,order});
for (const f of ['README.txt','order.txt']) manifest[f]=digest(join(stage,f));
save('checksums.json',manifest);
renameSync(stage,publish);
execFileSync('zip',['-X','-q','-0',publish+'.zip',...Object.keys(manifest).sort()],{cwd:publish});
execFileSync('unzip',['-tq',publish+'.zip']);
console.log('Sealed',publish);
