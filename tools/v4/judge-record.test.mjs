import { test } from 'node:test';
import assert from 'node:assert/strict';
import { check } from './judge-record.mjs';

const deck=[
  {id:'1',scene:'turn',a:'p',b:'q',expected:'A'},
  {id:'2',scene:'turn',a:'q',b:'p',expected:'B'},
  {id:'3',scene:'z',a:'r',b:'r',expected:'tie'},
  {id:'4',scene:'s',a:'u',b:'v',expected:null},
  {id:'5',scene:'s',a:'v',b:'u',expected:null},
];
function sample() {
  return deck.map(({id,expected})=>({id,pick:expected??'tie',reason:'synthetic',
    evidence:[{side:'both',first:40,last:42,observation:'synthetic'}]}));
}
test('even correct choices cannot certify a judge',()=>{
  assert.match(check(deck,sample()).status,/pending/);
});
test('incorrect pick, missed tie, order bias, missing event all fail',()=>{
  for(const change of [
    a=>a[0].pick='B', a=>a[2].pick='A', a=>a[3].pick='A',
    a=>a[1].evidence[0].side='B', a=>a[0].evidence[0].first=70,
  ]) {
    const a=sample();
    change(a);
    if(a[0].evidence[0].first===70) a[0].evidence[0].last=72;
    assert.equal(check(deck,a).status,'failed');
  }
});
test('incomplete, repeated, invalid and unsubstantiated responses rejected',()=>{
  for(const change of [a=>a.pop(),a=>a[0].id='2',a=>a[0].evidence=[],a=>a[1].evidence[0].last=90]){
    const a=sample(); change(a);
    assert.throws(()=>check(deck,a));
  }
});
