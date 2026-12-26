// Regenerate from the raw rows, including after an interrupted run.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export function assertFresh(spawn) {
  const {storage,placement,playTime,level,hour,xyz}=spawn;
  if(storage.localAfter!==0 || storage.sessionAfter!==0 || placement!=='new' || playTime!==0 ||
    level!==1 || !(Math.abs(hour-7.5)<.01) || !(Math.hypot(xyz[0]+30,xyz[1]-.1,xyz[2]-6)<.005))
    throw Error('Expected a fresh Brasswick arrival, got '+JSON.stringify(spawn));
}

const round=n=>Math.round(n*100)/100;
const sum=a=>a.reduce((x,y)=>x+y,0);
export function stats(values) {
  const a=values.filter(Number.isFinite).sort((a,b)=>a-b);
  if(!a.length) return null;
  const pct=p=>round(a[Math.ceil(p*a.length)-1]);
  return {n:a.length,mean:round(sum(a)/a.length),p50:pct(.5),p95:pct(.95),p99:pct(.99),max:pct(1)};
}
function costs(rows) {
  const keys=new Set(rows.flatMap(f=>Object.keys(f.ms)));
  return Object.fromEntries([...keys].map(k=>[k,stats(rows.map(f=>f.ms[k]||0))])
    .sort((a,b)=>b[1].mean-a[1].mean));
}
const hot=(f,key)=>({name:f.name,lap:f.lap,phase:f.phase,at:round(f.start),ms:round(f[key]),
  work:round(f.elapsed),draw:f.draw,tri:f.tri,xyz:f.xyz.map(round),camera:f.camera.map(round),programs:f.programs,
  top:Object.entries(f.ms).sort((a,b)=>b[1]-a[1]).slice(0,5).map(([k,v])=>[k,round(v)])});
function summarize(rows) {
  if(!rows.length) return null;
  const get=k=>stats(rows.map(f=>f[k]));
  const top=k=>rows.filter(f=>Number.isFinite(f[k])).sort((a,b)=>b[k]-a[k]).slice(0,5).map(f=>hot(f,k));
  const groups={};
  for(const k of new Set(rows.flatMap(f=>Object.keys(f.groups||{})))) {
    groups[k]=[0,1].map(i=>stats(rows.map(f=>f.groups[k]?.[i]||0)));
  }
  return {n:rows.length,elapsedMs:round(sum(rows.map(f=>f.nextGap||0))),gap:get('nextGap'),raf:get('nextRaf'),
    overDraw:rows.filter(f=>f.draw>280).length,overTri:rows.filter(f=>f.tri>900000).length,
    over100:rows.filter(f=>f.nextGap>100).length,work:get('elapsed'),draw:get('draw'),tri:get('tri'),
    heapBytes:get('heap'),scale:get('scale'),ratio:get('ratio'),sizes:[...new Set(rows.map(f=>f.size.join('x')))],
    tiers:[...new Set(rows.map(f=>f.tier))],hidden:rows.filter(f=>f.visible!=='visible').length,
    paused:rows.filter(f=>f.paused).length,shadows:stats(rows.map(f=>f.passes.shadow?.[1])),
    mirror:stats(rows.map(f=>f.mirror[1])),unassigned:stats(rows.map(f=>f.tri-sum(Object.values(f.groups||{}).map(v=>v[1])))),
    groups,subsystems:costs(rows),hotWork:top('elapsed'),hotGap:top('nextGap'),hotDraw:top('draw'),hotTri:top('tri')};
}
const topNames=(s,n=4)=>Object.entries(s.subsystems).slice(0,n).map(([k,v])=>k+' '+v.mean).join(', ');
const triplet=s=>s?[s.p50,s.p95,s.p99].join('/'):'–';

