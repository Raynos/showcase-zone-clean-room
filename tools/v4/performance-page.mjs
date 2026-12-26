// Fixed checkpoints plus live input. Coordinates are player x, z, camera yaw (radians).
export const route = [
  {name:'first'}, {name:'square',at:[-30,6,1.43],turn:Math.PI*2},
  {name:'Odell',at:[-32,2,1.48],walk:true}, {name:'east-gate',at:[7,0,-1.57],walk:true},
  {name:'mites',at:[26,10,3.14],attack:true}, {name:'clock',at:[14,0,1.57]},
  {name:'fields',at:[60,10,-1.57]}, {name:'drop',at:[42,7,0],attack:true},
  {name:'docks',at:[66,130,3.14]}, {name:'heights',at:[180,150,3.14]},
  {name:'slag',at:[180,20,3.14]}, {name:'rivet',at:[180,-130,3.14]},
  {name:'arc',at:[70,-130,3.14]}, {name:'gauntlet',at:[88,-185,0]},
  {name:'west-gate',at:[-96,10,1.57]}, {name:'range',at:[-70,-58,3.14]},
  {name:'physics',at:[-146,-68,3.14]}, {name:'climb',at:[-218,-34,3.14]},
  {name:'rock',at:[-159.27,-176.23,.21,11.51],walk:true}, {name:'grapple',at:[-60,-156,3.14]},
  {name:'movers',at:[-70,58,3.14]}, {name:'paddock',at:[-84,44,3.14],walk:true},
  {name:'hover',at:[-66,148,3.14]}, {name:'lake',at:[-150,110,2.46]},
  {name:'twilight',at:[-30,6,1.43],hour:18.3},
  {name:'wet-night',at:[-30,6,1.43],hour:23,weather:'rain'},
  {name:'storm',at:[-30,6,1.43],hour:11,weather:'storm'},
  {name:'yard',at:[40,-132,2.24]},
  ...['vault','workings','locks','arena'].map(name=>({name,enter:true})),
  ...[1,2,3].map(phase=>({name:'titan-'+phase,phase,attack:true})),
  {name:'return',at:[-30,6,1.43]},
];

