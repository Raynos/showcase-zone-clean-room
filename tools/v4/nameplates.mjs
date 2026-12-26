// Run after boot in a disposable /?dev&hud-fixture (the same fixture as
// hud-controls.mjs). Set viewport 960x540 for the two archived approach
// controls. Repeat at phone sizes with safe insets in t,r,b,l order.
export async function audit(safe = '0,0,0,0') {
  const g = window.game, args = new URLSearchParams(location.search);
  if (!args.has('dev') || !args.has('hud-fixture') || !g?.started || g.travelling || g.panels.titleOpen) {
    throw Error('Use a disposable /?dev&hud-fixture session after boot');
  }
  const h = g.hud, n = g.npcs.find('quest1'), d = g.state.d;
  g.state.save = () => {};
  d.quests = {}; d.track = ''; d.flags.tip_move = 1;
  g.panels.close(true);
  h.notices.clear();
  const insets = safe.split(',').map(Number);
  ['--sat','--sar','--sab','--sal'].forEach((k,i) => document.documentElement.style.setProperty(k,insets[i]+'px'));
  g.input.isTouch = innerWidth<900;
  g.resize(); h.applyLayout(true);
  const wait = async count => { while (count-->0) await new Promise(done => requestAnimationFrame(done)); };
  await wait(10);
  const cases = [], issues = [], round = v => Math.round(v*10)/10;
  async function sample(view, x,z,pitch,yaw,goal) {
    g.player.teleport(x,g.groundY(x,z,1000)+.05,z,yaw+Math.PI);
    g.cameraRig.snap(yaw,pitch); g.cameraRig.zoom = 1;
    await wait(4);
    const p = h.plates.get('nquest1'), m = p?.root.querySelector('.mark');
    const record = { view, x:round(x), z:round(z), pitch, goal, range:round(n.dist) };
    cases.push(record);
    const fail = reason => issues.push({...record,reason});
    if (!p || !m || !h.hasNPCPlate('quest1')) return fail('missing');
    const r = p.root.getBoundingClientRect(), mark = m.getBoundingClientRect();
    const K = h.keep, a = h.safe;
    const head = n.rig.sockets.head.getWorldPosition(g.player.pos.clone()).project(g.camera);
    const px = (head.x+1)*innerWidth/2, py = (1-head.y)*innerHeight/2;
    Object.assign(record, {
      head: [px,py].map(round), mark: [mark.left+mark.width/2,mark.bottom].map(round),
      box: [r.left,r.top,r.right,r.bottom].map(round), single:p.compact,
    });
    if (!p.root.innerText.includes('Yardmaster Odell') || m.innerText!=='!' || !p.root.querySelector('.plate-distance')) fail('content');
    if (goal && Math.abs(n.dist-goal)>.55) fail('staging');
    if (r.left<a.l || r.right>innerWidth-a.r || r.top<a.t || r.bottom>innerHeight-a.b) fail('safe edge');
    if (Math.abs(px-(mark.left+mark.width/2))>20 || r.bottom>py) fail('detached');
    if (document.querySelector('.gmark.on')) fail('duplicate marker');
    // Independently derive a head-and-torso envelope in camera space. A
    // distant caption can overlap a speaker without touching their badge.
    const chest = n.rig.sockets.head.getWorldPosition(g.player.pos.clone());
    chest.y-=.94; chest.project(g.camera);
    const bottom = (1-chest.y)*innerHeight/2;
    const halfWidth = Math.max(7,(bottom-py)*.31);
    for (const other of h.plates.values()) if (other!==p && other.shown) {
      const b = other.root.getBoundingClientRect();
      if (b.left<px+halfWidth && b.right>px-halfWidth && b.bottom>py-halfWidth*.5 && b.top<bottom) {
        fail('speaker covered by '+other.root.innerText);
      }
    }
    for (let i=0; i<K.length; i+=4) {
      if (r.left<K[i+2] && r.right>K[i] && r.top<K[i+3] && r.bottom>K[i+1]) fail('HUD overlap');
    }
  }
  // Two rays from his actual spot, along the main street and towards
  // the bench at 122 degrees from Brasswick's sundial.
  const a = 122*Math.PI/180;
  const aim = Math.atan2(-22+14.3*Math.cos(a)-n.x,14.3*Math.sin(a)-n.z);
  const west = Math.atan2(-42.5,-6);
  for (let i=0;i<=6;i++) await sample('arrival',-30+Math.sin(west)*i*.5,6+Math.cos(west)*i*.5,.12,west+Math.PI);
  for (const [view,yaw] of [['street',-Math.PI/2],['bench',aim]]) {
    for (const r of [3,5,10,15,20]) await sample(view,n.x+r*Math.sin(yaw),n.z+r*Math.cos(yaw),.22,yaw,r);
  }
  if (innerWidth===960 && innerHeight===540) {
    const handoff = async (x,pitch)=>{
      g.player.teleport(x,g.groundY(x,-2,1000)+.05,-2,Math.PI/2);
      g.cameraRig.snap(-Math.PI/2,pitch);
      await wait(1);
      const guide = document.querySelector('.gmark');
      const plate = h.hasNPCPlate('quest1'), arrow = +getComputedStyle(guide).opacity >= .9;
      const record = {view:'edge',x:round(x),pitch,plate,arrow};
      cases.push(record);
      if (plate===arrow) issues.push({...record,reason:arrow?'duplicate':'missing'});
      if (!arrow) return;
      for (const part of guide.children) {
        const m=part.getBoundingClientRect();
        if (!m.width || !m.height) continue;
        for (const p of h.plates.values()) if (p.shown) {
          const b=p.root.getBoundingClientRect();
          if (b.left<m.right && b.right>m.left && b.top<m.bottom && b.bottom>m.top) {
            issues.push({...record,reason:'arrow overlap',name:p.root.innerText});
          }
        }
      }
    };
    for (const pitch of [.22,.09]) {
      for (let i=0; i<=25; i++) await sample('east',-42+i/5,-2,pitch,-Math.PI/2);
      for (let i=0;i<=24;i++) await handoff(-37+i/8,pitch);
      for (let i=23;i>=0;i--) await handoff(-37+i/8,pitch);
    }
  }
  return { width:innerWidth,height:innerHeight,safe,cases,issues };
}