export function report(out) {
  const read=file=>readFileSync(join(out,file),'utf8');
  if(!existsSync(join(out,'frames.jsonl'))) return;
  const meta=JSON.parse(read('run.json'));
  const records=read('frames.jsonl').trim().split('\n').map(JSON.parse);
  const result={};
  const lines=['# Cratefall controlled route', '',
    meta.complete?(meta.openingOnly?'Opening check only.':'Route complete.'):'Partial run. '+(meta.error||''),
    '', meta.browser.product+' · '+meta.revision+' · '+meta.started,
    '', 'Build manifest SHA-256 `'+meta.hash+'`',
    '', 'Local Chrome only. Times in ms. Frame work includes synchronous waits. JS heap excludes page and GPU footprint. CPU per frame uses the whole checkpoint window, including warm-up, travel and protocol overhead. See performance.md for definitions.', ''];
  for(const init of records.filter(r=>r.init)) {
    const {cell,domain}=init;
    const entries=records.filter(r=>r.cell===cell&&r.rows);
    const control=records.find(r=>r.cell===cell&&r.control)?.control;
    const rows=entries.flatMap(r=>r.rows.map(f=>Object.assign(f,{name:r.name,lap:r.lap})));
    // A stall belongs to the callback BEFORE its long interval. Keep incoming gaps in the raw file.
    rows.forEach((f,i)=>{f.nextGap=rows[i+1]?.gap; f.nextRaf=rows[i+1]?.raf;});
    const play=rows.filter(f=>f.phase==='play'&&f.name!=='first');
    const s=result[cell]={init,control:control?.pass,all:summarize(rows),play:summarize(play),
      cold:summarize(rows.filter(f=>f.name==='first')),checkpoints:[]};
    if(!s.all) continue;
    lines.push('## '+cell+' · '+init.width+'×'+init.height+' @1.5 · '+init.rate+'× CPU · '+domain,'',
      init.init.gpu+' · ready mark '+round(init.init.readyMs)+' ms · buffers '+s.all.sizes.join(', ')+
      ' · '+s.all.tiers.join(', ')+' · min scale '+Math.min(...rows.map(f=>f.scale))+
      ' · hidden '+s.all.hidden+' · control '+(s.control??'off'), '');
    const spawn=init.init.spawn;
    lines.push(spawn?'Before play · '+spawn.placement+' · level '+spawn.level+' · playTime '+spawn.playTime+
      ' · hour '+round(spawn.hour)+' · position ('+spawn.xyz.map(round)+') · first camera ('+rows[0].camera.map(round)+')':
      '**Missing fresh-load assertion. Do not compare openings between cells.**', '');
    for(const [label,v] of [['Opening',s.cold],['Entire route',s.all],['Play after warm-up',s.play]]) {
      if(!v) continue;
      lines.push('- '+label+' · '+v.n+' frames · '+round(v.elapsedMs/1000)+' s · gaps '+triplet(v.gap)+
        ' · worst '+v.gap?.max+' · >100 ms '+v.over100+' · peak draws '+v.draw.max+' · peak tris '+v.tri.max+' · over 280 / 900k '+v.overDraw+'/'+v.overTri+
        ' · peak heap MB '+round(v.heapBytes?.max/1e6)+' · mean work by system '+topNames(v));
    }
    if(s.play) {
      lines.push('', 'Peak play frames', '');
      for(const f of [s.play.hotDraw[0],s.play.hotTri[0]]) {
        lines.push('- '+f.name+' at '+f.at+' ms · '+f.draw+' draws · '+f.tri+' tris · player ('+f.xyz+') · camera ('+f.camera+')');
      }
    }
    lines.push('', '| Lap / checkpoint | Frames | Gap p50/95/99 | Worst | >100 | Work p50/95/99 | Draw peak | Tri peak | Shadow tri p50 | Heap MB peak | '+(domain==='threadTicks'?'Thread':'Task wall')+' ms/frame¹ | Mean work by system |',
      '|---|---:|---|---:|---:|---|---:|---:|---:|---:|---:|---|');
    for(const e of entries) {
      const v=summarize(e.rows.filter(f=>f.phase==='play'));
      if(!v) continue;
      const cost=round((e.delta.ThreadTime??e.delta.TaskDuration)/e.rows.length);
      s.checkpoints.push({lap:e.lap,name:e.name,invalid:e.invalid,load:e.load,delta:e.delta,threadWindowMean:e.name==='first'?null:cost,
        warm:summarize(e.rows.filter(f=>f.phase!=='play')),play:v});
      lines.push('| '+[e.lap+' '+e.name,v.n,triplet(v.gap),v.gap?.max,v.over100,triplet(v.work),v.draw.max,
        v.tri.max,v.shadows?.p50,round(v.heapBytes?.max/1e6),e.name==='first'?'–':cost,topNames(v,3)].join(' | ')+' |');
    }
    lines.push('', '¹ Whole window estimate. The opening begins before the first metrics request.','');
    for(const [label,v] of [['All callbacks',s.all],['Play after warm-up',s.play]]) {
      if(!v) continue;
      lines.push('### '+label+' by worst foreground gap','');
      for(const f of v.hotGap) lines.push('- '+f.name+' '+f.phase+' at '+f.at+' · '+f.ms+' gap · '+f.work+
        ' callback · '+f.top.map(([k,t])=>k+' '+t).join(', '));
      lines.push('');
    }
  }
  writeFileSync(join(out,'summary.json'),JSON.stringify(result,null,2));
  writeFileSync(join(out,'report.md'),lines.join('\n'));
}
if(import.meta.main) report(process.argv[2]);
