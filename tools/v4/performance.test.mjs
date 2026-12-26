import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { assertFresh, report, stats } from './performance-report.mjs';

test('nearest rank keeps zeros and omits missing intervals', () => {
  assert.equal(stats([null,undefined]),null);
  assert.deepEqual(stats([null, 40, 10, 0, 10]), { n:4, mean:15, p50:10, p95:40, p99:40, max:40 });
});

test('attribute the uncapped gap to the preceding callback and isolate the positive control', t => {
  const dir=mkdtempSync('/tmp/v4-performance-test-');
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const frame=(phase,start,gap,draw,tri)=>({
    phase,start,gap,raf:gap,draw,tri,elapsed:7,ms:{world:5,physics:2},
    camera:[0,0,0],xyz:[1,0,0],groups:{chunks:[draw,tri]},mirror:[0,0],passes:{},
    scale:1,ratio:1.5,size:[603,1311],tier:'medium',visible:'visible',heap:500000,
  });
  const records=[
    {init:{gpu:'test',readyMs:22},width:402,height:874,rate:1,domain:'threadTicks'},
    {name:'first',lap:1,delta:{},rows:[frame('first',30,null,10,25),frame('play',60,30,10,25)]},
    {name:'square',lap:1,delta:{ThreadTime:30},rows:[
      frame('warm',90,30,301,920000), frame('play',400,310,280,900000), frame('play',530,130,281,900001)]},
    {name:'return',lap:1,delta:{ThreadTime:10},rows:[frame('play',545,15,90,120000)]},
    {control:{pass:true,rows:[frame('control',1800,1255,0,0)]}},
  ];
  writeFileSync(join(dir,'run.json'),JSON.stringify({browser:{product:'test'}}));
  writeFileSync(join(dir,'frames.jsonl'),records.map(r=>JSON.stringify({cell:'p1',...r})).join('\n'));
  report(dir);
  const {p1}=JSON.parse(readFileSync(join(dir,'summary.json')));
  assert.equal(p1.all.gap.max,310);
  assert.equal(p1.play.gap.max,130);
  assert.equal(p1.play.hotGap[0].at,400);
  assert.equal(p1.play.n,3);
  assert.equal(p1.play.overTri,1);
  assert.equal(p1.play.overDraw,1);
  assert.equal(p1.checkpoints[1].threadWindowMean,10);
  assert.equal(p1.control,true);
});


test('a resumed return is rejected even if the origin looked empty', () => {
  const spawn={storage:{localAfter:0,sessionAfter:0},placement:'new',level:1,
    playTime:0,hour:7.50027,xyz:[-30,.1,6]};
  assert.doesNotThrow(()=>assertFresh(spawn));
  for (const change of [{placement:'saved'}, {level:2}, {playTime:30}, {hour:11},
    {xyz:[-30,.1301,6]}, {storage:{localAfter:1,sessionAfter:0}}]) {
    assert.throws(()=>assertFresh({...spawn,...change}), /fresh Brasswick/);
  }
});
