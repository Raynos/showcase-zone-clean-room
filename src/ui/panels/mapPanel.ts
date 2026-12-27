import { BANDS, BAND_GATES, HALF, LAKE, PADS, ROCK, TOWN, bandAt, inTown } from '../../world/layout';
import { icon } from '../icons';
import { FACE_X, surveyShift } from '../progressMap';
import { drawBoardwalk, streetPlan } from '../survey';
import { landmarks } from '../landmarks';
import { rockWalk } from '../../world/west/rock';
import { Router } from '../../systems/route';
import { gateRule, navigation, pin, type Destination } from '../../systems/navigation';
import { drawTrail, floorInfo, floorPlan, interiorFit } from '../atlas';
import { freightAtlas, traceShipment } from './freight';
import { QUESTS, QUEST_BY_ID } from '../../data/quests';
import { fmtTime } from '../../core/util';
import { OUTPOSTS } from '../../data/outposts';
import './atlas.css';
import { BAND_TINT, MAP_FONT, ZoneMap, iconPath, type MapPoi } from '../map';
import type { TravelDest } from '../../systems/travel';
import { calm, esc, type PanelSpec, type View } from './common';
import { atlasPlate } from './atlasPlate';
import { deliveryKey, dropHint, dropName, dropPoint, dropTime, isDropPoint, liveDrop } from '../atlasDrop';

const TAU = Math.PI * 2;
const DISPLAY = 'Georgia, "Times New Roman", serif';
const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);

// A brass dial stamped with the compass points. Keep north fixed while
// the little white arrow on the chart turns with the player.
function compass(c:CanvasRenderingContext2D,x:number,y:number) {
  c.save(); c.translate(x,y+3); c.lineJoin='round';
  c.beginPath(); c.arc(0,0,18,0,TAU);
  c.fillStyle='#ffe4af'; c.fill(); c.strokeStyle='#483021'; c.lineWidth=2; c.stroke();
  c.beginPath(); c.arc(0,0,15,0,TAU); c.lineWidth=.8; c.stroke();
  for (let i=0;i<8;i++) {
    const len=i%2 ? 12 : 21;
    c.beginPath(); c.moveTo(0,-len); c.lineTo(3,-3); c.lineTo(-3,-3); c.closePath();
    c.fillStyle=i===0?'#cb4e27':i%2?'#815c32':'#245959'; c.fill(); c.stroke();
    c.beginPath(); c.moveTo(0,-len+3); c.lineTo(2,-4); c.lineTo(0,-4); c.fillStyle='#ffe9ae'; c.fill();
    c.rotate(Math.PI/4);
  }
  c.beginPath(); c.arc(0,0,4,0,TAU); c.fill(); c.stroke();
  c.font='bold 12px '+DISPLAY; c.letterSpacing='0px'; c.strokeStyle='#392c1f'; c.lineWidth=3;
  c.strokeText('N',0,-23); c.fillText('N',0,-23);
  c.restore();
}

/**
 * Full zone map: pan, pinch and wheel zoom, live markers. It is also the zone's fast travel: every signal post is a
 * marker to tap (and a row in the Travel list, which a post's own terminal opens: `arg.travel`). A lit post asks
 * before it takes you; a dark one is a question mark that says to reach it on foot; a refusal says why
 * (systems/travel.ts answers `travelBlocked`: in a fight, indoors, during a timed run or an escort).
 */