// At the south wall a close forklift's name can project into the frame
// above another opponent even when its own aim point is below the screen.
// Check the stage once on each side of that transition at desktop size.
export async function auditRim() {
  const g=window.game, args=new URLSearchParams(location.search);
  if (!args.has('dev') || !args.has('hud-fixture') || !g?.started || g.interior || innerWidth<900) {
    throw Error('Use an outdoor disposable /?dev&hud-fixture at desktop size');
  }
  const issues=[], h=g.hud;
  g.state.save=()=>{};
  g.panels.close(true); g.input.isTouch=false;
  g.resize(); h.applyLayout(true);
  g.player.teleport(42,g.groundY(42,229,1000)+.1,229,0);
  g.cameraRig.snap(Math.PI,.16);
  for (let i=0;i<12;i++) await new Promise(done=>requestAnimationFrame(done));
  const aim = (ndcY)=>{
    const camera=g.camera;
    const v=camera.position.clone().set(.4,ndcY,.7).unproject(camera).sub(camera.position).normalize();
    const centre=v.multiplyScalar(5.5).add(camera.position);
    const pos=centre.clone(); pos.y-=1.1;
    const dummy={id:'_rim',name:'Rare Pallet Jack',level:6,height:2,pos,cls:'rare',
      alive:true,rig:{root:{visible:true}},aggro:true,fly:0,lift:0,hpFrac:.45,
      center:out=>out.copy(centre),effects:()=>[]};
    const projected=pos.clone(); projected.y+=dummy.height+.35; projected.project(camera);
    if (Math.abs(projected.y)>1) issues.push('crown not staged');
    g.mobs.list.push(dummy);
    try {
      g.plates();
      const shown=!!h.plates.get('m_rim')?.shown;
      if ((ndcY>=-1)!==shown) issues.push('wrong label at '+ndcY);
      return { ndcY,crown:projected.y,shown };
    } finally { g.mobs.list.pop(); }
  };
  const visible=aim(-.79), offscreen=aim(-1.11);
  const ctx=h.mini.getContext('2d');
  h.drawMini(ctx,208);
  const strip=ctx.getImageData(86,170,36,22).data;
  const colors=new Set();
  for(let i=0;i<strip.length;i+=4) colors.add(strip[i]*65536+strip[i+1]*256+strip[i+2]);
  if (colors.size<60) issues.push('unpainted dial edge');
  const guide=g.systems.find(s=>s.mark?.classList?.contains('gmark'));
  const { target, goal, viaGate }=guide;
  let label,lines;
  try {
    const tally=g.npcs.find('quest_b1');
    guide.goal={x:tally.x,z:tally.z,label:tally.name};
    guide.target={x:65,z:80,y:g.player.pos.y-4}; guide.viaGate='Defeat Gatecrasher';
    g.plates();
    label=guide.dist.textContent;
    // The named destination and distance share the first row. A locked
    // gate adds an instruction below it. Count each row separately since
    // a DOM Range also returns a zero-width rect for the newline.
    const range=document.createRange(), rows=label.split('\n');
    let offset=0;
    lines=0;
    for (const row of rows) {
      range.setStart(guide.dist.firstChild,offset);
      range.setEnd(guide.dist.firstChild,offset+row.length);
      lines+=range.getClientRects().length;
      offset+=row.length+1;
    }
    if (!/^Tally Brock · \d+\u00a0m$/.test(rows[0]) || rows[1]!=='Defeat Gatecrasher' || rows.length!==2 || lines!==2) issues.push('detached units');
  } finally { Object.assign(guide,{target,goal,viaGate}); g.plates(); }
  return { visible,offscreen,dialColors:colors.size,label,lines,issues };
}
