// Photograph the actual conversation for every Brasswick resident using the shipped interaction.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { browserUrl, connect } from '../media/cdp.mjs';

const [base, output] = process.argv.slice(2);
if (!base || !output) throw new Error('Usage: node tools/highland/cast.mjs <build-url> <output-dir>');
const only = process.argv.slice(4).filter(id=>!id.startsWith('--'));
const session = process.env.MEDIA_SESSION || 'highland-cast';
process.env.AGENT_BROWSER_IDLE_TIMEOUT_MS ??= '0';
const p = await connect(browserUrl(session));
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
const library = readFileSync(new URL('../golden/lib.js',import.meta.url),'utf8');
const init = readFileSync(new URL('../golden/init.js',import.meta.url),'utf8');
mkdirSync(output,{recursive:true});
try {
  await p.viewport(530,780,1);
  await p.initScript(init);
  async function load() {
    await p.open(base.replace(/\/$/,'')+'/?dev&golden&q=high&nosw');
    await p.eval(library);
    for(let i=0;i<240;i++) {
      if(await p.eval('!!window.game?.started && !!game.npcs?.list?.length')) return;
      await pause(250);
    }
    throw new Error('Cast did not load');
  }
  await load();
  const cast=await p.eval('game.npcs.list.map(({id,name})=>({id,name}))');
  writeFileSync(join(output,'cast.json'),JSON.stringify(cast,null,2)+'\n');
  for(const [i,actor] of cast.filter(a=>only.length===0 || only.includes(a.id)).entries()) {
    if(process.argv.includes('--resume') && existsSync(join(output,actor.id+'.jpg'))) continue;
    if(i) await load();
    await p.eval(`GOLDEN.scenes=[{n:71,name:'cast',hour:10.1,async setup(G,g){
      const n=g.npcs.list.find(x=>x.id===${JSON.stringify(actor.id)});
      const a=n.yaw; G.place(n.x+1.93*Math.sin(a),n.z+1.93*Math.cos(a),a+Math.PI);
      G.face(n.x,n.z); await G.secs(.6); G.use('npc_'+n.id); await G.secs(4);
      if(g.npcs.talking?.id!==n.id) throw new Error('Interaction failed for '+n.id);
      G.quiet();
    }}]; GOLDEN.start('cast')`);
    let status;
    for(let tries=0;tries<300;tries++) {
      status=await p.eval('GOLDEN.status');
      if(status==='done'||status==='error')break;
      await pause(200);
    }
    if(status!=='done') throw new Error(actor.id+' '+await p.eval('GOLDEN.error'));
    writeFileSync(join(output,actor.id+'.jpg'),await p.shot(530,780,1,90));
    console.log(actor.id,actor.name);
  }
} finally {
  p.close();
  spawnSync('agent-browser',['close'],{env:{...process.env,AGENT_BROWSER_SESSION:session},stdio:'ignore'});
}
process.exit();
