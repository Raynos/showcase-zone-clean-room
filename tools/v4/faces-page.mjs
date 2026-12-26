// Runs in the disposable game page. Only the actor and the game's lights are in frame.
import * as T from 'three';
import { fitLook } from '/src/entities/humanoid/fit.ts';
import { FLASHL } from '/src/gfx/material.ts';

const cast = { quest1:'Odell',quest2:'Ines',quest3:'Brask',tinker:'Pim',weapons:'Voss',
  stable:'Wren',quest_b1:'Tally',quest_b2:'Marlo',quest_b3:'Ilse' };
const canvas = (width,height) => Object.assign(document.createElement('canvas'),{width,height});
const wait = () => new Promise(resolve=>setTimeout(resolve,100));

export async function capture(run,[sil,talk]) {
  while (!window.game?.started || !game.npcs?.find('quest_b3')) await wait();
  window.__media.freeze();
  const g = window.game, {renderer, camera, npcs} = g, {gl} = renderer;
  const scene = new T.Scene(), ink = new T.MeshBasicMaterial({color:0x171d22});
  const body = new T.OrthographicCamera(-.8,.8,1.2,-1.2,.01,20);
  body.position.set(1.55,1,4); body.lookAt(0,1,0);
  g.env.hour = g.env.forcedHour = 11;
  g.env.forcedWeather = 'clear';
  g.env.update(.016,camera,g.player.pos,renderer);
  scene.add(g.env.sun,g.env.hemi);
  scene.environment = g.scene.environment;
  renderer.post.fade = 0;
  renderer.post.eyeHold = 1;
  renderer.post.godrays = 0;
  const frames = [], key = [], seen = new Set();
  // Use the real dialogue lens on an unobstructed mark. Only the lateral margins
  // and headroom of the 1280x720 frame are cropped, at one output pixel per game pixel.
  let shot;
  npcs.game = {...g,player:{pos:new T.Vector3(0,0,3)},physics:{raycast:()=>null},
    cameraRig:{startCine:s=>{shot=s}}};
  const roster = Object.entries(cast);
  for (const [i,[id,name]] of roster.entries()) {
    const source = npcs.find(id), look = source.look, fit = fitLook(look);
    if (fit.lead !== name.toLowerCase()) throw Error('Check B2 cast mapping for '+id);
    const pair = [];
    for (const portrait of [false,true]) {
      // Changing a hat changes the look hash. Keep the resolved facial proportions.
      window.__media.seed(310+i);
      const rig = g.human.makeHumanoid(portrait ? look : {...look,hat:'none',face:fit.face});
      const n = {...source,rig,x:0,y:0,z:0,yaw:0,mode:'dialog',waveT:0,
        pose:{...source.pose,time:source.seed*40,action:null,actionT:0,lookYaw:0,lookPitch:0}};
      scene.add(rig.root);
      rig.update(.1,n.pose);
      npcs.talking=n; npcs.talkK=1; npcs.mouth=.76;
      npcs.frameSpeaker(n);
      camera.position.copy(shot.pos());
      for (let f=1;f<=32;f++) {
        npcs.pose(n,1/30,0,3,3);
        rig.update(1/30,n.pose);
        camera.lookAt(shot.look(f/30));
      }
      camera.fov=shot.fov; camera.updateProjectionMatrix();
      if (rig.lids>.2 || n.pose.action!=='talk') throw Error('Missed talking pose for '+id);
      const tile = portrait ? canvas(432,474) : canvas(320,480);
      const ctx = tile.getContext('2d');
      if (portrait) {
        npcs.faceLight(1);
        const l=g.fx.lights[1];
        FLASHL[3].set(l.color.r*l.peak,l.color.g*l.peak,l.color.b*l.peak,l.peak);
        scene.background = new T.Color(0x52616a);
        scene.overrideMaterial = null;
        gl.setViewport(0,0,1280,720);
        renderer.render(scene,camera,0);
        // The boot textures can arrive well ahead of the real skin and fabric.
        if (i === 0) {
          const u = gl.properties.get(rig.materials[0]).uniforms;
          const full = tex => tex?.image?.naturalWidth && !tex.image.src.includes('/preview/');
          for (let tries=0; !full(u.uModelMap.value) ||
            (u.uCastMap && (!u.uCastReady.value || !full(u.uCastMap.value))); tries++) {
            if (tries===450) throw Error('Full cast paint failed to arrive');
            await wait();
          }
          renderer.render(scene,camera,0);
        }
        ctx.drawImage(gl.domElement,424,84,432,474,0,0,432,474);
        npcs.unlight();
      } else {
        scene.background = new T.Color(0xeeeae1);
        scene.overrideMaterial = ink;
        gl.setViewport(0,0,480,720);
        gl.render(scene,body);
        ctx.drawImage(gl.domElement,0,0,480,720,0,0,320,480);
      }
      if (gl.getContext().isContextLost()) throw Error('Lost WebGL context');
      const image = tile.toDataURL();
      if (seen.has(image)) throw Error('Duplicate tile for '+name);
      seen.add(image);
      pair.push(tile);
      scene.remove(rig.root); rig.dispose();
    }
    frames.push(pair);
    key.push({name,silhouette:'S'+(sil.indexOf(i)+1),talk:'T'+(talk.indexOf(i)+1)});
  }
  function sheet(title,order,side) {
    const w=[320,432,376][side], h=[480,474,240][side];
    const c=canvas(3*w+64,3*(h+44)+88), p=c.getContext('2d');
    p.fillStyle='#12212b';p.fillRect(0,0,c.width,c.height);
    p.fillStyle='#ffdfa6';p.font='bold 26px sans-serif';p.fillText('B2   /   '+title,16,43);
    p.font='18px monospace';p.textAlign='right';p.fillText(run,c.width-16,42);
    p.textAlign='left';p.font='bold 21px sans-serif';p.fillStyle='#faf5eb';
    order.forEach((i,j)=>{
      const x=16+j%3*(w+16),y=68+Math.floor(j/3)*(h+44), row=key[i];
      if (side===2) {
        p.drawImage(frames[i][0],x,y,160,h);
        p.drawImage(frames[i][1],x+160,y,216,237);
        p.fillText(row.name+'     '+row.silhouette+'  /  '+row.talk,x,y+h+27);
      } else {
        p.drawImage(frames[i][side],x,y);
        p.fillText(side ? row.talk : row.silhouette,x,y+h+27);
      }
    });
    return c.toDataURL();
  }
  return {key,sheets:{silhouettes:sheet('Silhouettes',sil,0),talk:sheet('Conversation',talk,1),
    'private/key':sheet('Answer key',key.map((_,i)=>i),2)}};
}
