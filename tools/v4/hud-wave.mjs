// First-paint checks for the target, wave timer and clearance. Run on an
// isolated title at ?dev&hud-fixture, after window.game.hud exists. Use
// auditWave.toString() with CDP for the production bundle. Close the page
// afterwards. All combat state used here is synthetic.
export function auditWave(top = 0, right = 0, bottom = 0, left = 0) {
  const args = new URLSearchParams(location.search), g = window.game, h = g?.hud;
  if (!args.has('dev') || !args.has('hud-fixture') || !h) throw Error('Expected a private HUD fixture');
  const old = g.combat.target, pin = h.pinned, heat = { heat: .34 };
  const target = { alive:true, state:'windup', name:'Shift Lead Cinder', level:16, cls:'elite',
    mech: { tricks:[{id:'overheat'}], trick: id => id === 'overheat' ? heat : null } };
  const timer = h.timerEl, tf = h.tframe;
  const rows = [];
  const info = { name:target.name, level:target.level, cls:target.cls, sub:'Elite', frac:1 };
  const round = n => Math.round(100*n)/100;
  const measure = (stage, dt) => {
    h.laneStep(dt);
    const hint = tf.querySelector('.ma');
    const t = tf.getBoundingClientRect(), r = timer.getBoundingClientRect();
    const gap = round(r.top - Math.max(t.bottom, hint?.getBoundingClientRect().bottom ?? 0));
    rows.push({ stage, top:round(r.top), gap, instruction:hint?.textContent ?? '' });
  };
  const reset = () => {
    h.pinned = null;
    g.combat.target = null;
    h.setTarget(null); h.setTargetState(null); h.drawMech();
    h.setTimer('The Gauntlet','WAVE 3 / 5','1 left');
    h.laneStep(1);
  };
  const focus = () => { g.combat.target = target; h.setTarget(info); h.drawMech(); };
  try {
    // Keep the isolated page out of the player’s regular save slot.
    g.state.save = () => {};
    const insets = [top,right,bottom,left];
    ['--sat','--sar','--sab','--sal'].forEach((k,i) => document.documentElement.style.setProperty(k,insets[i]+'px'));
    h.applyLayout(true);
    for (const hz of [30,60,120]) {
      const dt=1/hz;
      reset(); focus();
      h.setTargetState({stagger:.27,effects:[],broken:false});
      measure('acquire',dt);
      h.laneStep(1);
      for (const effects of [['shock'], ['shock','burn','jam'], []]) {
        h.setTargetState({stagger:.28,effects,broken:false});
        measure('effects-'+effects.length,dt);
        h.laneStep(1);
      }
      g.combat.target = null; h.setTarget(null); h.drawMech(); h.laneStep(1);
      focus(); measure('retarget',dt);
      h.laneStep(1);
      measure('held',dt);
    }
    return { w:innerWidth, h:innerHeight, form:h.layout.form, rows, checks:rows.length,
      misses:rows.filter(r => r.gap < 2 || !r.instruction.includes('vent')).length };
  } finally { g.combat.target = old; h.pinned = pin; }
}
