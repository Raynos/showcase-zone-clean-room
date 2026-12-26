// From repo root: node tools/v4/cliffs.mjs /tmp/v4cliffs
import {cpSync, readFileSync, mkdirSync, writeFileSync, symlinkSync, existsSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {resolve,join} from 'node:path';
import {getPriority,setPriority} from 'node:os';
import {createServer} from 'vite';
import {browserUrlAsync, closeSession, connect} from '../media/cdp.mjs';
import {spots,lights} from './cliffs-spots.mjs';
import {stage} from './cliffs-page.mjs';

process.umask(0o077);
if(getPriority(0)<10) setPriority(0,10);
const dir=resolve(process.argv[2] || '/tmp/v4cliffs');
const replay=process.argv[3]==='--replay';
const out=replay?join(dir,'repeat'):dir;
if(!dir.startsWith('/tmp/') && !dir.startsWith('/private/tmp/')) throw Error('Use a new output directory in /tmp');
if(existsSync(join(out,'audit.json'))) throw Error('Use a fresh directory to avoid mixing captures');
const previous=replay?JSON.parse(readFileSync(join(dir,'audit.json'))):null;
const names=['index.html','package.json','public','src','tools/audio'];
const base='eef6244', session='v4vault', port=6572, width=960, height=540;
const read=name=>readFileSync('tools/'+name+'.js','utf8');
const wrap=code=>'(()=>{'+code+'\n})();\n';
const inject=wrap(read('media/runner'))+read('media/adapter')+'\n'+wrap(read('golden/lib'));
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
const rows=[];
const save=()=>writeFileSync(join(out,'audit.json'),JSON.stringify({width,height,quality:'medium',revision,lights,spots,rows},null,1));
const revision=git('rev-parse',base);
mkdirSync(out,{recursive:true});
for(const rev of ['current',base]){
  const root=join(dir,'source',rev);
  if(!existsSync(join(root,'node_modules'))){
    if(replay) throw Error('Replay needs the original snapshot');
    mkdirSync(root,{recursive:true});
    if(rev==='current'){
      for(const name of names)cpSync(name,join(root,name),{recursive:true});
      writeFileSync(join(out,'changes.txt'),git('status','--short','--',...names));
    }else{
      const file=join(out,'source','base.tar');
      git('archive',base,'-o',file,'--',...names);
      execFileSync('tar',['-xf',file,'-C',root]);
    }
    symlinkSync(resolve('node_modules'),join(root,'node_modules'),'dir');
  }
}
let page,server;
try{
  page=await connect(await browserUrlAsync(session));
  await page.viewport(width,height,1);
  await page.initScript('window.__MEDIA_OPTS={touch:false,fresh:true,virtualNow:true};'+read('media/init'));
  for(const rev of ['current',base]){
    const root=join(dir,'source',rev);
    server=await createServer({root,configFile:false,cacheDir:join(out,'cache',rev),
      server:{host:'127.0.0.1',port,strictPort:true,hmr:false,watch:null}});
    await server.listen();
    console.log('loading',rev);
    await page.send('Network.setCacheDisabled',{cacheDisabled:true});
    await page.open('http://127.0.0.1:'+port+'/?media&dev&nosw&q=medium&rev='+rev);
    await page.eval(inject);
    await page.eval('('+stage+')()',150000);
    for(const s of spots)for(const [light,h] of Object.entries(lights)){
      const key=s.id+'-'+light;
      const ref=(previous?.rows??rows).find(r=>r.key===s.id+'-noon')?.lens;
      const row=await page.eval('sample('+[s,h,ref??null].map(v=>JSON.stringify(v)).join(',')+')',30000);
      if(ref && ['pos','rot','projection'].some(k=>ref[k].some((v,i)=>Math.abs(v-row.lens[k][i])>1e-8)))throw Error('Camera mismatch '+key);
      const snap=async folder=>{
        mkdirSync(join(out,folder),{recursive:true});
        writeFileSync(join(out,folder,key+'.jpg'),await page.shot(width,height,1,89));
      };
      if(!replay){
        await snap(rev);
        if(rev==='current'){await page.eval('blind(true)');await snap('clean');}
      }
      rows.push({rev,key,...row});
      save();
      console.log(rev,key,row.calls,row.triangles,row.player.map(v=>+v.toFixed(2)),row.grounded);
    }
    await page.open('about:blank');
    await server.close();server=null;
  }
}finally{
  page?.close();
  await closeSession(session);
  await server?.close();
}
