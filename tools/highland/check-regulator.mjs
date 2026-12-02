// Read the sequence from the light levels drawn on screen, then press the corresponding
// treads. Teleports isolate the instrument from the corridor and combat playthrough.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {browserUrl,connect} from '../media/cdp.mjs';

async function check(G,g) {
  g.hooks.enterVault();
  await G.until(()=>g.interior==='vault' && !g.travelling,600);
  const v=g.vault, result=window.regulatorResult={rounds:[],wrong:false,travel:0};
  const high = meshes => meshes.findIndex(m=>Math.max(...m.material.color.toArray())>1.8);
  // A pause longer than the short gap between notes identifies the start
  // of a full repeat, even if the observer entered during a sequence.
  async function observe(length) {
    const notes=[];
    let silent=0, primed=false,last=-1;
    for(let f=0;f<1300;f++){
      await G.frames(2);
      const lamp=high(v.lamps), plate=high(v.plateGlow);
      if(lamp!==plate) throw Error('Floor and regulator disagree during playback');
      if(lamp<0){ silent+=2; if(silent>=36) primed=true; }
      else {
        silent=0;
        if(primed && last!==lamp){
          notes.push(lamp);
          if(notes.length===length)return notes;
        }
      }
      last=lamp;
    }
    throw Error('No complete sequence observed');
  }
  async function press(index){
    const mesh=v.treads[index],pos=mesh.position,up=pos.y;
    g.player.teleport(pos.x,-69.95,pos.z,Math.PI);
    if(!await G.until(()=>v.on===index,100))throw Error('Pressure tread failed to register');
    result.travel=Math.max(result.travel,up-pos.y);
    g.player.teleport(200,-69.95,54,Math.PI);
    await G.frames(8);
  }
  const first=await observe(3);
  await press((first[0]+1)%4);
  result.wrong=v.errT>0 && v.step===0 && v.plateGlow.every(m=>m.material.color.r>1 && m.material.color.g<.1);
  await G.frames(110);
  for(const count of [3,4,5]){
    const notes=await observe(count);
    for(const i of notes)await press(i);
    result.rounds.push(v.round);
  }
  result.door=v.doors[0].want;
}

const session=process.env.MEDIA_SESSION||'vault-regulator';
const page=await connect(browserUrl(session));
try{
  const url=new URL(process.argv[2]||'http://localhost:5173');
  url.search='dev&golden&q=medium';
  const lib=file=>readFileSync(new URL('../golden/'+file,import.meta.url),'utf8');
  await page.initScript(lib('init.js'));
  await page.viewport(402,874,1);
  await page.open(url.href);
  await page.eval(lib('lib.js'));
  await page.eval('GOLDEN.scenes=[{n:108,name:"regulator",setup:'+check+'}];GOLDEN.start("regulator")');
  for(let i=0;i<180 && await page.eval('GOLDEN.status')==='running';i++)await new Promise(r=>setTimeout(r,1000));
  assert.equal(await page.eval('GOLDEN.status'),'done',await page.eval('GOLDEN.error'));
  const result=await page.eval('window.regulatorResult');
  console.log(result);
  assert(result.wrong && result.door);
  assert.deepEqual(result.rounds,[1,2,3]);
  assert(Math.abs(result.travel-.053)<.001);
}finally{
  page.close();
  execFileSync('agent-browser',['--session',session,'close'],{stdio:'ignore'});
}