// Sent as source via CDP. Keep all browser dependencies inside this function.
export function install({frames,warm,width,height,bare}) {
  if(window!==window.top || location.origin!=='http://127.0.0.1:6576') return;
  // A preceding pagehide can save after CDP clears the origin. Clear the
  // renderer-side stores synchronously before the game's State constructor.
  const storage={localBefore:localStorage.length,sessionBefore:sessionStorage.length};
  localStorage.clear();
  sessionStorage.clear();
  storage.localAfter=localStorage.length;
  storage.sessionAfter=sessionStorage.length;
  const audit=window.audit={};
  const now=()=>performance.now();
  const visibility=[];
  document.addEventListener('visibilitychange',()=>visibility.push([now(),document.visibilityState]));
  requestAnimationFrame(function attach() {
    const g=window.game;
    if(!g?.started) return requestAnimationFrame(attach);
    const r=g.renderer, gl=r.gl, ctx=gl.getContext(), env=g.env, a=g.arena;
    r.autoRes=false;
    const debug=ctx.getExtension('WEBGL_debug_renderer_info');
    const event=g.systems.find(s=>s.guardsLeft && s.landed);
    const mounts=g.systems.find(s=>s.mountHorse);
    const labels=g.systems.map((s,i)=>Object.keys(g).find(k=>g[k]===s)
      || (s===event?'events':s===mounts?'mounts':s.guideTarget?'guide'+i:s.poiFor?'sightings':s.route?'guide':'system'+i));
    const spawn={storage,placement:g.placed?.how,playTime:g.state.d.playTime,
      level:g.state.d.level,hour:g.env.hour,xyz:g.player.pos.toArray(),yaw:g.cameraRig.yaw,pitch:g.cameraRig.pitch};
    const startup={spawn,gpu:debug && ctx.getParameter(debug.UNMASKED_RENDERER_WEBGL),
      readyMs:performance.getEntriesByName('cratefall-ready')[0]?.startTime,
      systems:g.systems.map((s,i)=>[labels[i],Object.getPrototypeOf(s)===Object.prototype?s.update.toString().slice(0,110):Object.getOwnPropertyNames(Object.getPrototypeOf(s)).slice(1,10)])};
    let rows=[], phase='first', last, previous, costs, current, done, until, input;
    let passes;
    // Charge children once. The parent timer excludes synchronous nested timers.
    function time(obj,key,label,pass) {
      if(bare || typeof obj?.[key]!=='function') return;
      const orig=obj[key];
      obj[key]=function(...args) {
        if(!costs) return orig.apply(this,args);
        const name=typeof label==='string'?label:label(...args);
        const parent=current;
        const start=now(),info=gl.info.render,calls=info.calls,tri=info.triangles;
        current=name;
        try { return orig.apply(this,args); }
        finally {
          const dt=now()-start;
          costs[name]=(costs[name]||0)+dt;
          costs[parent]=(costs[parent]||0)-dt;
          if(pass) {
            const bucket=passes[name]??=[0,0];
            bucket[0]+=info.calls-calls; bucket[1]+=info.triangles-tri;
          }
          current=parent;
        }
      };
    }
    for(const key of ['input','movers','player','combat','mobs','triggers','loot','interact','quests','state',
      'engage','cameraRig','env','fx','hud','rain','audio','chunks']) time(g[key],'update',key);
    g.systems.forEach((s,i)=>time(s,'update',labels[i]));
    for(const key of ['watchStuck','updateZone','updateHudButtons','plates','updateAmbience']) time(g,key,key);
    time(g.physics,'step','physics'); time(g.grass,'begin','grass'); time(g.contact,'gather','contact');
    time(g.combat.shooter.vm,'update','viewmodel');
    for(const key of ['hide','show']) time(g.farCull,key,'farCull');
    time(g.mirror,'render','mirror');
    time(r,'render','renderer');
    time(r.frame,'after','water');
    time(r.meter,'update','exposure');
    time(gl,'render',scene=>current==='mirror'?'reflection':current==='water'?'waterDraw':
      scene===g.scene?'world':'post',true);
    time(gl.shadowMap,'render','shadow',true);
    time(gl,'setRenderTarget','bindTarget');
    time(g.scene,'updateMatrixWorld','matrices');
    for (const key of ['getShaderInfoLog','getProgramInfoLog','getProgramParameter','getShaderParameter',
      'getActiveUniform','getUniformLocation','compileShader','linkProgram','bufferData','bufferSubData',
      'texImage2D','texSubImage2D','texStorage2D','compressedTexSubImage2D','blitFramebuffer','checkFramebufferStatus',
      'drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced','getBufferSubData','readPixels'])
      time(ctx,key,'gl.'+key);
    const roots=new Map([[g.player.root,'player'],[g.chunks.group,'chunks'],[g.grass.group,'grass'],
      [g.npcs?.group,'npcs'],[g.terrain.group,'terrain'],[r.fsScene,'post']]);
    let groups;
    if(!bare) {
      const submit=gl.renderBufferDirect;
      gl.renderBufferDirect=function(...args) {
        if(!groups) return submit.apply(this,args);
        const info=gl.info.render, calls=info.calls, tris=info.triangles;
        let o=args[4];
        while(o?.parent && !roots.has(o) && o.parent!==g.scene) o=o.parent;
        const name=roots.get(o) || (o===a?.titan?.rig.root?'titan':
          g.mobs.list.some(m=>m.rig.root===o)?'mobs':'other');
        const group=groups[name]??=[0,0];
        const result=submit.apply(this,args);
        group[0]+=info.calls-calls; group[1]+=info.triangles-tris;
        return result;
      };
    }
    const original=g.frame;
    g.frame=function(t) {
      input?.();
      current='other'; passes={}; groups={}; costs={};
      const start=now();
      original.call(g,t);
      const elapsed=now()-start;
      costs.other=(costs.other||0)+elapsed;
      const p=g.player.pos,c=g.camera.position;
      const row={phase,t,start,gap:last==null?null:start-last,raf:previous==null?null:t-previous,
        elapsed,ms:bare?{}:costs,passes,groups,programs:gl.info.programs?.length,sim:g.simTime,draw:gl.info.render.calls+g.mirror.calls,
        tri:gl.info.render.triangles+g.mirror.tris,mirror:[g.mirror.calls,g.mirror.tris],
        size:[ctx.drawingBufferWidth,ctx.drawingBufferHeight],scale:r.resScale,ratio:r.pixelRatio,
        tier:r.quality.name,visible:document.visibilityState,paused:g.paused,lost:!!g.glLost,
        heap:performance.memory?.usedJSHeapSize,xyz:[p.x,p.y,p.z],camera:[c.x,c.y,c.z],zone:g.zoneName,
        interior:g.interior,weather:env.weather,hour:env.hour,rain:env.w.rain,
        mobs:g.mobs.list.length,aggro:g.mobs.list.filter(m=>m.alive&&m.aggro).length,
        mount:g.hooks.mountState?.(),hud:!g.hideHud&&!g.cameraRig.cine,guards:event?.ev?.guards.length,titan:a?.titan?.phase,stage:a?.stage,action:a?.titan?.state};
      costs=null;groups=null;last=start;previous=t;
      rows.push(row);
      if (done && until(row)) {const resolve=done; done=null; resolve();}
    };
    const wait=test=>new Promise(resolve=>{done=resolve;until=test;});
    const count=n=>wait(()=>--n===0);
    async function travel(key,method) {
      phase='travel';
      g[key][method]();
      await wait(()=>!g.travelling);
      if(g.interior!==(method==='enter'?key:null)) throw Error('Failed travel '+key+' '+method);
    }
    const weather={
      clear:[.5,1,1,0,1,0,0],rain:[.86,2.2,.4,.6,1.9,.8,.28],storm:[.98,2.9,.22,1,3,1,.42],
    };
    function place([x,z,yaw,y],hour=11,kind='clear') {
      env.forcedHour=env.hour=hour; env.forcedWeather=kind;
      ['cover','fogMul','sunMul','rain','wind','wet','dim'].forEach((k,i)=>env.w[k]=weather[kind][i]);
      env.puddles=env.wetness=env.w.wet;
      g.combat.target=null;
      g.player.setMode(null);
      g.player.teleport(x,(y??g.terrain.h(x,z))+.15,z,yaw+Math.PI);
      g.cameraRig.snap(yaw,.16);
    }
    audit.init=()=>startup;
    audit.run=async step=>{
      const {name,enter,at,attack}=step;
      if(name!=='first') {
        // Keep the gap after the previous sample, but don't count CDP traffic as settled play.
        phase='setup';
        if(g.interior && !step.phase) await travel(g.interior,'leave');
        if(at) place(at,step.hour,step.weather);
        if(name==='paddock') mounts.mountHorse();
        if(name==='drop') {
          const x=42,z=0,id=g.cratefall.placeLanded(x,z,100);
          const drop={id,x,z,y:g.terrain.h(x,z),band:1,eta:0};
          event.begin(drop);event.landed(drop);
        }
        if(enter) await travel(name,'enter');
        if(step.phase) {
          const m=a.titan;
          if(step.phase===1) {
            a.beginFight();
            g.player.teleport(80,-179.9,-122,Math.PI);
            g.cameraRig.snap(0,.1);
          } else {
            phase='transition';
            m.hp=m.maxHp*(step.phase===2?.55:.25);
            m.checkPhase();
            await wait(()=>a.transT<=0);
          }
          g.combat.target=m;
        }
        phase='warm';
        await count(warm);
      } else {
        g.state.god=true;
        await count(frames);
        await g.lateAssets();
      }
      phase='play';
      const begin=g.simTime;
      input=()=>{
        if(step.turn) g.input.lookX+=step.turn/frames;
        if(step.walk) Object.assign(g.input.stick,{active:true,x:0,y:g.simTime-begin<1.5?-1:0});
      };
      if(attack) g.input.press('attack');
      await count(frames);
      input=null;
      if(attack) g.input.release('attack');
      if(step.walk) g.input.cancelTouches();
      phase='between';
      const sample=rows; rows=[];
      if(name==='drop') event.expire();
      if(name==='paddock') mounts.dismount();
      const invalid=sample.some(f=>f.tier!=='medium'||f.ratio!==1.5||f.scale!==1||
        f.size[0]!==width*1.5||f.size[1]!==height*1.5||f.visible!=='visible'||f.lost)
        || visibility.length || innerWidth!==width || innerHeight!==height || devicePixelRatio!==1.5
        ?'viewport/visibility/context drift'
        :sample.some(f=>f.phase==='play'&&(f.paused||!f.draw||!f.tri ||
          (step.phase && (f.titan!==step.phase||f.stage!=='fight'))))?'inactive gameplay'
        :name==='paddock'&&!sample.some(f=>f.phase==='play'&&f.mount==='horse')?'missing horse'
        :name==='drop'&&!sample.some(f=>f.phase==='play'&&f.guards>0)?'missing guards':null;
      return {rows:sample,invalid,visibility,viewport:[innerWidth,innerHeight,devicePixelRatio]};
    };
    audit.control=async()=>{
      rows=[];phase='control';
      await count(3);
      const end=now()+1200;
      while(now()<end) { /* recorder positive control */ }
      r.resScale=.8; r.resize(true); await count(3);
      r.resScale=1; r.resize(true); await count(3);
      return {rows,pass:rows.some(f=>f.gap>=1200)&&rows.some(f=>f.scale===.8&&f.size[0]<width*1.5)
        &&rows.at(-1).scale===1};
    };
    audit.ready=true;
  });
}