export const mapPanel: PanelSpec = {
  title: 'Freight Atlas', icon: 'map', cls: 'map',
  make(host, arg) {
    const g = host.game, zm: ZoneMap = g.panels?.zoneMap ?? (host as any).zoneMap;
    const p = g.player.pos, nav = navigation(g);
    const router = new Router(k => g.state.flag(k), () => g.state.d.level);
    let view = g.interior ? 'floor' : 'zone', line = 0, selected: Destination | null = null;
    let routeSig = '', overviewFloor = false;
    const relief = landmarks(g);
    const anchors = (g as typeof g & {dressing?:{info:{anchors:Record<string,{x:number;z:number}>}}}).dressing?.info.anchors;
    const sheet = host.body.parentElement!;
    const rail = sheet.querySelector<HTMLElement>('.pn-tabs')!;
    let stops = false, activeArea = '', opening = !g.interior && !arg?.travel;
    let survey = opening, pendingRoute = false, routeView = false;
    let previousTrail: typeof nav.trail = null;
    let requestedDrop = arg?.drop ? liveDrop(g) : null;
    let ticket: HTMLButtonElement | null = null, ticketSig = '';
    let followingDrop = false;
    const scheduleRoute = () => { previousTrail=nav.trail; pendingRoute=true; };
    const accessible = (root: Element) => {
      for (const el of root.querySelectorAll<HTMLElement>('[data-a]:not(button):not(svg *)')) {
        if (!el.hasAttribute('role')) el.setAttribute('role','button');
        el.tabIndex=0;
      }
    };
    const stopGroups = [
      { title:'Brasswick', ids:['npc_quest1','npc_tinker','npc_weapons','npc_stable','clock_repair','board','trophies','npc_quest2','npc_quest3','cog_exchange'] },
      { title:'Western courses', ids:['rock','rock_lookout','rock_cave','riding','hover','movers','climb','grapple','range','range_rush','physics'] },
      { title:'Entrances', ids:['locks','workings','vault','gauntlet','titan'] },
      { title:'Town gates', ids:['gate_e','gate_n','gate_w','gate_s'] },
      { title:'Locked crossings', ids:BAND_GATES.map(gate=>'gate_'+gate.id) },
    ];
    const stopLabel = (poi: MapPoi) => poi.id==='gate_service' ? 'Service Gate' : poi.id==='gate_shortcut' ? 'Shortcut Gate' : poi.label;
    const areas = [
      { id:'all', title:'Whole zone', sub:'Overview', color:'#ebe0bb', x:0, z:0, width:500, height:500 },
      { id:'town', title:'Brasswick', sub:'Town', color:'#ffc46a', x:-50, z:0, width:124, height:105 },
      { id:'west', title:'Western courses', sub:'Safe', color:'#a9dfaf', x:-132, z:-10, width:242, height:478 },
      ...BANDS.map(b=>({
        id:'b'+b.id, title:b.name, sub:'Lv '+b.lo+'–'+b.hi, color:BAND_TINT[b.id],
        x:(b.x0+b.x1)/2, z:(b.z0+b.z1)/2, width:b.x1-b.x0+12, height:b.z1-b.z0+16,
      })),
    ];
    // The pictorial register and the stop list use the same live data as
    // the chart. Hidden discoveries never enter the list.
    const directory = (nav: HTMLElement) => {
      const jumps = nav.classList.contains('atlas-jumps');
      const mode = stops && !g.interior;
      const pois = new Map([...zm.pois()].map(p=>[p.id,p]));
      const rows = mode ? stopGroups.map(group=>{
        const entries = group.ids.map(id=>{
          const poi = pois.get(id);
          return poi ? `<button data-a="stop" data-v="${id}">${icon(poi.icon,17)}<span>${esc(stopLabel(poi))}</span></button>` : '';
        }).join('');
        return entries && `<h4>${group.title}</h4>${entries}`;
      }).join('') : areas.map(a=>
        `<button style="--swatch:${a.color}" data-a="area" data-v="${a.id}" aria-pressed="${a.id===activeArea}">
          ${jumps ? '' : '<canvas width="96" height="84" aria-hidden="true"></canvas>'}
          <span>${a.title}</span><small>${a.sub}</small>
        </button>`).join('');
      nav.innerHTML = `<header>${g.interior ? '<h4>Districts</h4>' :
        `<button data-a="directory" data-v="districts" aria-pressed="${!mode}">Districts</button>
        <button data-a="directory" data-v="stops" aria-pressed="${mode}">Stops</button>`}
        ${jumps ? `<div class="pn-rb" data-a="index" role="button" tabindex="0" aria-label="Dismiss">${icon('close',16)}</div>` : ''}
        </header><div class="atlas-rows">${rows}</div>`;
      accessible(nav);
      if (!mode && !jumps && nav.offsetWidth) {
        nav.dataset.printed='1';
        nav.querySelectorAll('canvas').forEach((image,i)=>{
          const c = image.getContext('2d')!, area = areas[i];
          const centre = i===1 ? {x:-72,z:2} : i===2 ? {x:-145,z:-90} : anchors?.['L'+(i-2)] ?? area;
          const k = i===0 ? .192 : i===3 ? 1.56 : 1.24;
          const x = (v:number)=>48+(v-centre.x)*k, z = (v:number)=>(i ? 68 : 42)+(v-centre.z)*k;
          c.drawImage(atlasPlate(g),x(-HALF),z(-HALF),500*k,500*k);
          if (i) relief(c,x,z,k);
        });
      }
    };
    const tabs = () => {
      host.setTabs([
        ...(g.interior ? [{ id: 'floor', label: 'Inside', ic: 'shield' }] : []),
        { id: 'zone', label: 'Zone', ic: 'map' },
        { id: 'world', label: 'World', ic: 'globe' },
      ], view);
      ticket = null; ticketSig = '';
      if (view !== 'zone') return;
      if (!g.interior) {
        ticket = document.createElement('button');
        ticket.className = 'atlas-drop'; ticket.dataset.a = 'drop'; ticket.hidden = true;
        ticket.innerHTML = icon('chest',20) + '<span><b></b><small></small></span><time></time>';
        rail.appendChild(ticket);
      }
      const dir = document.createElement('nav');
      dir.className = 'atlas-index'; dir.ariaLabel = 'Atlas index';
      rail.appendChild(dir);
      const zone=rail.querySelector<HTMLElement>('[data-v=zone] span')!;
      zone.innerHTML = 'Zone<span class="atlas-full"> overview</span>';
      rail.insertAdjacentHTML('beforeend',`<div class="pn-tab" role="button" data-a="index">${icon('book',18)}<span>Index</span></div>`);
    };
    let cv!: HTMLCanvasElement, ctx!: CanvasRenderingContext2D, w = 0, h = 0, dpr = 1;
    let cx = clamp(p.x, -HALF, HALF), cz = clamp(p.z, -HALF, HALF), zoom = 1.6, minZoom = 0.5, legend = false, t = 0, follow = false;
    const pts = new Map<number, { x: number; y: number }>();
    let pinch = 0;
    let locEl: HTMLElement | null = null, lastLoc = '';
    // ---- fast travel
    const dests = (): TravelDest[] => (g.hooks.travelList?.() as TravelDest[] | undefined) ?? [];
    const blocked = (): string | null => (g.hooks.travelBlocked?.() as string | null | undefined) ?? null;
    const hasNet = dests().length > 0;
    let travel = hasNet && !!arg?.travel, travelSig = '', tapAt: { x: number; y: number; t: number; far: boolean } | null = null;
    const bandOf = (d: TravelDest) => BANDS[d.band - 1];
    const whereOf = (d: TravelDest) => (d.band ? `${bandOf(d)?.name ?? 'The yard'} · Lv ${bandOf(d)?.lo}-${bandOf(d)?.hi}` : 'Town · the east gate');
    /** A post was chosen (its marker or its row): say why not, or ask, then go. */
    const pick = (id: string) => {
      const d = dests().find((x) => x.id === id);
      if (!d) return;
      if (!d.unlocked) { g.sfx('ui_deny'); void host.notice('Unknown signal post', `Somewhere in ${bandOf(d)?.name ?? 'the yard'}. Reach it on foot to unlock fast travel.`); return; }
      if (d.here) { void host.notice('You are here', `${d.name} · ${whereOf(d)}`); return; }
      const why = blocked();
      if (why) { g.sfx('ui_deny'); void host.notice('Cannot travel now', why); return; }
      void host.confirm(`Travel to ${d.name}?<small>${whereOf(d)}. You step out at its signal post.</small>`, 'Travel', 'Stay')
        .then((ok) => { if (ok && !blocked()) { host.close(true); void g.hooks.travelTo?.(d.id); } });
    };
    const travelHtml = () => {
      const why = blocked(), ds = dests(), lit = ds.filter((d) => d.unlocked).length;
      travelSig = (why ?? '') + ds.map((d) => (d.unlocked ? 1 : 0) + (d.here ? 2 : 0)).join('');
      return `<h4>Signal posts${why ? `<em class="why">${icon('lock', 13, 2.4)}${why}</em>` : `<em>${lit} / ${ds.length} lit</em>`}</h4>`
        + ds.map((d) => (d.unlocked
          ? `<div class="tv${d.here ? ' here' : why ? ' no' : ''}" data-a="go" data-v="${d.id}" style="--tc:${d.css}"><i>${icon('bolt', 15, 2.4)}</i><div class="grow"><b>${d.name}</b><small>${whereOf(d)}</small></div><em>${d.here ? 'Here' : 'Travel'}</em></div>`
          : `<div class="tv dark" data-a="go" data-v="${d.id}"><i>?</i><div class="grow"><b>Unknown post</b><small>${bandOf(d)?.name ?? 'The yard'} · not reached</small></div><em>${icon('lock', 13, 2.4)}</em></div>`)).join('');
    };
    const isPost = (poi: MapPoi) => hasNet && poi.id.startsWith('post_');
    /** something that walks (an escort) eases after its marker between the guide's looks */
    const live = new Map<string, { x: number; z: number }>();
    const eased = (poi: MapPoi): { x: number; z: number } => {
      if (!poi.moving) { live.delete(poi.id); return poi; }
      let at = live.get(poi.id);
      if (!at || Math.hypot(at.x - poi.x, at.z - poi.z) > 12) { at = { x: poi.x, z: poi.z }; live.set(poi.id, at); }
      at.x += (poi.x - at.x) * 0.12; at.z += (poi.z - at.z) * 0.12;
      return at;
    };
    const sx = (x: number) => (x - cx) * zoom + w / 2, sz = (z: number) => (z - cz) * zoom + h / 2;
    const selectArea = (id:string) => {
      if (activeArea===id) return;
      activeArea = id;
      for (const row of rail.querySelectorAll<HTMLElement>('[data-a=area]')) row.setAttribute('aria-pressed',String(row.dataset.v===id));
    };
    const changeView = (keepIllustrations = false) => {
      if (!keepIllustrations) survey = false;
      follow = pendingRoute = routeView = false;
      selectArea('');
    };
    const bandsVisible = () => cv.classList.contains('tall-zone') && h>=375 && !selected && !legend && !travel;
    const limit = () => {
      zoom = clamp(zoom, minZoom, 7);
      // an axis the whole map fits on stays centred; otherwise allow a small overscroll margin
      const inset = cv.classList.contains('tall-zone') && zoom>minZoom+.01 ? 76 : 24;
      const mx = HALF * 2 * zoom <= w ? 0 : HALF - (w / 2 - 24) / zoom;
      const mz = zoom<=minZoom+.01 ? 0 : Math.max(0, HALF-(h/2-inset)/zoom);
      cx = clamp(cx, -mx, mx); cz = clamp(cz, -mz, mz);
    };
    const zoomAt = (f: number, px: number, py: number) => {
      const wx = (px - w / 2) / zoom + cx, wz = (py - h / 2) / zoom + cz;
      zoom = clamp(zoom * f, minZoom, 7);
      cx = wx - (px - w / 2) / zoom; cz = wz - (py - h / 2) / zoom;
      changeView(f<=1); limit();
      if (zoom===minZoom) { survey=false; selectArea('all'); }
    };
    const fit = () => {
      const r = host.body.getBoundingClientRect();
      if (r.width < 20 || r.height < 20) return;
      const nw = Math.max(50, Math.round(r.width)), nh = Math.max(50, Math.round(r.height)), nd = Math.min(3, window.devicePixelRatio || 1);
      if (nw === w && nh === h && nd === dpr) return;
      const first = w === 0 || zoom <= minZoom + .01;
      w = nw; h = nh; dpr = nd; fixedAt = -1;
      cv.classList.toggle('wide-floor', view === 'floor' && h < 465 && w > 440);
      cv.classList.toggle('wide-zone', view === 'zone' && w-h>238 && h<520);
      cv.classList.toggle('tall-zone', view === 'zone' && h>=w && w<=600);
      host.body.style.setProperty('--side-room',Math.floor((w-h*.96)/2-15)+'px');
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
      const gap = h >= 375 && w < h + 165 ? 100 : 0;
      minZoom = Math.min(w, h-gap) / (HALF * 2) * 0.96;
      if (first) { zoom = minZoom; cx = cz = 0; }
      if (view==='zone') {
        const index = rail.querySelector<HTMLElement>('.atlas-index')!;
        const route = sheet.querySelector<HTMLElement>('.atlas-route')!;
        if (index.offsetWidth) {
          if (route.parentElement!==rail) rail.insertBefore(route,ticket ?? index);
          host.body.querySelector('.atlas-jumps')?.remove();
        } else if (route.parentElement!==host.body) host.body.insertBefore(route,cv.nextSibling);
        if (!index.firstElementChild || index.offsetWidth && !stops && !index.dataset.printed) directory(index);
        if (opening) {
          opening = false;
          const town = inTown(p.x,p.z);
          cx = town ? w<460 ? -50 : -32 : p.x; cz = town ? 0 : p.z;
          zoom = Math.max(minZoom, Math.min(3, w<460 ? Math.min(w/147,(h-86)/135) : Math.max(w/310,1.48), (h-48)/141));
          if (w>460 && h<420) zoom=Math.min(zoom,h/223);
          // On a short landscape screen the route and travel controls
          // share the lower left. Put a nearby delivery in the open ink.
          const drop = liveDrop(g);
          if (!town && h<305 && w>h && drop && drop.z>p.z && drop.x<p.x && Math.hypot(p.x-drop.x,p.z-drop.z)<90) {
            cx -= 50/zoom; cz += 30/zoom;
          }
          if (nav.trail && (Math.abs(nav.trail.goal.x-cx)*zoom>w*.4 || Math.abs(nav.trail.goal.z-cz)*zoom>h*.38)) pendingRoute = true;
        } else if (isDropPoint(selected)) { frameDrop(); return; }
        else if (routeView) focusRoute();
        else if (first) selectArea('all');
      }
      limit();
    };
    // Frame the walked line, including bends, approaches and any blocked
    // segment. A fresh pin is published by Guide on its next update.
    const focusRoute = () => {
      if (g.interior || view!=='zone' || !nav.trail) return;
      const {goal, points} = nav.trail;
      if (pendingRoute && nav.trail === previousTrail) return;
      let x0=p.x, x1=p.x, z0=p.z, z1=p.z;
      for (const a of [...points,goal]) {
        x0=Math.min(x0,a.x); x1=Math.max(x1,a.x); z0=Math.min(z0,a.z); z1=Math.max(z1,a.z);
      }
      changeView();
      routeView = true;
      // On a landscape phone the ticket and travel controls sit to the
      // left of the walk. Keep the player's arrow out from under them.
      const wide = cv.classList.contains('wide-zone');
      const left = wide ? (h<250 ? 232 : 202) : 69, right = wide ? 78 : 69;
      const inset = wide ? 36 : 78;
      zoom = Math.max(minZoom, Math.min(7,(w-left-right)/Math.max(1,x1-x0),(h-2*inset)/Math.max(1,z1-z0)));
      cx=(x0+x1)/2 - (left-right)/(2*zoom); cz=(z0+z1)/2;
      limit();
      // A short walk against the map edge can need extra margin after
      // the normal pan limits centre the paper. Allow it only in focus.
      if (wide && sx(x0)<left) cx -= (left-sx(x0))/zoom;
      else if (wide && sx(x1)>w-right) cx += (sx(x1)-w+right)/zoom;
    };
    // ---------------------------------------------------------------- the chart's layout, one pass a frame
    // Markers that would sit on one another at this zoom gather into one: it wears its foremost member's face and
    // a count, and a tap or a closer zoom opens it. Names are placed in order of weight, each trying a few places
    // and giving way (it is left out until the zoom makes room) when none is clear of the fixed chips and buttons,
    // of the markers, and of the names already down. A band's name goes where its band shows and fewest markers
    // are, and is drawn over them in a halo.
    interface Spot { x: number; y: number; r: number; col: string; icon: string; label: string; kind: 'poi' | 'post' | 'dark' | 'folk'; id: string; siteId?: string; n: number; others?: Spot[]; lvl: 0 | 1 | 2; moving: boolean; beat: number; goal?: {x:number; z:number} }
    interface Tag { s: string; x: number; y: number; size: number; col: string; weight: number; spacing: number; halo: boolean; serif?: boolean }
    const spots: Spot[] = [], tags: Tag[] = [], heads: Tag[] = [];
    /** centre x, centre y, width, height of everything a name may not cross */
    const taken: number[] = [];
    /** the chips and buttons that lie over the chart, measured a few times a second (and at once when one opens) */
    const fixed: number[] = [];
    let fixedAt = -1;
    const fixedUi = () => {
      if (fixedAt >= 0 && t - fixedAt < 0.3) return;
      fixedAt = t; fixed.length = 0;
      const o = cv.getBoundingClientRect();
      for (const e of host.body.querySelectorAll<HTMLElement>('.pn-maploc, .pn-mapq, .pn-mapbtns, .pn-mapleg, .atlas-overview, .pn-travel.on, .pn-legend.on, .atlas-card, .atlas-route')) {
        const r = e.getBoundingClientRect();
        if (r.width > 2 && r.height > 2) fixed.push(r.left - o.left + r.width / 2, r.top - o.top + r.height / 2, r.width + 14, r.height + 12);
      }
      if (bandsVisible()) fixed.push(w/2,25,w,55,w/2,h-25,w,58);
      fixed.push(w - 31, 32, 61, 66);   // the compass
    };
    const hits = (x: number, y: number, tw: number, th: number, from: number[]) => {
      for (let i = 0; i < from.length; i += 4) if (Math.abs(from[i] - x) < (from[i + 2] + tw) / 2 && Math.abs(from[i + 1] - y) < (from[i + 3] + th) / 2) return true;
      return false;
    };
    const clear = (x: number, y: number, tw: number, th: number) => x - tw / 2 >= 3 && x + tw / 2 <= w - 3 && y - th / 2 >= 3 && y + th / 2 <= h - 3 && !hits(x, y, tw, th, taken);
    const measure = (str: string, size: number, weight: number, spacing: number, serif = false) => {
      ctx.font = `${weight} ${size}px ${serif ? DISPLAY : MAP_FONT}`;
      (ctx as any).letterSpacing = `${(size * spacing).toFixed(1)}px`;
      return ctx.measureText(str).width + 8;
    };
    /** Put a name at the first of these places that is clear; false when none is. `at` is given the name's width. */
    const place = (str: string, at: (tw: number) => Array<[number, number]>, size: number, col: string, weight = 800, spacing = 0.06, halo = false): boolean => {
      const tw = measure(str, size, weight, spacing, halo), th = size * 1.2;
      for (const [x, y] of at(tw)) if (clear(x, y, tw, th)) { taken.push(x, y, tw, th); (halo ? heads : tags).push({ s: str, x, y, size, col, weight, spacing, halo, serif:halo }); return true; }
      return false;
    };
    /** Lines that go down together or not at all (a course's name on two lines). */
    const stack = (lines: string[], centres: Array<[number, number]>, size: number, col: string, weight = 800, spacing = 0.06) => {
      const lh = size * 1.1, ws = lines.map((l) => measure(l, size, weight, spacing));
      for (const [x, y] of centres) {
        const ys = lines.map((_, i) => y + (i - (lines.length - 1) / 2) * lh);
        if (!lines.every((_, i) => clear(x, ys[i], ws[i], size * 1.2))) continue;
        lines.forEach((l, i) => { taken.push(x, ys[i], ws[i], size * 1.2); tags.push({ s: l, x, y: ys[i], size, col, weight, spacing, halo: false }); });
        return true;
      }
      return false;
    };
    const ink = (g2: Tag) => {
      ctx.font = `${g2.weight} ${g2.size}px ${g2.serif ? DISPLAY : MAP_FONT}`;
      (ctx as any).letterSpacing = `${(g2.size * g2.spacing).toFixed(1)}px`;
      ctx.lineJoin = 'round';
      // Dark letterpress on a narrow paper knockout for names. The
      // route, water and machine labels reverse out of a dark ground.
      const land = g2.serif || g2.col==='#37281b';
      if (g2.s==='Brasswick' && g2.serif && zoom>2.1 && survey && w>480 && !routeView) {
        // A folded trade sign hung between the gates. Its small gold
        // stitches stop before the ends of the line of type.
        const x = ctx.measureText(g2.s).width/2+13, y = g2.size*.69;
        ctx.save(); ctx.translate(g2.x,g2.y);
        ctx.fillStyle='#572d20'; ctx.strokeStyle='#4c261b'; ctx.lineWidth=1.2;
        for (const sign of [-1,1]) {
          ctx.save(); ctx.scale(sign,1);
          const tail = new Path2D(`M${x-9} 0v${y+7}h30l-7 ${-y*.84}l7 ${-y*.85}H${x-9}Z`);
          ctx.fillStyle='#a4472a'; ctx.fill(tail); ctx.stroke(tail);
          ctx.beginPath(); ctx.moveTo(x-9,y+7); ctx.lineTo(x,y); ctx.lineTo(x-9,y-3); ctx.fillStyle='#492216'; ctx.fill();
          ctx.restore();
        }
        ctx.fillStyle='#193f38'; ctx.fillRect(-x,-y,2*x,2*y); ctx.strokeRect(-x,-y,2*x,2*y);
        ctx.strokeStyle='#efc77a'; ctx.lineWidth=1; ctx.strokeRect(-x+3,-y+3,2*x-6,2*y-6);
        ctx.fillStyle='#ffeab0'; ctx.fillText(g2.s,1,0); ctx.restore();
        return;
      }
      ctx.strokeStyle = land ? '#fff1c9eb' : '#31251eef';
      ctx.lineWidth = land ? Math.max(3,g2.size*.29) : 3.7;
      ctx.strokeText(g2.s,g2.x,g2.y);
      ctx.fillStyle = land ? '#382618' : g2.col;
      ctx.fillText(g2.s,g2.x,g2.y);
    };
    /** Every marker in view, foremost first; one that would sit on a marker already down joins it. */
    const illustrated = () => zoom <= minZoom * 1.3 || survey;
    const gather = () => {
      spots.length = 0;
      const add = (sp: Spot) => {
        if (sp.x < -30 || sp.y < -30 || sp.x > w + 30 || sp.y > h + 30) return;
        for (const o of spots) {
          const reach = (o.r + sp.r) * 1.1;
          if ((o.x - sp.x) ** 2 + (o.y - sp.y) ** 2 >= reach * reach) continue;
          // a passer-by behind a place is only hidden: it will have walked on by the next look
          if (overview || (sp.kind === 'folk' && o.kind !== 'folk')) return;
          o.n += sp.n; (o.others ??= []).push(sp);
          return;
        }
        spots.push(sp);
      };
      const overview = illustrated() || routeView;
      // The live event owns the final landing coordinates. Its chest
      // remains distinct from the quest star at every survey scale.
      const drop = liveDrop(g), tracked = nav.trail?.goal;
      const detour = isDropPoint(nav.pin) || !!drop && tracked?.label === 'Supply drop' &&
        Math.hypot(tracked.x-drop.x,tracked.z-drop.z) < .5;
      const sites = [...zm.pois()].filter(poi => !isPost(poi) && poi.id !== 'cratefall' && !(detour && poi.id === 'quest_target'));
      if (!g.interior && nav.pin && !detour && !sites.some(poi => poi.id === 'quest_target')) sites.push({ ...nav.pin, id: 'quest_target', icon: 'star', big: true, color: '#ffcf3a' });
      // A guide star at a named stop inherits its details and takes its place in the chooser.
      const goal = sites.find(poi => poi.id === 'quest_target');
      const stop = goal && sites.find(poi => poi !== goal && poi.label === goal.label && Math.hypot(poi.x-goal.x, poi.z-goal.z) < .5);
      const all = sites.filter(poi => poi !== stop && (!overview || poi === goal || poi.icon === 'lock' || poi.id==='vault' || poi.big && ['shield','trophy','skull'].includes(poi.icon)));
      const poiSpot = (poi: MapPoi, lvl: 0 | 1 | 2): Spot => {
        const at = eased(poi), folk = poi.id.startsWith('adv_');
        // (another player wears the colour their nameplate does)
        return { x: sx(at.x), y: sz(at.z), r: overview ? (poi.id === 'quest_target' ? 10 : 7.5) : lvl === 0 ? 8 : lvl === 2 ? 13 : 11, col: folk ? '#a9bcff' : poi.color ?? '#ffd9a8', icon: poi.icon, label: stopLabel(poi), kind: folk ? 'folk' : 'poi', id: poi.id, n: 1, lvl, moving: !!poi.moving, beat: 0 };
      };
      for (const poi of all) if (poi.id === 'quest_target') {
        const sp = poiSpot(poi, 2);
        sp.siteId = stop?.id;
        sp.r = overview && w<500 ? 10 : 13;
        // Keep a short trip legible even if both ends occupy the same
        // screen pixel. Only the symbol moves, never its hit destination.
        if (!g.interior && Math.hypot(sp.x-sx(p.x),sp.y-sz(p.z))<sp.r+16) {
          sp.goal={x:poi.x,z:poi.z};
          const top = sp.y<68 ? 1 : -1;
          sp.y += top*32;
        }
        add(sp);
      }
      if (drop) {
        const sp = poiSpot({ id:'cratefall', x:drop.x, z:drop.z, icon:'chest', label:dropName(drop), color:'#ffcd84' }, 2);
        sp.r = 14;
        const x = sp.x, y = sp.y;
        // When the player, a star and a crate share a map pixel, separate
        // the symbols with a leader. Taps still use the actual delivery.
        if (x >= 0 && y >= 0 && x <= w && y <= h) {
          for (const [dx,dy] of [[0,0],[38,0],[-38,0],[0,38],[0,-38],[32,32],[-32,32],[32,-32],[-32,-32]]) {
            const u=x+dx, v=y+dy;
            if (u<18 || u>w-18 || v<18 || v>h-18 || hits(u,v,31,31,fixed)) continue;
            if (Math.hypot(u-sx(p.x),v-sz(p.z))<35 || spots.some(other=>Math.hypot(u-other.x,v-other.y)<34)) continue;
            sp.x=u; sp.y=v;
            if (dx || dy) sp.goal={x:drop.x,z:drop.z};
            spots.push(sp); break;
          }
        }
      }
      for (const d of dests()) if (!overview || d.unlocked) add({ x: sx(d.x), y: sz(d.z), r: overview ? 8 : d.unlocked ? 12 : 10, col: d.unlocked ? d.css : '#8a929c', icon: 'bolt', label: d.unlocked ? d.name : '', kind: d.unlocked ? 'post' : 'dark', id: d.id, n: 1, lvl: 1, moving: false, beat: d.band * 0.17 });
      for (const poi of all) if (poi.id !== 'quest_target' && !poi.minor && poi.big) add(poiSpot(poi, 2));
      for (const poi of all) if (!poi.minor && !poi.big) add(poiSpot(poi, 1));
      for (const poi of all) if (poi.minor && !poi.id.startsWith('adv_')) add(poiSpot(poi, 0));
      for (const poi of all) if (poi.minor && poi.id.startsWith('adv_')) add(poiSpot(poi, 0));
      return all;
    };
    const drawSpot = (sp: Spot) => {
      const { x, y, r } = sp;
      if (sp.goal) {
        ctx.beginPath(); ctx.moveTo(sx(sp.goal.x),sz(sp.goal.z)); ctx.lineTo(x,y);
        ctx.lineWidth=4; ctx.strokeStyle='#44271e'; ctx.stroke();
        ctx.lineWidth=1.8; ctx.strokeStyle='#ffcf46'; ctx.stroke();
      }
      if (sp.moving && !calm()) {
        const beat = (t * 1.1) % 1;
        ctx.beginPath(); ctx.arc(x, y, r + 1 + beat * 12, 0, TAU); ctx.globalAlpha = (1 - beat) * 0.8; ctx.lineWidth = 2; ctx.strokeStyle = sp.col; ctx.stroke(); ctx.globalAlpha = 1;
      }
      ctx.beginPath(); ctx.arc(x, y, r, 0, TAU);
      if (sp.id==='cratefall') {
        ctx.strokeStyle='#542d1c'; ctx.lineWidth=5; ctx.stroke();
        ctx.fillStyle='#873d20';
      } else ctx.fillStyle='rgba(20,23,28,0.92)';
      ctx.fill();
      if (sp.kind === 'dark') {
        ctx.setLineDash([3, 3]); ctx.lineWidth = 1.5; ctx.strokeStyle = sp.col; ctx.stroke(); ctx.setLineDash([]);
        ctx.font = `800 13px ${MAP_FONT}`; (ctx as any).letterSpacing = '0px'; ctx.fillStyle = '#aab1ba'; ctx.fillText('?', x, y + 0.5);
      } else {
        ctx.lineWidth = sp.lvl === 0 ? 1.5 : 2; ctx.strokeStyle = sp.col; ctx.stroke();
        if (sp.kind === 'post') {
          // a lit post's collar says it can be tapped
          const beat = calm() ? .3 : (t * 0.55 + sp.beat) % 1;
          ctx.beginPath(); ctx.arc(x, y, r + 2 + beat * 7, 0, TAU); ctx.globalAlpha = (1 - beat) * 0.7; ctx.lineWidth = 1.5; ctx.stroke(); ctx.globalAlpha = 1;
        }
        ctx.save();
        const k = r * 1.2 / 24;
        ctx.translate(x - 12 * k, y - 12 * k); ctx.scale(k, k);
        ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = sp.col;
        if (sp.id==='quest_target') {
          ctx.fillStyle = '#ffe16d'; ctx.fill(iconPath('star'));
        }
        ctx.stroke(iconPath(sp.icon));
        ctx.restore();
      }
      if (sp.n > 1) {
        // how many are gathered here: a tap or a closer zoom opens them out
        const bx = x + r * 0.78, by = y - r * 0.78;
        ctx.beginPath(); ctx.arc(bx, by, 8, 0, TAU); ctx.fillStyle = '#f2e9d8'; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = '#14171c'; ctx.stroke();
        ctx.font = `800 11px ${MAP_FONT}`; (ctx as any).letterSpacing = '0px'; ctx.fillStyle = '#14171c'; ctx.fillText(sp.n > 9 ? '9+' : String(sp.n), bx, by + 0.5);
      }
    };
    /** Around a marker: under it, over it, to its right, to its left. */
    const around = (sp: Spot, size: number) => (tw: number): Array<[number, number]> => {
      const out = sp.r + (sp.n > 1 ? 5 : 0);
      return [[sp.x, sp.y + sp.r + size * 0.6 + 4], [sp.x, sp.y - out - size * 0.6 - 3], [sp.x + out + tw / 2 + 3, sp.y], [sp.x - sp.r - tw / 2 - 3, sp.y]];
    };
    const nameGoal = (sp: Spot, focused: boolean) => {
      const {x, y, r} = sp;
      // A short walk can displace the star even on a small local survey.
      // Never leave its name behind when the star pans under the controls.
      if (illustrated() && zoom <= 1.7 && !(survey && sp.goal && !nav.pin)) return;
      if (x < r+2 || x > w-r-2 || y < r+2 || y > h-r-2 || hits(x,y,2*r+4,2*r+4,fixed)) return;
      const name = nav.pin ? sp.label : sp.siteId?.startsWith('npc_')
        ? sp.label.replace(/^(Yardmaster|Chief Engineer|Warden-Captain|Stable Hand|Armourer) /, '')
        : sp.label.split(' · ')[0];
      // Reserve the pulse, selection and keyboard sight for this caption only.
      const guards = [sx(p.x), sz(p.z), 66, 66];
      if (selected) guards.push(sx(selected.x), sz(selected.z), 40, 40);
      if (focused) guards.push(w/2, h/2, 36, 36);
      if (sp.goal) guards.push(x, (y + sz(sp.goal.z))/2, 12, 40);
      const compact = !nav.pin && survey && sp.goal && zoom < 1.5;
      const size = compact ? 13 : 14;
      place(name, tw => {
        const options = around(sp.moving && !calm() ? { ...sp, r: r+13 } : sp, size)(tw);
        if (!nav.pin) {
          // Tuck the name between silhouettes or just above their roofs.
          const top = options[1][1];
          options.push([x-tw/2-2, top], [x+tw/2+2, top]);
          if (compact && !sp.moving) options.push([x+r+tw/2+3, y-r-6], [x-r-tw/2-3, y-r-6]);
          for (let dy = 3; dy <= 18; dy += 3) options.push([x, top-dy]);
        }
        return options.filter(([a,b]) => !hits(a,b,tw,18,guards));
      }, size, '#ffdc76', 800, .025);
    };
    const draw = () => {
      if (!w) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = '#162529'; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#cfca9e20'; ctx.lineWidth = .7; ctx.beginPath();
      for (let i = w/2 % 28; i < w; i+=28) { ctx.moveTo(i,0); ctx.lineTo(i,h); }
      for (let i = h/2 % 28; i < h; i+=28) { ctx.moveTo(0,i); ctx.lineTo(w,i); }
      ctx.stroke();
      if (view === 'floor') {
        const wide = cv.classList.contains('wide-floor');
        const left = wide ? 178 : 0, top = wide ? 8 : 70, bottom = wide ? 8 : 60;
        const f = interiorFit(g, w-left, h-top-bottom, !overviewFloor);
        if (!f) return;
        const projX = (v: number) => f.x(v) + left, projZ = (v: number) => f.z(v) + top;
        ctx.save();
        ctx.beginPath(); ctx.rect(left,top-8,w-left,h-top-bottom+16); ctx.clip();
        floorPlan(g, ctx, projX, projZ, f.k, false, overviewFloor);
        drawTrail(g, ctx, projX, projZ);
        for (const m of g.mobs.list) if (m.alive && m.rig.root.visible && Math.abs(m.pos.y-p.y) < 5) {
          ctx.fillStyle = '#f36647'; ctx.beginPath(); ctx.arc(projX(m.pos.x), projZ(m.pos.z), m.isBoss ? 7 : 3.5, 0, TAU); ctx.fill();
        }
        ZoneMap.arrow(ctx, projX(p.x), projZ(p.z), g.player.yaw, 10);
        ctx.textAlign='center'; ctx.font='bold 13px Georgia,serif'; ctx.fillStyle='#edd299';
        ctx.fillText('↑ N',w-24, top+16);
        ctx.restore();
        return;
      }
      ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(atlasPlate(g), sx(-HALF), sz(-HALF), HALF * 2 * zoom, HALF * 2 * zoom);
      // Re-ink streets at screen resolution for the close survey.
      if (zoom > 2.1 && g.town?.roofs && sx(-107)<w && sx(6)>0 && sz(-82)<h && sz(43)>0) {
        streetPlan(ctx, g.town, sx, sz);
      }
      if (zoom > 2.1 && sx(ROCK.x-ROCK.r)<w && sx(ROCK.x+ROCK.r)>0 && sz(ROCK.z-ROCK.r)<h && sz(ROCK.z+ROCK.r)>0) {
        drawBoardwalk(ctx, rockWalk(), sx, sz);
      }
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      // Quiet the edges of the local plate and let the central, active
      // ground carry the ink. Leave the full-zone view evenly illuminated.
      if (survey && zoom>minZoom*1.3 && HALF*2*zoom>=Math.max(w,h)) {
        const span=Math.max(w,h);
        const light=ctx.createRadialGradient(w/2,h/2,span*.16,w/2,h/2,span*.7);
        light.addColorStop(0,'#fff3bc00'); light.addColorStop(.7,'#ffeab737'); light.addColorStop(1,'#78402056');
        ctx.fillStyle=light; ctx.fillRect(0,0,w,h);
      }
      // Mark the edge of the survey with a measured scale (10 m ticks).
      ctx.save();
      ctx.translate(sx(-HALF),sz(-HALF));
      const side = HALF*2*zoom;
      ctx.lineWidth = 4; ctx.strokeStyle = '#402e23'; ctx.strokeRect(0,0,side,side);
      ctx.lineWidth = 1; ctx.strokeStyle = '#ffe1a2'; ctx.strokeRect(0,0,side,side);
      for (let i=0; i<4; i++) {
        ctx.beginPath();
        for (let j=0; j<50; j++) {
          ctx.moveTo(j*10*zoom,0); ctx.lineTo(j*10*zoom,j%5?2:5);
        }
        ctx.stroke(); ctx.translate(side,0); ctx.rotate(Math.PI/2);
      }
      ctx.restore();
      const artZoom = survey ? Math.min(1.8,zoom) : zoom;
      const pictures = relief(ctx,sx,sz,artZoom);
      surveyShift(g,ctx,sx,sz,zoom);
      if (!g.interior && (!isDropPoint(selected) || isDropPoint(nav.pin))) drawTrail(g, ctx, sx, sz);
      if (selected) {
        ctx.save(); ctx.strokeStyle = '#ffe4ae'; ctx.lineWidth = 2; ctx.beginPath();
        ctx.arc(sx(selected.x), sz(selected.z), 18, 0, TAU); ctx.stroke(); ctx.restore();
      }
      // ---- lay it out
      fixedUi();
      tags.length = 0; heads.length = 0; taken.length = 0;
      for (const v of fixed) taken.push(v);
      const all = gather();
      // Keep the dashed walk legible where it crosses a district name.
      // Sample in screen space, clipping off-screen detours first.
      if (!g.interior && nav.trail && zoom>1) {
        const points=nav.trail.points;
        for (let i=1;i<points.length;i++) {
          const a=points[i-1], b=points[i];
          const n=Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)*zoom/16);
          for (let j=0;j<n;j++) {
            const x=sx(a.x+(b.x-a.x)*j/n), y=sz(a.z+(b.z-a.z)*j/n);
            if (x>=0 && x<=w && y>=0 && y<=h) taken.push(x,y,16,10);
          }
        }
      }
      const you = g.interior ? null : { x: sx(p.x), y: sz(p.z) };
      // Reserve the full sweep of the two eastern crane jibs. The compact
      // silhouette boxes are still appropriate for narrower structures.

      if (pictures.length) for (const name of ['L2','L5']) {
        const q=anchors?.[name], k=artZoom*.81;
        if (q) taken.push(sx(q.x)+5*k,sz(q.z)-30*k,78*k,78*k);
      }
      // Prefer clear ground in the visible part of the district.
      for (const b of BANDS) {
        const vx0 = Math.max(4, sx(b.x0)), vx1 = Math.min(w - 4, sx(b.x1)), vy0 = Math.max(4, sz(b.z0)), vy1 = Math.min(h - 4, sz(b.z1));
        const name = b.name.replace(/^The /, ''), lv = `LV ${b.lo}–${b.hi}`;
        const sp1 = zoom < 1.2 ? .005 : .035;
        const fs = clamp(9.5 + zoom * 5.4, 12, 23), fs2 = clamp(fs * .72, 11, 14);
        const lines = measure(name, fs, 700, sp1,true) > vx1 - vx0 - 2 ? name.split(' ') : [name];
        const max = Math.max(...lines.map(l => measure(l, fs, 700, sp1,true)));
        const size = Math.max(11, Math.min(fs, (vx1-vx0-2) * fs / max));
        const tw = Math.max(...lines.map(l => measure(l, size, 700, sp1,true)), measure(lv,fs2,800,.06));
        const th = size * lines.length * 1.07 + fs2 * 1.22;
        if (vx1 - vx0 < 36 || vy1 - vy0 < 14) continue;
        const fits = vx1 - vx0 >= tw - 2 && vy1 - vy0 >= th;
        const mx = (vx0 + vx1) / 2, my = (vy0 + vy1) / 2;
        let bestX = 0, bestY = 0, bestScore = Infinity;
        if (fits) for (const fy of [0, -1, 1, -2, 2, -3, 3, -4, 4]) for (const fx of [0, -1, 1]) {
          const x = clamp(mx + fx * tw * .4, vx0 + tw / 2, vx1 - tw / 2), y = clamp(my + fy * th * .46, vy0 + th / 2 + 1, vy1 - th / 2 - 1);
          if (hits(x, y, tw, th, taken)) continue;
          let score = Math.abs(fy) * .18 + Math.abs(fx) * .4;
          if (hits(x,y,tw,th,pictures)) score += 2.6;
          for (const sp of spots) if (Math.abs(sp.x - x) < tw / 2 + sp.r - 2 && Math.abs(sp.y - y) < th / 2 + sp.r) score += sp.kind === 'folk' ? .6 : 3;
          if (you && Math.abs(you.x - x) < tw / 2 + 12 && Math.abs(you.y - y) < th / 2 + 12) score += 4;
          if (score < bestScore) { bestScore = score; bestX = x; bestY = y; }
        }
        if (bestScore >= 2.55) {
          // In a palm-sized survey the district wins over its level line.
          // Its full range is still available in the index and legend.
          if (zoom<1.4) {
            const serif = measure(name,11,700,0,true) <= vx1-vx0+7;
            const tw=measure(name,11,700,0,serif);
            for (let y=vy1-10;y>vy0+7;y-=3) {
              if (tw>vx1-vx0+7 || !clear(mx,y,tw,14) || hits(mx,y,tw,14,pictures) ||
                spots.some(sp=>Math.abs(sp.x-mx)<tw/2+sp.r && Math.abs(sp.y-y)<sp.r+6)) continue;
              place(name,()=>[[mx,y]],11,'#37281b',700,0,serif); break;
            }
          }
          continue;
        }
        taken.push(bestX, bestY, tw, th + 4);
        lines.forEach((s,i) => heads.push({ s, x: bestX, y: bestY - th / 2 + size * (i+.5)*1.07, size, col: '#fff5d8', weight: 700, spacing: sp1, halo: true, serif:true }));
        heads.push({ s: lv, x: bestX, y: bestY + th/2 - fs2*.6, size: fs2, col: '#fff1ca', weight: 800, spacing: .06, halo: true });
      }
      // the town's name: along its north wall, or outside it
      const ts = clamp(11 + zoom * 6.2, 13, 27), tcx = sx((TOWN.x0 + TOWN.x1) / 2);
      // the markers keep names off them
      for (const sp of spots) { const d = sp.r * 2 + (sp.n > 1 ? 8 : 2); taken.push(sp.x, sp.y, d, d); }
      if (you) taken.push(you.x, you.y, 26, 26);
      const townNames: Array<[number,number]> = [[tcx,sz(TOWN.z0)-ts*.76],[tcx,sz(TOWN.z1)-ts*.7],[tcx,sz(TOWN.z1)+ts]];
      if (!place('Brasswick',()=>townNames,ts,'#ffde97',700,.04,true) && zoom<1.2) {
        place('Brasswick',tw=>[[sx(0)-tw/2,sz(TOWN.z0)-20],[tcx-16,sz(TOWN.z1)+6]],12,'#ffde97',700,0,true);
      }
      if (survey && zoom>2.6) place('East Gate',()=>[[sx(7),sz(14)],[sx(7),sz(-12)]],13,'#37281b',800,.04);
      for (const v of pictures) taken.push(v);
      // names in order of weight: the objective and the lit posts, the great places, the rest
      const nameOf = (sp: Spot) => (sp.n > 1 && sp.lvl < 2 && sp.kind !== 'post' ? '' : sp.label);
      const focused = cv.matches(':focus-visible');
      if (you) for (const sp of spots) if (sp.id === 'quest_target' && sp.label) nameGoal(sp, focused);
      if (!isDropPoint(selected)) for (const sp of spots) if (sp.id==='cratefall') place(sp.label,around(sp,13),13,'#ffd292',800,.025);
      if (zoom > 1.5 && !survey && !routeView) for (const sp of spots) if (sp.kind === 'post') place(sp.id==='town'?'TOWN MAST':sp.label.toUpperCase(), around(sp, 11.5), 11.5, sp.col, 800, 0.06);
      if (zoom > 1.05 && !illustrated()) for (const sp of spots) if (sp.kind === 'poi' && sp.lvl === 2 && sp.id !== 'quest_target' && sp.id !== 'cratefall' && sp.label && (zoom>2 || sp.icon!=='lock')) place(nameOf(sp), around(sp, 13), 13, sp.col, 750, .025);
      if (zoom > 1.5 && !illustrated()) for (const sp of spots) if (sp.kind === 'poi' && sp.lvl === 1 && nameOf(sp) && (zoom>2 || sp.icon!=='lock')) place(nameOf(sp), around(sp, 13), 13, sp.col, 750, .025);
      const ps = clamp(9 + zoom * 2.1, 11, 15);
      const named = new Set<string>();
      for (const poi of all) named.add(poi.label.toLowerCase());
      for (const d of dests()) named.add(d.name.toLowerCase());
      for (const k in PADS) {
        if (k === 'paddock' && zoom < 2) continue;
        if (named.has(PADS[k].name.toLowerCase())) continue; // a live marker already carries this name
        const r = PADS[k], x = sx((r.x0 + r.x1) / 2), y = sz((r.z0 + r.z1) / 2), half = (r.z1 - r.z0) * zoom / 2;
        const short = k==='range'?'Range':k==='paddock'?'Paddock':r.name.split(' ')[0];
        const title = zoom < 1.17 || k==='paddock' && zoom<3 ? short : r.name;
        const words = (r.x1 - r.x0) * zoom < title.length * ps * .5 && zoom>1 ? title.split(' ') : [title];
        const dy = Math.min(half * 0.6, ps * 1.6 * words.length);
        const mid = clamp(x,measure(title,ps,800,.025)/2+4,w-measure(title,ps,800,.025)/2-4);
        if (Math.abs(mid-x) >= ps*2 || y<0 || y>h) continue;
        if (!stack(words, [[mid, y+half*.55+ps*.45], [mid, y+half+ps], [mid, y-dy], [mid,y+half+ps*1.6]], ps, '#37281b', 800, .025)) {
          stack([short],[[x,y+half*.56],[x+half,y-ps],[x-half,y-ps],[x,y-half-ps*1.3],[x,y+half+ps]],11,'#37281b',800,.015);
        }
      }
      if (zoom > 1.6) {
        const stage = g.state.flag('shift_crack');
        const condition = stage>=5 ? 'BRACED' : stage>=4 ? 'JACKED' : stage>0 ? 'FRACTURED' : '';
        place('NORTH FACE' + (condition ? ' · ' + condition : ''), () => [[sx(FACE_X), sz(-HALF+29)]], ps, '#fae8c4', 800, .05);
      }
      place('The Rock', () => [[sx(ROCK.x), sz(ROCK.z)], [sx(ROCK.x), sz(ROCK.z) - 18], [sx(ROCK.x), sz(ROCK.z) + 18]], ps+2, '#37281b', 700, .04, true);
      place('Mirror Lake', () => [[sx(LAKE.x), sz(LAKE.z)], [sx(LAKE.x), sz(LAKE.z) - 16], [sx(LAKE.x), sz(LAKE.z) + 16]], ps+1, '#d8fbff', 700, .065);
      if (zoom > 1.6) { place('SAFE', () => [[sx(-125), sz(-232)]], ps, 'rgba(184,255,214,0.85)', 800, 0.3); place('HOSTILE', () => [[sx(130), sz(-232)]], ps, 'rgba(255,150,120,0.9)', 800, 0.3); }
      if (zoom > 2.2 && !illustrated()) for (const sp of spots) if (sp.lvl === 0 && sp.n === 1 && sp.label) place(sp.label.toUpperCase(), around(sp, 11), 11, sp.kind === 'folk' ? '#d5dcff' : '#e9dfcf', 800, 0.06);
      // ---- draw it: the ground's marks, the markers from the least up, the names, you, the bands' names
      for (const poi of all) {
        if (!poi.r) continue;
        const at = eased(poi), x = sx(at.x), y = sz(at.z), r = poi.r * zoom, col = poi.color ?? '#ffcf3a';
        if (x + r < 0 || y + r < 0 || x - r > w || y - r > h) continue;
        ctx.beginPath(); ctx.arc(x, y, r, 0, TAU);
        ctx.globalAlpha = 0.16; ctx.fillStyle = col; ctx.fill();
        ctx.globalAlpha = 0.95; ctx.setLineDash([7, 5]); ctx.lineDashOffset = calm() ? 0 : -t * 8; ctx.lineWidth = 2; ctx.strokeStyle = col; ctx.stroke();
        ctx.setLineDash([]); ctx.lineDashOffset = 0; ctx.globalAlpha = 1;
      }
      if (!g.interior && !illustrated() && !routeView) for (const m of g.mobs.list) {
        if (!m.alive || !m.rig.root.visible) continue;
        const x = sx(m.pos.x), y = sz(m.pos.z), big = m.cls === 'elite' || m.cls === 'boss';
        ctx.beginPath(); ctx.arc(x, y, big ? 5 : 3, 0, TAU);
        ctx.fillStyle = m.aggro ? '#ff4a2a' : 'rgba(255,110,80,0.6)'; ctx.fill();
        if (big) { ctx.lineWidth = 1.6; ctx.strokeStyle = '#ffcf5a'; ctx.stroke(); }
      }
      for (let i = spots.length - 1; i >= 0; i--) drawSpot(spots[i]);
      for (const tg of tags) ink(tg);
      // you
      if (you) {
        ctx.beginPath(); ctx.arc(you.x,you.y,13,0,TAU);
        ctx.fillStyle = '#126260'; ctx.fill(); ctx.strokeStyle = '#fff4d7'; ctx.lineWidth = 2; ctx.stroke();
        const pr = 14 + (calm() ? .3 : t * 0.9 % 1) * 18;
        ctx.beginPath(); ctx.arc(you.x, you.y, pr, 0, TAU); ctx.lineWidth = 2; ctx.strokeStyle = `rgba(94,240,255,${calm() ? .5 : (1 - (t * 0.9 % 1)) * 0.7})`; ctx.stroke();
        ZoneMap.arrow(ctx, you.x, you.y, g.player.yaw, 11);
      }
      for (const tg of heads) ink(tg);
      if (focused) {
        ctx.save(); ctx.translate(w/2,h/2);
        for (const weight of [4,2]) {
          ctx.beginPath(); ctx.lineWidth=weight; ctx.strokeStyle=weight===4?'#271b17':'#ffdc71';
          for (let i=0;i<4;i++) { ctx.moveTo(7,0); ctx.lineTo(15,0); ctx.rotate(Math.PI/2); }
          ctx.stroke();
        }
        ctx.restore();
      }
      if (bandsVisible()) {
        ctx.fillStyle='#102626e8'; ctx.fillRect(0,0,w,53); ctx.fillRect(0,h-55,w,55);
        ctx.fillStyle='#ebc486c7'; ctx.fillRect(0,52,w,1); ctx.fillRect(0,h-55,w,1);
      }
      compass(ctx,w-30,cv.classList.contains('tall-zone')?27:32);
    };
    const siteDetail = (id: string): string | undefined => {
      const st = g.state, pb = st.d.pbs[id==='range_rush'?'range':id];
      const facilities: Record<string,string> = {
        npc_tinker: 'Tools and equipment upgrades', npc_stable: 'Stables · Riding supplies',
        npc_weapons: 'Compare weapons and try them on', board: 'Local bounties and rewards', trophies: 'Trophy collection',
        range: 'Practice dummies and target lanes', physics: 'Puzzles and machinery',
        gate_e: 'Blast wall · Crate Fields beyond', gate_n: 'North road to the training yards',
        gate_s: 'South road to the paddock', gate_w: 'West road to the Rock',
        rock: st.found('vista_rock') ? 'Lookout visited · North trail' : 'Follow the boardwalk and sit at the lookout',
        rock_lookout: 'Lookout bench · Vista found',
        rock_cave: 'Squeeze cave · Entrance at the foot of the Rock',
        hover: st.d.pbs.hover_score ? 'Best trick session · '+st.d.pbs.hover_score+' points' : 'Trick session · No score yet',
      };
      if (facilities[id]) return facilities[id];
      if (['movers','grapple','climb','range_rush','riding'].includes(id)) return pb ? 'Best time · '+fmtTime(pb) : 'Timed course · No finish yet';
      const job = QUEST_BY_ID['q_' + id];
      if (job && ['vault','gauntlet','workings','locks','titan'].includes(id)) {
        const status = g.quests.status(job.id);
        if (status === 'done') return 'Job complete · Level '+job.level;
        if (status === 'ready') return 'Report to ' + g.npcName(job.turnIn ?? job.giver);
        if (status === 'active') {
          const progress = g.quests.progress(job);
          return job.objectives.find((o,i) => progress[i] < o.n)?.text;
        }
        return 'Level '+job.level+' · See '+g.npcName(job.giver);
      }
      if (id.startsWith('npc_')) {
        const who = id.slice(4);
        const turn = QUESTS.find(q=>(q.turnIn ?? q.giver)===who && g.quests.status(q.id)==='ready');
        if (turn) return 'Hand in · '+turn.name;
        const jobs = QUESTS.filter(q=>q.giver===who && g.quests.status(q.id)!=='done');
        const next = jobs.find(q=>g.quests.status(q.id)==='available');
        return next ? 'Available · '+next.name : jobs.length ? jobs.length+' jobs left' : 'All jobs finished';
      }
      return undefined;
    };
    const card = (place: Destination | null, id = '') => {
      selected = place;
      if (place) follow = false;
      host.body.querySelector('.atlas-card')?.remove(); fixedAt = -1;
      if (!place) return;
      const { x, z, label } = place, b = bandAt(x,z);
      const post = OUTPOSTS.find(o => Math.hypot(x - o.x, z - o.z) < o.safe);
      const gate = BAND_GATES.find(o => Math.hypot(x-o.x,z-o.z) < 3);
      const sealed = gate && !g.state.flag('gate_' + gate.id) && !(gate.lock === 'level10' && g.state.d.level >= 10);
      const name = inTown(x,z) ? 'Brasswick' : b ? b.name + ' · Lv ' + b.lo + '–' + b.hi : 'Western courses';
      const jobs = post ? QUESTS.filter(q => q.giver === post.giver && g.quests.status(q.id) !== 'done').length : 0;
      const here = siteDetail(id);
      const square = inTown(x,z) && g.state.flag('shift_chapter') ?
        (g.state.flag('shift_party') ? 'Lantern festival · ' : 'Town square · ') + g.state.flag('shift_chapter') + ' / 13 pennants' : '';
      const lock = router.nextHop(p.x,p.z,x,z).path?.find(o => o.lock)?.lock;
      const details = sealed ? gateRule(gate.id) : lock ? gateRule(lock) : here ??
        (post ? `${jobs} ${jobs===1?'job':'jobs'} left · Signal post and supplies` : square || 'Mark the walking route');
      const wrap = document.createElement('div'); wrap.className = 'atlas-card';
      wrap.innerHTML = `<canvas width="120" height="120"></canvas><div class="grow"><small></small><b></b><span></span></div>
        <div class="pn-btn sm pri" data-a="pin">Route</div><div class="pn-rb" data-a="clear-card" aria-label="Dismiss">${icon('close',16)}</div>`;
      wrap.querySelector('small')!.textContent = name; wrap.querySelector('b')!.textContent = label;
      wrap.querySelector('span')!.textContent = details;
      const c = wrap.querySelector('canvas')!.getContext('2d')!;
      const sheet = atlasPlate(g), rate = sheet.width/(HALF*2), side = 68*rate;
      c.fillStyle = '#152729'; c.fillRect(0,0,120,120);
      c.drawImage(sheet, (x+HALF)*rate-side/2,(z+HALF)*rate-side/2,side,side,0,0,120,120);
      surveyShift(g,c,a=>60+(a-x)*120/68,a=>60+(a-z)*120/68,120/68);
      c.fillStyle = '#fff2bd'; c.strokeStyle = '#342315'; c.lineWidth = 4;
      c.beginPath(); c.arc(60,60,8,0,TAU); c.fill(); c.stroke();
      accessible(wrap); host.body.appendChild(wrap);
    };
    const frameDrop = () => {
      if (!isDropPoint(selected) || !w) return;
      // Reserve space for the open detail ticket and keep both the
      // delivery and the player in view, even at the edge of the paper.
      const wide = cv.classList.contains('wide-zone');
      const tall = cv.classList.contains('tall-zone'), short = h < 305 && w > h;
      const left = short ? Math.min(w-136,252) : wide ? 94 : 41;
      const right = wide || short ? 82 : 41;
      const top = tall ? 131 : wide || short ? 48 : 87;
      const bottom = (host.body.querySelector<HTMLElement>('.atlas-card')?.offsetHeight ?? 72) + 43;
      const dx = Math.abs(p.x-selected.x), dz = Math.abs(p.z-selected.z);
      zoom = clamp(Math.min(4.75,(w-left-right)/Math.max(1,dx),(h-top-bottom)/Math.max(1,dz)),minZoom,7);
      cx=(p.x+selected.x)/2+(right-left)/(2*zoom);
      cz=(p.z+selected.z)/2+(bottom-top)/(2*zoom);
      limit();
      // The zoom controls move above the illustration on portrait phones.
      // Keep both symbols below them, giving the chest priority at full extent.
      const shift = (you:number, chest:number, from:number, to:number) => {
        const edge = you < chest ? from : to;
        const move = you < chest ? Math.min(0,you-edge) : Math.max(0,you-edge);
        return (chest-clamp(chest-move,from,to))/zoom;
      };
      cx += shift(sx(p.x),sx(selected.x),left,w-right);
      cz += shift(sz(p.z),sz(selected.z),top,h-bottom);
    };
    const updateDrop = () => {
      if (!ticket) return;
      const e = liveDrop(g);
      if (isDropPoint(selected) && selected.delivery !== deliveryKey(e)) card(null);
      // Restore framing only if the player stayed in the route view.
      const following = isDropPoint(nav.trail?.goal ?? null);
      if (routeView && followingDrop && !following && nav.trail) focusRoute();
      followingDrop = following;
      if (!e) { if (!ticket.hidden) ticket.hidden = true; ticketSig = ''; return; }
      const pinned = isDropPoint(nav.pin) && nav.pin.delivery === deliveryKey(e);
      const inspecting = isDropPoint(selected);
      const hint = dropHint(e), sig = [e.serial,e.phase,hint,pinned,inspecting].join('/');
      if (sig === ticketSig) return;
      ticketSig = sig;
      ticket.hidden = false;
      ticket.querySelector('b')!.textContent = dropName(e);
      ticket.querySelector('small')!.textContent = e.band.name;
      ticket.querySelector('time')!.textContent = dropTime(e);
      ticket.setAttribute('aria-label','Show '+dropName(e)+' in '+e.band.name+'. '+hint);
      ticket.setAttribute('aria-pressed', String(inspecting));
      if (inspecting) {
        const c=host.body.querySelector<HTMLElement>('.atlas-card')!;
        c.classList.add('delivery');
        c.querySelector('span')!.textContent=hint;
        const action=c.querySelector<HTMLElement>('[data-a=pin]')!;
        action.textContent=pinned?'Resume':'Route';
        action.setAttribute('aria-label',pinned?'Resume previous route':'Route to '+dropName(e));
      }
    };
    const showDrop = () => {
      const e = liveDrop(g);
      if (!e) return;
      host.body.querySelector('.atlas-jumps')?.remove();
      if (travel || legend) { travel=legend=false; render(); }
      changeView(true); survey=true;
      card(dropPoint(e,nav.pin));
      ticketSig=''; updateDrop(); frameDrop(); draw();
    };
    const updateRoute = () => {
      const t = nav.trail;
      const label = t?.goal.label || (t ? 'Objective' : '');
      const rise = Math.round(t?.rise ?? 0);
      const turn = t && w>=600 && t.next.label!==label && t.next.label!=='Path' && view==='zone' && !t.blocked ? t.next.label : '';
      const caption = t ? `${Math.round(t.distance)} m${rise ? ' · ↑ '+rise+' m' : ''}${turn ? ' · via '+turn : ''}` : '';
      const detail = t ? (t.blocked || (view === 'floor' ? t.next.label : label)) : '';
      const sig = [!!nav.pin, caption, detail, view, routeView, label].join('/');
      if (sig === routeSig) return;
      routeSig = sig; fixedAt = -1;
      const el = sheet.querySelector<HTMLElement>('.atlas-route');
      if (!el) return;
      el.hidden = !t || view === 'zone' && !!g.interior;
      el.querySelector('b')!.textContent = detail;
      el.querySelector('small')!.textContent = caption;
      el.classList.toggle('sealed', !!t?.blocked);
      el.classList.toggle('focused',routeView);
      const focus = el.querySelector<HTMLElement>('[data-a=focus]');
      if (focus) {
        const action = routeView ? 'Whole zone' : 'Show route';
        focus.setAttribute('aria-label',action+'. '+label+'. '+detail+' '+caption);
        focus.title = action;
        focus.querySelector('em')!.innerHTML = icon(routeView ? 'map':'flag',16)+action;
        if (t?.blocked) el.querySelector('small')!.textContent=label+' · '+caption.replaceAll(' m','\u00a0m');
      }
      el.querySelector<HTMLElement>('[data-a=unpin]')!.hidden = !nav.pin;
    };
    /** A tap on a marker: a post is chosen; markers gathered into one open out (a closer zoom, or their names). */
    const tapSpot = (px: number, py: number) => {
      let best: Spot | null = null, bd = 1e9;
      for (const sp of spots) { const dd = Math.hypot(sp.x - px, sp.y - py); if (dd < Math.max(sp.r + 10, 24) && dd < bd) { bd = dd; best = sp; } }
      if (view !== 'zone' || g.interior || travel || legend || bandsVisible() && (py<53 || py>h-55)) return;
      const target = (px: number, py: number) => ({ x: cx + (px - w/2) / zoom, z: cz + (py - h/2) / zoom });
      if (!best) {
        const loc = target(px,py);
        if (Math.max(Math.abs(loc.x),Math.abs(loc.z)) > HALF) { card(null); return; }
        const padId = Object.keys(PADS).find(k=>{
          const a=PADS[k];
          return loc.x>=a.x0 && loc.x<=a.x1 && loc.z>=a.z0 && loc.z<=a.z1;
        });
        // In the illustrated local view an activity is a sign for the start.
        // The full survey and close view remain precise coordinate pickers.
        const pad = padId ? PADS[padId] : null;
        if (survey && padId) {
          const start = [...zm.pois()].find(o=>o.id===padId);
          if (start) { card({x:start.x,z:start.z,label:start.label},start.id); return; }
        }
        const title = pad?.name ?? (inTown(loc.x, loc.z) ? 'Brasswick' : bandAt(loc.x, loc.z)?.name ?? 'Map pin');
        card({ ...loc, label: title }); return;
      }
      g.sfx('ui_click');
      const choose = (s: Spot) => {
        if (s.id === 'cratefall') showDrop();
        else if (s.kind === 'post' || s.kind === 'dark') pick(s.id);
        else card({ ...(s.goal ?? target(s.x,s.y)), label: s.label }, s.siteId ?? s.id);
      };
      if (best.n > 1) {
        if (zoom < 6.4) {
          const loc = best.goal ?? target(best.x,best.y);
          changeView(); cx = loc.x; cz = loc.z; zoom = Math.min(7, zoom*2.2); limit();
        } else {
          const group = [best,...(best.others ?? [])];
          void host.choose('Choose a stop', 'See details or mark a walking route.',
            group.map((s,i)=>({ title: esc(s.label || 'Unknown signal post'), id: String(i+1) }))).then(index => {
            if (index !== null) choose(group[Number(index)-1]);
          });
        }
      } else choose(best);
    };
    const where = () => {
      if (g.interior) return g.hud.placeName;
      if (inTown(p.x, p.z)) return 'Brasswick';
      const b = bandAt(p.x, p.z);
      return b ? `${b.name} · Lv ${b.lo}-${b.hi}` : g.zoneName || 'The Proving Yard';
    };
    /** the tracked quest and its next step; tapping it opens the quest log */
    const questChip = () => {
      const q = g.quests.active()[0];
      if (!q) return '';
      const p = g.quests.progress(q), ready = g.quests.status(q.id) === 'ready';
      const i = q.objectives.findIndex((o, k) => p[k] < o.n), o = q.objectives[i];
      const next = ready ? `Return to ${g.npcName(q.turnIn ?? q.giver)}` : o ? `${o.text}${o.n > 1 ? ` ${p[i]}/${o.n}` : ''}` : '';
      return `<div class="pn-mapq" data-a="quest"><i class="qm">${icon(ready ? 'check' : 'star', 14, 2.6)}</i><div class="grow"><b>${q.name}</b><small>${next}</small></div></div>`;
    };
    let questSig = '';
    const locate = (id:string) => {
      host.body.querySelector('.atlas-jumps')?.remove();
      const a = areas.find(v=>v.id===id);
      if (!a || view!=='zone') return;
      if (legend || travel) { legend = travel = false; render(); }
      card(null); changeView(); selectArea(id);
      cx = a.x; cz = a.z;
      zoom = id==='all' ? minZoom : Math.max(id==='west'?minZoom:minZoom*1.45,Math.min((w-55)/a.width,(h-48)/a.height));
      if (id==='west') survey = true;
      limit(); draw(); g.sfx('ui_click');
    };
    const render = () => {
      tabs(); routeView = false; survey = opening; selected = null; fixedAt = -1; routeSig = ''; pts.clear(); tapAt = null;
      if (view === 'world') { host.body.innerHTML = freightAtlas(g, line); accessible(rail); accessible(host.body); return; }
      questSig = JSON.stringify(g.state.d.quests) + (g.state.d.track ?? '');
      host.body.innerHTML = `<canvas class="pn-mapcv ${view === 'floor'?'floor':''}"></canvas>
        <div class="atlas-route" hidden>
        <div class="grow" ${view==='zone'?'data-a="focus" title="Show walking route"':''}>
          ${view==='zone'?`<em>${icon('flag',16)}Show route</em>`:''}<b></b><small></small>
        </div><div class="pn-rb" data-a="unpin" aria-label="Clear pin">${icon('close',15)}</div></div>
        ${view === 'floor' ? `<div class="floor-head"><div class="floor-name"></div><button data-a="floor-view">${overviewFloor ? 'This room' : 'All rooms'}</button></div>` : '<div class="pn-maploc"></div>'}
        <div class="pn-mapbtns">${view==='zone'?`<div class="pn-rb atlas-overview" data-a="overview" title="Whole zone" aria-label="Whole zone">${icon('recenter',21)}</div>`:''}<div class="pn-rb" data-a="zin" aria-label="Zoom in"><span>+</span></div><div class="pn-rb" data-a="zout" aria-label="Zoom out"><span>−</span></div><div class="pn-rb cy" data-a="me" aria-label="Centre on me">${icon('target', 20)}</div></div>
        <div class="pn-mapleg"><div class="pn-btn sm" data-a="legend">${icon('map', 16)}Legend</div>${hasNet ? `<div class="pn-btn sm${travel ? ' on' : ''}" data-a="travel" title="Signal posts: fast travel">${icon('bolt', 16)}Travel</div>` : `<div class="pn-btn sm" data-a="town" title="Return to the town square">${icon('dash', 16)}Brasswick</div>`}</div>
        <div class="pn-travel bev${travel ? ' on' : ''}">${hasNet ? travelHtml() : ''}</div>
        ${view === 'zone' ? questChip() : ''}
        <div class="pn-legend bev${legend ? ' on' : ''}" data-a="legend"><h4>Legend</h4><div class="lg">
          <div><i class="you"></i>You</div><div><i class="obj">${icon('star', 12, 2.4)}</i>Quest objective</div><div><i class="dot q"></i>Place of interest</div><div><i class="post">${icon('bolt', 11, 2.6)}</i>Select a post to travel</div><div><i class="area"></i>Objective area</div><div><i class="many"><b>3</b></i>Select to expand</div><div><i class="dot a"></i>Adventurer</div><div><i class="dot r"></i>Robot</div><div><i class="dot e"></i>Elite or boss</div>
          <div><i class="ln road"></i>Road</div><div><i class="ln trail"></i>Trail</div><div><i class="ln track"></i>Riding track</div><div><i class="bx"></i>Western course</div><div><i class="wall"></i>Blast wall</div></div>
          <div class="lb">${BANDS.map((b) => `<div><i style="background:${BAND_TINT[b.id]}"></i><span>${b.name}</span><em>Lv ${b.lo}-${b.hi}</em></div>`).join('')}</div></div>`;
      cv = host.body.querySelector('canvas')!; ctx = cv.getContext('2d')!;
      cv.ariaLabel = view==='floor' ? floorInfo(g)?.name || 'Indoor map' : g.interior ? 'Zone map' :
        'Zone map. Arrow keys pan, plus and minus zoom, Enter selects the centre. Use the index for named stops.';
      if (view==='zone' && !g.interior) cv.tabIndex=0;
      accessible(rail); accessible(host.body);
      locEl = host.body.querySelector(view === 'floor' ? '.floor-name' : '.pn-maploc'); lastLoc = '';
      w = 0; h = 0;
      cv.addEventListener('pointerdown', (e) => {
        try { cv.setPointerCapture(e.pointerId); } catch { /* ignore */ }
        pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
        tapAt = pts.size === 1 ? { x: e.clientX, y: e.clientY, t: performance.now(), far: false } : null;
        if (pts.size === 2) { const a = [...pts.values()]; pinch = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y); }
      });
      cv.addEventListener('pointermove', (e) => {
        const q = pts.get(e.pointerId);
        if (!q) return;
        if (tapAt && !tapAt.far) {
          if (Math.hypot(e.clientX - tapAt.x, e.clientY - tapAt.y)<=9) return;
          tapAt.far = true;
        }
        const dx = e.clientX - q.x, dy = e.clientY - q.y;
        q.x = e.clientX; q.y = e.clientY;
        if (pts.size >= 2) {
          const a = [...pts.values()], d = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y), r = cv.getBoundingClientRect();
          if (pinch > 0 && d > 0) zoomAt(d / pinch, (a[0].x + a[1].x) / 2 - r.left, (a[0].y + a[1].y) / 2 - r.top);
          pinch = d;
        } else { cx -= dx / zoom; cz -= dy / zoom; changeView(true); limit(); }
      });
      const up = (e: PointerEvent) => { pts.delete(e.pointerId); pinch = 0; };
      cv.addEventListener('pointerup', (e) => {
        // a tap (not a drag) on or beside a marker: a finger's reach, the nearest wins
        const tap = tapAt; tapAt = null;
        up(e);
        if (!tap || tap.far || performance.now() - tap.t > 600) return;
        const r = cv.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top;
        tapSpot(px, py);
      });
      cv.addEventListener('pointercancel', (e) => { tapAt = null; up(e); });
      cv.addEventListener('wheel', (e) => { e.preventDefault(); const r = cv.getBoundingClientRect(); zoomAt(Math.exp(-e.deltaY * 0.0016), e.clientX - r.left, e.clientY - r.top); }, { passive: false });
      fit(); updateDrop(); updateRoute(); if (pendingRoute) focusRoute(); draw();
      if (requestedDrop) {
        const valid = requestedDrop === liveDrop(g); requestedDrop=null;
        if (valid) showDrop();
      }
    };
    // The common panel host delegates pointer releases. Handle keyboard
    // and assistive clicks here, scoped to the lifetime of this atlas.
    const activate = (el: HTMLElement) => {
      const a=el.dataset.a!, v=el.dataset.v ?? '';
      panel.act?.(a,v,el);
      const next = (a==='stop' || a==='drop') ? '.atlas-card [data-a=pin]' : a==='index' && host.body.querySelector('.atlas-jumps') ? '.atlas-jumps header button' : '';
      const replacement = next ? sheet.querySelector<HTMLElement>(next) :
        [...sheet.querySelectorAll<HTMLElement>('.pn-body [data-a],.pn-tabs [data-a]')].find(item=>
          item.offsetWidth && item.dataset.a===a && (item.dataset.v ?? '')===v);
      (replacement ?? (cv?.isConnected ? cv : null))?.focus();
    };
    const accessClick = (event: MouseEvent) => {
      if (event.detail!==0) return;
      const el = (event.target as Element).closest<HTMLElement>('.pn-tabs [data-a],.pn-body [data-a]');
      if (el) activate(el);
    };
    const keys = (e: KeyboardEvent) => {
      if (e.isComposing || e.altKey || e.ctrlKey || e.metaKey || g.panels?.modalOpen) return;
      const current = document.activeElement as HTMLElement | null;
      if (e.key==='Tab') {
        const options = [...sheet.querySelectorAll<HTMLElement>('.pn-tabs [data-a],.pn-body [data-a],.pn-mapcv[tabindex]')]
          .filter(el=>el.offsetWidth && !el.closest('svg'));
        if (!options.length) return;
        const i=current ? options.indexOf(current) : -1;
        e.preventDefault(); e.stopPropagation();
        options[i<0 ? e.shiftKey ? options.length-1 : 0 : (i+(e.shiftKey?-1:1)+options.length)%options.length].focus();
        return;
      }
      if (!current || !sheet.contains(current)) return;
      if (current===cv) {
        if (e.key.startsWith('Arrow')) {
          const step = (e.shiftKey?6:42)/zoom;
          changeView(true);
          cx+=e.key==='ArrowLeft' ? -step : e.key==='ArrowRight' ? step : 0;
          cz+=e.key==='ArrowUp' ? -step : e.key==='ArrowDown' ? step : 0;
          limit(); draw();
        } else if (e.key==='Enter') tapSpot(w/2,h/2);
        else if (['+','=','-'].includes(e.key)) zoomAt(e.key==='-' ? 1/1.5 : 1.5,w/2,h/2);
        else return;
      } else if (current.dataset.a && (e.key==='Enter' || e.key===' ')) {
        if (!e.repeat) activate(current);
      } else return;
      e.preventDefault(); e.stopPropagation();
    };
    window.addEventListener('keydown',keys,true);
    sheet.addEventListener('click',accessClick);
    const panel: View = {
      render,
      update(dt) {
        // the map's own clock never runs backwards: a negative step made the pulsing rings' radii negative and the canvas threw
        if (dt > 0) t += dt;
        if (view === 'world') return;
        if (view === 'floor' && !g.interior) { view = 'zone'; render(); }
        fit(); updateDrop(); updateRoute(); if (pendingRoute) focusRoute();
        if (follow && !g.interior) { cx = p.x; cz = p.z; limit(); }
        draw();
        const floor = view === 'floor' ? floorInfo(g) : null;
        const loc = floor ? `<b>${floor.name} <em>${floor.height}</em></b><span>${floor.hint}</span>` :
          `${icon('map', 14)}<b>${where()}</b><small>${Math.round(p.x)}, ${Math.round(p.z)}</small>`;
        if (loc !== lastLoc && locEl) { lastLoc = loc; locEl.innerHTML = loc; }
        if (travel) {
          const why = blocked();
          if ((why ?? '') + dests().map((d) => (d.unlocked ? 1 : 0) + (d.here ? 2 : 0)).join('') !== travelSig) { const el = host.body.querySelector('.pn-travel'); if (el) { el.innerHTML = travelHtml(); accessible(el); } }
        }
        const qsig = JSON.stringify(g.state.d.quests) + (g.state.d.track ?? '');
        if (view === 'zone' && qsig !== questSig) { questSig = qsig; host.body.querySelector('.pn-mapq')?.remove(); host.body.querySelector('.pn-maploc')?.insertAdjacentHTML('afterend', questChip()); accessible(host.body); fixedAt=-1; }
      },
      dispose() {
        window.removeEventListener('keydown',keys,true);
        sheet.removeEventListener('click',accessClick);
        pts.clear(); host.body.style.removeProperty('--side-room');
      },
      act(a, v) {
        if (a==='drop') { showDrop(); g.sfx('ui_click'); return; }
        if (a==='area' || a==='overview') { locate(a==='area' ? v : 'all'); return; }
        if (a==='focus') {
          if (legend || travel) { legend = travel = false; render(); }
          if (routeView) { locate('all'); return; }
          card(null); focusRoute(); updateRoute(); draw(); g.sfx('ui_click'); return;
        }
        if (a==='directory') {
          stops = v==='stops';
          for (const nav of sheet.querySelectorAll<HTMLElement>('.atlas-index, .atlas-jumps')) directory(nav);
          g.sfx('ui_tab'); return;
        }
        if (a==='stop') {
          const place = [...zm.pois()].find(p=>p.id===v);
          if (!place || g.interior) return;
          host.body.querySelector('.atlas-jumps')?.remove();
          if (travel || legend) { travel=legend=false; render(); }
          changeView(); cx=place.x; cz=place.z; zoom=Math.max(4.5,w/140); limit();
          card({x:place.x,z:place.z,label:stopLabel(place)},v); draw(); g.sfx('ui_click'); return;
        }
        if (a==='index') {
          const existing=host.body.querySelector('.atlas-jumps');
          if (existing) { existing.remove(); return; }
          card(null);
          const dir = document.createElement('nav');
          dir.className='atlas-jumps';
          dir.ariaLabel='Atlas index'; directory(dir);
          host.body.appendChild(dir); g.sfx('ui_click');
          return;
        }
        if (a === 'floor-view') { overviewFloor = !overviewFloor; render(); g.sfx('ui_click'); return; }
        if (a==='tab' && view==='zone' && v==='zone') { locate('all'); return; }
        if (a === 'tab' || a === 'zone') {
          view = a === 'zone' ? 'zone' : v; pendingRoute = false;
          follow = travel = legend = false; render(); return;
        }
        if (a === 'line') { line = Number(v); g.sfx('ui_tab'); render(); return; }
        if (a === 'trace') {
          if (g.interior) { void host.notice('Return to the surface', 'Shipments leave from outdoor freight posts.'); return; }
          scheduleRoute(); traceShipment(g,line); view = 'zone'; follow = false; g.sfx('ui_click'); render(); return;
        }
        if (a === 'pin' && selected) {
          let target: Destination | null = selected;
          if (isDropPoint(selected)) {
            const e = liveDrop(g);
            if (!e || selected.delivery !== deliveryKey(e)) { card(null); return; }
            target = isDropPoint(nav.pin) ? nav.pin.resume : dropPoint(e, nav.pin);
          }
          scheduleRoute(); pin(g,target); card(null); g.sfx('ui_click'); return;
        }
        if (a === 'unpin') {
          const reset = routeView;
          pin(g,isDropPoint(nav.pin) ? nav.pin.resume : null); pendingRoute=routeView=false;
          if (reset) locate('all'); else g.sfx('ui_click');
          return;
        }
        if (a === 'clear-card') { card(null); return; }
        if (a === 'zout' && zoom <= minZoom + .01) { view = 'world'; render(); return; }
        if (a === 'zin' || a === 'zout') {
          // Near a map edge the constrained centre is not the player.
          // Keep the chosen subject in view through successive button taps.
          const focus = selected ?? (follow ? p : null), factor = a === 'zin' ? 1.5 : 1 / 1.5;
          if (focus) { survey=false; selectArea(''); cx = focus.x; cz = focus.z; zoom *= factor; limit(); }
          else zoomAt(factor, w / 2, h / 2);
        }
        else if (a === 'me') { card(null); changeView(); follow = true; cx = p.x; cz = p.z; zoom = Math.max(zoom, 4.2, Math.max(w, h) / 230); limit(); g.sfx('ui_click'); }
        else if (a === 'quest') host.open('quests', null, true);
        else if (a === 'town') {
          // the zone's one fast travel: the same way home Settings offers, here where travel belongs
          const why = g.returnBlocked();
          if (why) { void host.notice('Not from here', why); return; }
          void host.confirm('Return to Brasswick?<small>You will be taken to the town square. Anything you are in the middle of out there is abandoned.</small>', 'Return', 'Stay')
            .then((ok) => { if (ok && !g.returnBlocked()) { host.close(true); void g.returnToTown(); } });
        }
        else if (a === 'legend' || a === 'travel') {
          card(null);
          // one card at a time over the chart
          if (a === 'legend') { legend = !legend; travel = false; } else { travel = !travel; legend = false; }
          const tv = host.body.querySelector('.pn-travel');
          if (tv && travel) { tv.innerHTML = travelHtml(); accessible(tv); }
          tv?.classList.toggle('on', travel);
          host.body.querySelector('[data-a=travel]')?.classList.toggle('on', travel);
          host.body.querySelector('.pn-legend')?.classList.toggle('on', legend);
          fixedAt = -1;   // the names step out from under the card at once
          g.sfx('ui_click');
        }
        else if (a === 'go') pick(v);
      },
    };
    return panel;
  },
};
