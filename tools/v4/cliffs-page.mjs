// Executed on the isolated page under the existing seeded media clock.
export async function stage(){
  const G = GOLDEN;
  MEDIA.shots = [{id:'audit', hour:12, weather:'clear', seed:427, async setup(){
    const g = window.game;
    g.renderer.autoRes = false;
    await g.lateAssets();
    G.god(true);
  }}];
  MEDIA.start('audit','d',{fast:true});
  await MEDIA.done;
  if(MEDIA.status !== 'done') throw Error(MEDIA.error);
  const game = window.game;
  const {camera:c, cameraRig:rig, renderer:{gl}, player:p} = game;
  const lens = ()=>({pos:c.position.toArray(),rot:c.quaternion.toArray(),projection:c.projectionMatrix.toArray(),fov:c.fov,near:c.near,far:c.far});
  const update = rig.update.bind(rig);
  let fixed, native;
  rig.update = (...a)=>{
    update(...a);
    native=lens();
    if(!fixed) return;
    c.position.fromArray(fixed.pos);
    c.quaternion.fromArray(fixed.rot);
    Object.assign(c,{fov:fixed.fov,near:fixed.near,far:fixed.far});
    c.projectionMatrix.fromArray(fixed.projection);
    c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    c.updateMatrixWorld(true);
  };
  const style=document.createElement('style');
  document.head.appendChild(style);
  gl.domElement.dataset.audit='scene';
  window.blind = hide=>{style.textContent=hide?'body *{visibility:hidden!important}canvas[data-audit=scene]{visibility:visible!important}':'';};
  window.sample = async (s,hour,ref)=>{
    blind(false);
    fixed=ref;
    G.time(hour);
    G.place(s.x,s.z,Math.atan2(s.tx-s.x,s.tz-s.z));
    G.camBehind(s.tx,s.tz,s.pitch,1);
    G.settleEnv();
    await MEDIA.step(hour === 12 ? 32 : 14);
    const lensNow=lens(), calls=gl.info.render.calls+game.mirror.calls, triangles=gl.info.render.triangles+game.mirror.tris;
    if(!calls || !triangles || gl.getContext().isContextLost() || !game.started || game.paused || game.hideHud || rig.cine || p.dead) throw Error('Invalid frame '+s.id);
    return {player:p.pos.toArray(),lens:lensNow,native,calls,triangles,grounded:p.grounded,zoom:rig.zoom,
      mirror:[game.mirror.calls,game.mirror.tris],
      size:[gl.domElement.width,gl.domElement.height],hour:game.env.hour,zone:game.zoneName};
  };
}
