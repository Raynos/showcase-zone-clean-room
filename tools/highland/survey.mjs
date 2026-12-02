// Photograph a regular 50 m grid in the native game. Run on both revisions and
// pair cells by their world coordinates. Positive X is east, negative Z north.
import {execFileSync} from 'node:child_process';
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {browserUrl,connect} from '../media/cdp.mjs';

const [base,dir]=process.argv.slice(2);
if(!base || !dir)throw Error('Usage: node tools/highland/survey.mjs <running-game-url> <output-dir>');
const session=process.env.MEDIA_SESSION||'highland-survey';
const page=await connect(browserUrl(session));
const width=960,height=540;
mkdirSync(dir,{recursive:true});
try{
  await page.viewport(width,height,1);
  const source=f=>readFileSync(new URL('../golden/'+f,import.meta.url),'utf8');
  await page.initScript(source('init.js'));
  await page.open(base+'/?dev&golden&nosw&q=high');
  await page.eval(source('lib.js'));
  await page.eval(`GOLDEN.scenes=[{n:150,name:'survey',hour:13.5,async setup(G,g){
    G.god(true);G.noCamps();G.clearMobs();G.quiet();document.querySelector('#ui').style.display='none';
    window.surveyCell=async (x,z)=>{
      const dx=-x/Math.hypot(x,z),dz=-z/Math.hypot(x,z);
      G.time(13.5);G.place(x,z,Math.atan2(dx,dz));G.settleEnv();
      const lens=g.player.pos.clone().set(x,g.terrain.h(x,z)+8,z);
      const target=lens.clone().set(x+dx*24,lens.y-5.6,z+dz*24);
      g.cameraRig.startCine({pos:()=>lens,look:()=>target,fov:59,letterbox:false},true);
      await G.frames(28);
    };
    await window.surveyCell(-225,-225);
  }}];GOLDEN.start('survey')`);
  for(let n=0;n<250 && await page.eval('GOLDEN.status')==='running';n++)await new Promise(r=>setTimeout(r,200));
  if(await page.eval('GOLDEN.status')!=='done')throw Error(await page.eval('GOLDEN.error'));
  for(let z=-225;z<250;z+=50){
    for(let x=-225;x<250;x+=50){
      await page.eval(`(async()=>{__golden.thaw();await surveyCell(${x},${z});__golden.freeze()})()`);
      writeFileSync(join(dir,`x${x}_z${z}.jpg`),await page.shot(width,height,1,83));
    }
    console.log('Completed row',z);
  }
}finally{
  page.close();execFileSync('agent-browser',['--session',session,'close'],{stdio:'ignore'});
}
