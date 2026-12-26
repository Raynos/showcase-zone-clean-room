import { test } from 'node:test';
import assert from 'node:assert/strict';
import { matchedHud } from './judge-hud.mjs';

function rows(){
  return Array.from({length:90},()=>({shown:true,hud:{plates:[['npc','Name']],prompt:'',
    tracker:'',opacity:1,onScreen:true,text:'41 m',style:'gmark on'}}));
}
test('composition can move a marker without changing its information',()=>{
  const left=rows();
  left[8].transform='translate(10px, 80px)';
  assert.equal(matchedHud(left,rows()).length,90);
});
test('retired control fails when a name vanishes independently of the pin',()=>{
  const left=rows();
  for(const row of left.slice(5,18)) row.hud.plates=[];
  assert.throws(()=>matchedHud(left,rows()),/Unmatched guidance at 5/);
});
test('one-frame HUD changes and missing captures stop publication',()=>{
  for(const change of [{text:'40 m'},{opacity:.9},{prompt:'Talk'},{onScreen:false},{tracker:'Quest'}]){
    const right=rows();
    Object.assign(right[89].hud,change);
    assert.throws(()=>matchedHud(rows(),right));
  }
  assert.throws(()=>matchedHud(rows(),rows().slice(1)));
});
