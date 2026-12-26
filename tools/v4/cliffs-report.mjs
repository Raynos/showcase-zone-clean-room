// From repo root: node tools/v4/cliffs-report.mjs /tmp/v4cliffs
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync,existsSync,renameSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {join,resolve} from 'node:path';
import {bands} from './cliffs-spots.mjs';

process.umask(0o077);
const dir=resolve(process.argv[2]||'/tmp/v4cliffs');
const {rows,spots,lights,revision,width,height}=JSON.parse(readFileSync(join(dir,'audit.json')));
const old=revision.slice(0,7);
const pack=join(dir,'review'), blind=join(dir,'blind');
for(const d of [pack,blind])mkdirSync(d,{recursive:true});
assert.equal(spots.length,32);
assert.equal(new Set(spots.map(s=>s.x+','+s.z)).size,32);
assert.equal(new Set(spots.filter(s=>s.feature==='cliff').map(s=>s.band)).size,6);
assert.equal(rows.length,128,'Incomplete capture');
const pairs=[],dist=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
const delta=(n,b)=>+(100*(n/b-1)).toFixed(2);
for(const s of spots)for(const [light,h] of Object.entries(lights)){
  const key=s.id+'-'+light;
  const read=rev=>rows.find(r=>r.rev===rev && r.key===key);
  const now=read('current'), base=read(old);
  const lens=rows.find(r=>r.rev==='current' && r.key===s.id+'-noon').lens;
  for (const r of [now,base]){
    assert.ok(r && r.calls>0 && r.triangles>0 && r.grounded && r.zoom===1,key+' invalid player');
    assert.equal(r.hour,h);
    assert.deepEqual(r.size,[width,height]);
    assert.equal(r.zone,bands[s.band-1],key+' zone');
    assert.ok(dist([s.x,s.z],[r.player[0],r.player[2]])<.02,key+' relocated player');
    for(const k of ['pos','rot','projection'])assert.ok(dist(lens[k],r.lens[k])<1e-8,key+' camera '+k);
  }
  assert.ok(dist(now.player,base.player)<.05,key+' player differs');
  pairs.push({key,spot:s.id,band:now.zone,feature:s.feature,light,x:s.x,z:s.z,
    oldCalls:base.calls,calls:now.calls,dCalls:now.calls-base.calls,
    oldTris:base.triangles,tris:now.triangles,dTris:now.triangles-base.triangles,
    playerGap:dist(now.player,base.player).toFixed(5),baseCameraShift:dist(lens.pos,base.native.pos).toFixed(4)});
}
const csv=(file,list)=>writeFileSync(file,[Object.keys(list[0]),...list.map(Object.values)].map(r=>r.join(',')).join('\n')+'\n');
csv(join(pack,'pairs.csv'),pairs);
const summary=[];
for(const [group,set] of [['All',pairs],['Cliffs',pairs.filter(r=>r.feature==='cliff')],...bands.map(name=>[name,pairs.filter(r=>r.band===name)]),...Object.keys(lights).map(light=>[light,pairs.filter(r=>r.light===light)])]){
  const sum=k=>set.reduce((a,r)=>a+r[k],0);
  summary.push({group,n:set.length,callsPct:delta(sum('calls'),sum('oldCalls')),trisPct:delta(sum('tris'),sum('oldTris')),
    callsUp:set.filter(r=>r.dCalls>0).length,trisUp:set.filter(r=>r.dTris>0).length});
}
console.table(summary);
console.table(pairs.filter(r=>r.dCalls>0||r.dTris>0));
csv(join(pack,'summary.csv'),summary);
writeFileSync(join(pack,'cameras.json'),JSON.stringify({revision,lights,width,height,spots,rows}));
const replay=join(dir,'repeat','audit.json');
if(existsSync(replay)){
  const check=JSON.parse(readFileSync(replay));
  assert.equal(check.revision,revision);
  assert.equal(check.rows.length,128);
  for(const [i,r] of check.rows.entries()){
    const first=rows[i];
    assert.ok(r.rev===first.rev && r.key===first.key && r.grounded);
    assert.ok(dist(r.player,first.player)<.05,r.key+' player drift');
    for(const k of ['pos','rot','projection']) assert.ok(dist(r.lens[k],first.lens[k])<1e-8);
  }
  csv(join(pack,'repeat.csv'),pairs.map(({key},i)=>{
    const now=check.rows[i],base=check.rows[i+64];
    return {key,oldCalls:base.calls,calls:now.calls,dCalls:now.calls-base.calls,
      oldTris:base.triangles,tris:now.triangles,dTris:now.triangles-base.triangles};
  }));
}

