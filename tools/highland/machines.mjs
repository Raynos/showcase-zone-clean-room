// Capture the shipping rigs in the yard in daylight, including their real skinned materials.
// Run with a dev server URL and an output directory. Gameplay captures live in docs/media.
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { browserUrl, connect } from '../media/cdp.mjs';

const url = process.argv[2] || 'http://localhost:5197';
const output = resolve(process.argv[3] || 'docs/highland/machines');
const width = 1080, height = 720;
const views = {
  mite:   { aim: .49, distance: 2.0, yaw: .64, pitch: .26 },
  pallet: { aim: .76, distance: 3.65, yaw: .66, pitch: .20 },
  drone:  { aim: 1.95, distance: 3.10, yaw: .44, pitch: .17 },
  welder: { aim: 1.18, distance: 3.82, yaw: -.48, pitch: .11 },
  riveter:{ aim: 1.12, distance: 3.87, yaw: .71, pitch: .21 },
  sentry: { aim: 1.74, distance: 5.90, yaw: -.48, pitch: .09 },
  foreman:{ aim: 1.99, distance: 6.50, yaw: -.49, pitch: .10 },
  warden: { aim: 1.67, distance: 6.40, yaw: -.43, pitch: .09 },
  titan:  { aim: 7.35, distance: 27.2, yaw: .37, pitch: .08 },
};
const session = process.env.MEDIA_SESSION || 'foundry-machine-details';
const p = await connect(browserUrl(session));
const sleep = ms => new Promise(r => setTimeout(r, ms));
mkdirSync(output, { recursive: true });
try {
  await p.viewport(width,height,1);
  await p.open(url.replace(/\/$/,'')+'/?dev&q=high');
  for (let n=0;n<160;n++) {
    if(await p.eval('!!window.game?.started && !!game.hud')) break;
    if(n===159) throw new Error('Game boot timed out: '+await p.eval("document.querySelector('#boot')?.innerText"));
    await sleep(500);
  }
  await p.eval(`(async()=>{
    const g=game;
    await g.lateAssets();
    g.env.hour=g.env.forcedHour=15.2; g.env.clockRunning=false; g.env.forcedWeather='clear';
    const x=56, z=4.25;
    g.player.teleport(x+4,g.groundY(x+4,z+11,1000)+.1,z+11,1.4);
    g.player.invuln=10000;
    g.hideHud=true;
    g.mobs.manageCamps=()=>{};
    g.mobs.clear();
    const adventurers=g.scene.getObjectByName('adventurers');
    if(adventurers) adventurers.visible=false;
    const style=document.createElement('style');
    style.textContent='body > :not(canvas){visibility:hidden!important}';
    document.head.append(style);
    window.showMachine=async(kind,v,phase=1)=>{
      const rig=g.makeRobot(kind,{variant:'normal',scale:1});
      if(window.displayRig) window.displayRig.dispose();
      window.displayRig=rig;
      const ground=g.terrain.h(x,z);
      rig.root.position.set(x,ground,z);
      // Face the camera at a different angle from its approach to the road.
      const bearing=-0.86;
      rig.root.rotation.y=bearing-v.yaw;
      g.scene.add(rig.root);
      const pose={time:kind==='foreman'?11:2,speed:0,action:'idle',t:.38,aimYaw:0,aimPitch:0,charge:0,damage:0,phase};
      for(let i=0;i<70;i++)rig.update(1/60,pose);
      const target=g.camera.position.clone().set(x,ground+v.aim,z);
      const pos=target.clone();
      pos.x+=Math.sin(bearing)*v.distance;
      pos.y+=Math.sin(v.pitch)*v.distance;
      pos.z+=Math.cos(bearing)*v.distance;
      g.cameraRig.startCine({pos:()=>pos,look:()=>target,fov:44,letterbox:false},true);
      for(let i=0;i<35;i++)await new Promise(requestAnimationFrame);
      return {kind,meshes:rig.stats.meshes,tris:rig.stats.tris};
    };
  })()`);
  const requested=process.argv.slice(4);
  for(const [kind,view] of Object.entries(views)) {
    if(requested.length && !requested.includes(kind)) continue;
    const stats=await p.eval('showMachine('+JSON.stringify(kind)+','+JSON.stringify(view)+')');
    writeFileSync(resolve(output,kind+'.jpg'),await p.shot(width,height,1,88));
    console.log(stats);
  }
  if (!requested.length || requested.includes('titan-phases')) {
    const images = [];
    for (const phase of [1, 2, 3]) {
      await p.eval('showMachine("titan",' + JSON.stringify(views.titan) + ',' + phase + ')');
      images.push('data:image/jpeg;base64,' + (await p.shot(width, height, 1, 90)).toString('base64'));
    }
    // The side-by-side uses the very same yard, pose, light and camera through the three phases.
    const jpeg = await p.eval('(' + (async function (images) {
      const canvas = document.createElement('canvas');
      canvas.width = 1632;
      canvas.height = 364;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#302f2a';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      for (const [i, source] of images.entries()) {
        const image = new Image();
        image.src = source;
        await image.decode();
        ctx.drawImage(image, i * 544 + 2, 2, 540, 360);
      }
      return canvas.toDataURL('image/jpeg', .92).split(',')[1];
    }) + ')(' + JSON.stringify(images) + ')');
    writeFileSync(resolve(output, 'titan-phases.jpg'), Buffer.from(jpeg, 'base64'));
  }
} finally {
  p.close();
  execFileSync('agent-browser', ['close'], { env: { ...process.env, AGENT_BROWSER_SESSION: session }, stdio: 'ignore' });
}
