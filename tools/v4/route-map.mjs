// In an isolated Vite /?dev session after boot:
// await import('/tools/v4/route-map.mjs').then(m => m.audit())
// Same-frame redraws of the live Inside panel. Keep active quests, camera and
// facing fixed. Suppress the route for the map-only part of U7. Never save.
import { navigation, trail, vaultRoute } from '../../src/systems/navigation.ts';
import { shuttleWays as paths } from '../../src/world/vault-fittings.ts';

export function audit(g = window.game) {
  if (!g.started || g.travelling || g.panels.titleOpen) throw Error('Wait for gameplay');
  const p = g.player.pos, nav = navigation(g);
  const original = { pos: p.clone(), interior: g.interior, trail: nav.trail };
  const { stage, reachedGallery } = g.vault;
  const result = { size: [innerWidth, innerHeight], floors: [], rides: [] };
  try {
    g.panels.close(true);
    for (const [room, x, z, low, high] of [
      ['vault', 203, -40, -61, -54], // north gallery below the upper landing
      ['workings', 128, 74.4, 150, 157], // below and on the gallery
    ]) {
      g.interior = room;
      nav.trail = null;
      p.set(x, low, z);
      g.panels.open('map');
      const cv = document.querySelector('.pn-mapcv.floor');
      if (!cv || !cv.width) throw Error('Inside panel missing');
      const draw = y => {
        p.set(x,y,z);
        g.panels.view.update(0);
        const pixels = cv.toDataURL();
        return { pixels, text: g.panels.body.innerText };
      };
      const a = draw(low), b = draw(high);
      result.floors.push({room,x,z,low,high, sameCanvas:a.pixels===b.pixels,
        sameText:a.text===b.text, lower:a.text, upper:b.text});
      g.panels.close(true);
    }
    g.interior='vault';
    g.vault.stage='ascent';

    g.panels.open('map');
    // Sample points at exact deck height on each of the real shuttle paths.
    for(const [index,{a,b}] of paths.entries()) {
      g.vault.reachedGallery=index>0;
      const samples = [];
      for(const t of [0,.25,.5,.75,1]) {
        const [x,y,z] = a.map((v,i) => v+(b[i]-v)*t);
        p.set(200+x,-70+y,z);
        const steps = vaultRoute(g);
        const n = steps[0];
        if (!n) throw Error('Missing ascent step');
        nav.trail = trail(g, steps.at(-1), n, steps);
        g.panels.view.update(0);
        const progress = (n.x-p.x)*(b[0]-a[0])+(n.z-p.z)*(b[2]-a[2]);
        samples.push({t, next:n.label, behind:progress<-.01, metres:Math.round(nav.trail.distance)});
      }
      result.rides.push(samples);
    }
    const floors = result.floors.filter(f=>f.sameCanvas && f.sameText);
    const backwards = result.rides.flat().filter(s=>s.behind);
    return {...result, failures:floors.length+backwards.length};
  } finally {
    g.panels.close(true);
    Object.assign(g.vault,{stage,reachedGallery});
    g.interior = original.interior;
    p.copy(original.pos);
    nav.trail=original.trail;
    nav.refresh?.();
  }
}