// In-world lettering survives hiding the HTML HUD. Reviewed rectangles in
// a 560x315 proof, blurred only on copies. Inspect both lights on a new build.
const letters={
  2:[[161,98,196,115],[219,86,255,97],[316,104,335,115]],
  3:[[242,58,281,71],[367,76,404,95],[436,89,456,98]],
  4:[[245,34,310,54]],5:[[267,54,299,67]],
  7:[[199,76,257,90],[133,101,186,139],[312,86,347,99]],
  9:[[164,62,201,74]],12:[[401,19,449,73]],16:[[211,51,241,64]],
  18:[[269,93,298,104]],19:[[180,68,220,81],[278,74,305,83],[93,82,112,91]],
  20:[[431,83,456,95],[82,82,106,95]],
  21:[[254,47,299,63]],22:[[17,56,94,78],[250,58,295,77]],
  23:[[520,81,560,95]],25:[[256,68,283,80]],26:[[359,68,390,81]],
  27:[[170,108,197,117],[353,65,384,80],[416,60,441,72]],
  29:[[162,61,209,75]],31:[[251,25,315,51]],32:[[164,69,196,80],[336,79,364,88]],
};
const magick=(...args)=>execFileSync('magick',args,{env:{...process.env,MAGICK_THREAD_LIMIT:'1'}});
const font=[process.env.CLIFFS_FONT,'/System/Library/Fonts/Supplemental/Arial Bold.ttf','/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'].find(f=>f&&existsSync(f));
assert.ok(font,'Set CLIFFS_FONT to a local bold font');
const raw=(rev,key)=>join(dir,rev,key+'.jpg');
const numbered=i=>String(i+1).padStart(2,'0');
let seed=4187;
const shuffle=a=>{
  for(let i=a.length-1;i>0;i--){
    seed=seed*16807%2147483647;
    const j=seed%(i+1); [a[i],a[j]]=[a[j],a[i]];
  }
  return a;
};
const answers=[];
for(const [index,light] of Object.keys(lights).entries()){
  const letter=index?'B':'A',files=[];
  for(const [i,s] of shuffle([...spots]).entries()){
    const code=letter+numbered(i),file=join(blind,code+'.jpg');
    const args=[raw('clean',s.id+'-'+light)];
    for(const box of letters[+s.id]??[]){
      const [x,y,r,b]=box.map(v=>Math.round(v*width/560));
      args.push('-region',(r-x)+'x'+(b-y)+'+'+x+'+'+y,'-blur','0x9','+region');
    }
    magick(...args,'-strip','-quality','85',file);
    answers.push({code,spot:s.id,band:bands[s.band-1],light});
    files.push(file);
  }
  magick('montage',...files,'-background','#0c1620','-tile','4x8','-geometry','352x198+2+2','-quality','85',join(blind,letter+'.jpg'));
}
csv(join(pack,'answer-key.csv'),answers);
csv(join(blind,'response.csv'),answers.map(({code})=>({code,guess:'',confidence:''})));
const signed=n=>(n>0?'+':'')+n;
function sheet(file,subset){
  const args=['-background','#101a23','-font',font,'-pointsize','14'];
  for(const s of subset)for(const light of Object.keys(lights)){
    const row=pairs.find(r=>r.key===s.id+'-'+light);
    for(const rev of [old,'current']){
      const before=rev===old;
      const cost=before?row.oldCalls+' calls   '+row.oldTris+' tris':
        row.calls+' ('+signed(row.dCalls)+')   '+row.tris+' ('+signed(row.dTris)+')';
      const label=s.id+'   '+light+'   '+(before?old:'V4')+'     '+cost;
      const ink=before?'#b7c8d6':row.dCalls>0||row.dTris>0?'#ffb856':'#93f0ce';
      args.push('(',raw(rev,row.key),'-resize','384x216','-gravity','north','-extent','384x245','-fill',ink,
        '-gravity','southwest','-annotate','+7+6',label,')');
    }
  }
  magick('montage',...args,'-tile','4x','-geometry','+2+2','-quality','86',join(pack,file+'.jpg'));
}
for(let i=0;i<32;i+=8) sheet('pair-'+spots[i].id+'-'+spots[i+7].id,spots.slice(i,i+8));
sheet('cliffs',spots.filter(s=>s.feature==='cliff'));

// Equal-area point grid on the frozen scene, so a HUD element cannot
// improve the estimate by obscuring ground. Nominal half-frame = 30 dots.
const dots=Array.from({length:60},(_,i)=>{
  const x=20+i%10*40,y=18.75+37.5*Math.floor(i/10);
  return 'circle '+x+','+y+' '+(x+1.6)+','+y;
}).join(' ');
const grid=spots.flatMap(s=>['(',raw('clean',s.id+'-noon'),'-resize','400x225',
  '-fill','#ffdd45','-stroke','#1c1722','-strokewidth','1','-draw',dots,')']);
magick('montage',...grid,'-background','#111a24','-tile','4x8','-geometry','+2+2',
  '-quality','86',join(pack,'ground.jpg'));
writeFileSync(join(blind,'index.html'),readFileSync(new URL('./cliffs-blind.html',import.meta.url)));
for(const name of ['blind','review']){
  const temp=join(dir,name+'-'+process.pid+'.zip');
  execFileSync('zip',['-0','-q','-r',temp,name],{cwd:dir});
  renameSync(temp,join(dir,name+'.zip'));
}
