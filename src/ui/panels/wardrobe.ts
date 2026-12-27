import * as THREE from 'three';
import type { Game } from '../../game';
import { CLOCK, clockLevel, repairClock, changeWear, wearing, KEEPSAKES, type Keepsake } from '../../data/economy';
import { Wardrobe } from '../../entities/humanoid/wardrobe';
import { BOW_SHAPE } from '../../entities/humanoid/archery';
import type { HumanoidRig, WeaponId, WeaponModel } from '../../entities/humanoid/types';
import { GU } from '../../gfx/material';
import { icon } from '../icons';
import { btn, pips, scripHtml, type Host, type View } from './common';
import { bindTurnSurface } from './inspection';
import { keepsakeArt, keepsakeColor, keepsakePaints, keepsakePlates } from './keepsakes';
import { paintRevision } from '../../gfx/paint-stream';
import { FittingFrames, poseKey, type Preview } from './fitting-frames';

const STEPS = 24;
export function turnState() { return { step: 0, back: false }; }
type ViewAngle = ReturnType<typeof turnState>;

/** One independent mannequin per game. Render on demand into the existing WebGL context,
 * then leave a static canvas in the sheet. No running animation or live rig per panel. */
const studios = new WeakMap<Game, Studio>();
const W = 384, H = 512;
class Studio {
  private scene = new THREE.Scene();
  private camera = new THREE.OrthographicCamera(-1,1,1,-1,.1,12);
  private rig: HumanoidRig;
  private wardrobe: Wardrobe;
  private models = new Map<WeaponId, WeaponModel>();
  private target = new THREE.WebGLRenderTarget(W,H,{colorSpace:THREE.SRGBColorSpace});
  private pixels = new Uint8Array(W*H*4);
  private frames = new FittingFrames();
  constructor(private game: Game) {
    this.rig = game.human.makeHumanoid(game.human.HERO_LOOK);
    this.wardrobe = new Wardrobe(this.rig);
    this.scene.add(this.rig.root, new THREE.HemisphereLight(0xfff2e4,0xaeb3c5,1.65));
    const key = new THREE.DirectionalLight(0xffe2b4,2.15);
    const rim = new THREE.DirectionalLight(0xacdcff,2.55);
    key.position.set(-3,4,5); rim.position.set(2,2,-3);
    this.scene.add(key,rim);
    this.scene.environment = game.scene.environment;
  }
  draw(canvas: HTMLCanvasElement, o: Preview, view: ViewAngle) {
    const game = this.game, st = game.state, gl = game.renderer.gl;
    const id = o.weapon ?? st.weaponId;
    const gear = { weapon:id, forge:o.forge ?? st.up('forge'), armor:o.armor ?? st.up('armor'),
      boots:o.boots ?? st.up('boots'), hat:o.hat ?? wearing(st) };
    // The neckcloth loads separately from model atlases. Even a surface
    // swap at the same resolution can replace the procedural fallback.
    const cloth = this.rig.materials.reduce((n, mat) => n + (mat.map?.version ?? 0),0);
    const key = poseKey(gear,o,view,paintRevision,GU.uTexA.value?.id ?? -1,cloth);
    if (this.frames.take(canvas,key)) return;
    let w = this.models.get(id);
    if (!w) {
      w = game.human.makeWeaponModel(id) as WeaponModel;
      this.models.set(id,w);
    }
    this.rig.setWeapon(o.close ? null : w);
    this.wardrobe.dress(o.close ? null : w, gear);
    const back = view.back;
    const pose = {
      time:.2, locomotion:'ground' as const, speed:0, moveX:0, moveZ:0, vy:0, landT:9,
      weapon:w.kind, drawn:(!back || o.forge !== undefined) && !o.close, action:null, actionT:0, aimPitch:0,
      lean:0, rollT:0, lookYaw:0, lookPitch:0, climbPhase:0, focusDistance:4,
    };
    const root = this.rig.root;
    // Simulate in a fixed frame. Turning a still must not fling the scarf over Rook's face.
    root.rotation.y = 0;
    root.updateMatrixWorld(true);
    const wind = GU.uWind.value.z;
    try {
      GU.uWind.value.z = 0;
      for (let i=0; i<5; i++) this.rig.update(1/30,pose);
      if (this.rig.lids) this.rig.update(.18,pose);
    } finally { GU.uWind.value.z = wind; }
    const fitting = [o.armor,o.boots,o.forge].filter(t => t !== undefined).length === 1 && !o.weapon;
    const longGun = w.kind === 'rifle' || w.kind === 'crossbow';
    const angle = o.close || back || (fitting && o.forge === undefined) ? .28
      : longGun ? 1.03 : w.kind === 'bow' ? -.65 : .34;
    root.rotation.y = view.step * 2*Math.PI/STEPS - angle;
    root.updateMatrixWorld(true);
    const cam = this.camera;
    let y = .89, half = 1, x = 0;
    if (o.close) {
      y = this.rig.sockets.head.getWorldPosition(new THREE.Vector3()).y - .033;
      half = .53;
    } else if (fitting && o.boots !== undefined) {
      y = .323;
      half = .575;
    } else if (fitting && o.armor !== undefined) {
      y = 1.17;
      half = .61;
    } else if (fitting && o.forge !== undefined) {
      const pivot = longGun
        ? w.object.localToWorld(w.tip.position.clone().add(new THREE.Vector3(0,0,-.18)))
        : w.base.getWorldPosition(new THREE.Vector3());
      y = pivot.y;
      x = pivot.x;
      half = .51;
    } else {
      const height = gear.hat ? 2.06 : 1.82;
      const box = new THREE.Box3(new THREE.Vector3(-.46,-.02,0),new THREE.Vector3(.46,height,0));
      for (const point of [w.tip.position,w.base.position,new THREE.Vector3(0,w.kind === 'spear' ? -1 : -.2,0)]) {
        box.expandByPoint(w.object.localToWorld(point.clone()));
      }
      if (w.kind === 'bow') {
        // The bow's tip socket is the nock. Include both ends of the
        // stave as well, especially the long upper limb on Rook's back.
        const {y,z} = BOW_SHAPE[id as keyof typeof BOW_SHAPE];
        for (const sign of [-1,1]) box.expandByPoint(w.object.localToWorld(new THREE.Vector3(0,sign*(y+.06),z)));
      }
      x = (box.max.x + box.min.x)/2;
      y = (box.max.y + box.min.y)/2;
      half = Math.max(1,(box.max.y-box.min.y)/2+.11,((box.max.x-box.min.x)/2+.1)*H/W);
    }
    cam.left = -half*W/H; cam.right = -cam.left; cam.top = half; cam.bottom = -half;
    cam.position.set(x,y+.36,4); cam.lookAt(x,y,0); cam.updateProjectionMatrix();
    const target = gl.getRenderTarget(), clear = gl.getClearColor(new THREE.Color()), alpha = gl.getClearAlpha();
    const fade = GU.uNearFade.value.clone(), wet = GU.uWet.value;
    try {
      GU.uNearFade.value.set(0,0); GU.uWet.value = 0;
      gl.setRenderTarget(this.target);
      gl.setClearColor(0,0);
      gl.render(this.scene,cam);
      gl.readRenderTargetPixels(this.target,0,0,W,H,this.pixels);
    } finally {
      GU.uNearFade.value.copy(fade); GU.uWet.value = wet;
      gl.setRenderTarget(target);
      gl.setClearColor(clear,alpha);
    }
    this.frames.paint(canvas,key,this.pixels);
  }
}

export function mountRook(div: HTMLElement, game: Game, options: Preview = {}, view = turnState()) {
  mountGroup([{ div, options }], game, view);
}

/** Fittings use one dial. Dragging either model turns the pair together. */
export function mountFitting(el: HTMLDetailsElement, game: Game, view: ViewAngle) {
  const frames = Array.from(el.querySelectorAll<HTMLElement>('.rook-view'), (div, i) => ({
    div, options: { [el.dataset.fitting!]: Number(el.dataset.tier) - 1 + i },
  }));
  mountGroup(frames,game,view);
}

function mountGroup(parts: {div: HTMLElement; options: Preview}[], game: Game, view: ViewAngle) {
  let studio = studios.get(game);
  if (!studio) { studio = new Studio(game); studios.set(game,studio); }
  let frame = 0;
  const repaint = () => {
    frame = 0;
    for (const {canvas,options,turn} of models) {
      if (!canvas.isConnected) continue;
      studio.draw(canvas,options,view);
      turn.setAttribute('aria-label', view.back ? 'Turn Rook to the front' : 'Turn Rook around');
      canvas.setAttribute('aria-valuenow', String(view.step));
      canvas.setAttribute('aria-valuetext', view.step*360/STEPS + ' degrees');
    }
    // Keep the last fitting on the rig for the first draw of the next
    // turn. A linked pair only needs a single wardrobe change per frame.
    if (models.length > 1) models.reverse();
  };
  const seek = (step: number) => {
    view.step = step;
    if (!frame) frame = requestAnimationFrame(repaint);
  };
  const models = parts.map(({div,options}) => {
    const stage = document.createElement('div');
    stage.className = 'rook-stage' + (options.close ? ' portrait' : '');
    const canvas = document.createElement('canvas');
    canvas.width = W; canvas.height = H;
    canvas.tabIndex = 0; canvas.setAttribute('role','slider');
    canvas.setAttribute('aria-label', parts.length > 1 ? 'Turn both fittings' : 'Turn Rook');
    canvas.setAttribute('aria-valuemin','0'); canvas.setAttribute('aria-valuemax',String(STEPS-1));
    bindTurnSurface(canvas, STEPS, () => view.step, seek);
    const turn = document.createElement('button');
    turn.type = 'button'; turn.className = 'rook-turn';
    turn.title = parts.length > 1 ? 'Drag either fitting to turn both' : 'Drag to turn · tap to flip';
    turn.innerHTML = '<span>' + icon('swap',18) + '</span>';
    turn.onclick = () => {
      view.back = !view.back;
      seek(view.back ? STEPS/2 : 0);
      game.sfx('ui_click');
    };
    stage.append(canvas,turn);
    div.replaceChildren(stage);
    return {canvas,options,turn};
  });
  repaint();
}

export function makeWardrobe(host: Host): View {
  const g = host.game, st = g.state;
  const angle = turnState();
  const unlocked = (k: Keepsake) => st.flag(k.flag) > 0;
  let pick = wearing(st) ?? KEEPSAKES.find(unlocked) ?? KEEPSAKES[0];
  let signature = '';
  const current = () => KEEPSAKES.map(k => +unlocked(k)).join('') + ':' + (wearing(st)?.slot ?? 0);
  // Keep the six buttons in place. A change of selection only replaces
  // the fitting and its inscription, preserving focus, scroll and angle.
  const openCase = () => {
    host.setFoot('');
    const list = KEEPSAKES.map(k => `<button type="button" data-a="wear-try" data-v="${k.slot}" style="--trim:${keepsakeColor(k)}">
      ${keepsakeArt(k)}<b>${k.name}</b><span class="wear-state"></span></button>`).join('');
    host.body.innerHTML = `<section class="wear-rack">${keepsakePaints}
      <header class="wear-head"><strong>Gate keepsakes</strong><span>Appearance only</span><b></b></header>
      <div class="wear-studio"><div data-rook></div><small>Drag to turn</small></div>
      <div class="wear-caption" aria-live="polite"></div>
      <div class="wear-actions"></div>
      <div class="wear-list" role="group" aria-label="Try on a keepsake">${list}</div>
    </section>`;
    const rack = host.body.querySelector<HTMLElement>('.wear-rack')!;
    // Panels dispatch pointer gestures, including cancellation on scroll.
    // Native keyboard activation and assistive clicks carry no tap count.
    rack.addEventListener('click', e => {
      const target = (e.target as Element).closest<HTMLElement>('button[data-a]');
      if (target && e.detail === 0) choose(target.dataset.a!, target.dataset.v!);
    });
    return rack;
  };
  const render = () => {
    const rack = host.body.querySelector<HTMLElement>('.wear-rack') ?? openCase();
    const owned = unlocked(pick), worn = wearing(st);
    signature = current();
    rack.style.setProperty('--trim',keepsakeColor(pick));
    rack.querySelector('.wear-head b')!.innerHTML = icon('trophy',16) + `${KEEPSAKES.filter(unlocked).length} / ${KEEPSAKES.length}`;
    rack.querySelectorAll<HTMLButtonElement>('.wear-list button').forEach((b,i) => {
      const k = KEEPSAKES[i], have = unlocked(k);
      const state = k === worn ? 'Wearing' : have ? 'Owned' : 'Locked';
      b.setAttribute('aria-pressed',String(pick === k));
      if (state === b.dataset.state) return;
      b.dataset.state = state;
      b.setAttribute('aria-label',`${k.name} · ${state}`);
      b.querySelector('.wear-state')!.innerHTML = icon(k===worn?'check':have?'trophy':'lock',13) + `<span>${state}</span>`;
    });
    const plate = keepsakePlates[pick.id];
    rack.querySelector('.wear-caption')!.innerHTML = `<strong>${pick.name}</strong>
      <div class="wear-source">${owned ? 'From ' : 'Earn from '}${pick.source}</div>
      <div class="wear-place">${plate.place}</div><p>${pick.detail}<span> ${plate.history}</span></p>`;
    const action = pick === worn ? 'Remove' : 'Equip';
    const fitting = owned
      ? `<button type="button" class="pn-btn pri" data-a="wear-fit" data-v="${pick===worn ? 0 : pick.slot}" aria-label="${action} ${pick.name}">${action}</button>`
      : `<span class="wear-locked">${icon('lock',15)} Locked</span>`;
    const actions = rack.querySelector<HTMLElement>('.wear-actions')!;
    const refocus = actions.contains(document.activeElement);
    const equipped = worn ? keepsakeArt(worn) + `<div><small>Wearing</small><b>${worn.name}</b></div>`
      : '<div><small>Headpiece</small><b>None equipped</b></div>';
    actions.innerHTML = equipped + fitting;
    if (refocus) actions.querySelector('button')?.focus({preventScroll:true});
    const stage = rack.querySelector<HTMLElement>('[data-rook]')!;
    if (stage.dataset.slot !== String(pick.slot)) {
      mountRook(stage,g,{hat:pick,close:true},angle);
      stage.dataset.slot = String(pick.slot);
    }
  };
  const choose = (a: string, v: string) => {
    if (a === 'wear-try') {
      pick = KEEPSAKES.find(k => k.slot === Number(v)) ?? pick;
      g.sfx('ui_click');
    } else if (a === 'wear-fit') {
      if (!changeWear(st,Number(v))) { g.sfx('ui_deny'); return; }
      g.sfx('ui_equip');
    } else return;
    render();
  };
  return { render, update() { if (signature !== current()) render(); }, act:choose };
}

export function clockRow(g: Game) {
  const st = g.state, n = clockLevel(st), next = CLOCK[n];
  const line = next ? next.part : st.flag('shift_bell') ? 'The bell rings again.' : 'Strike restored. Awaiting power.';
  const poor = next && st.d.scrip < next.cost;
  const price = next ? btn(scripHtml(next.cost) + (poor ? `<small class="why">Need ${(next.cost-st.d.scrip).toLocaleString('en-US')} more</small>` : ''),'clock-repair',String(n),'buy sm' + (poor?' off':'')) : '';
  const total = CLOCK.slice(n).reduce((sum,step) => sum + step.cost,0);
  const ledger = next ? `<details><summary>Repair plan</summary>
    ${CLOCK.map((step,i) => `<p>${step.part} · ${i < n ? 'Fitted' : scripHtml(step.cost)}</p>`).join('')}
    <p><b>Left to pay · ${scripHtml(total)}</b></p></details>` : '';
  return `<div class="pn-row bev upg clock-work"><div class="wi sm cy">${icon('gear',24)}</div>
    <div class="grow"><b>Brasswick clock</b><small>${pips(n,CLOCK.length)} ${n} / ${CLOCK.length}</small></div>${price}
    <div class="fit-cost"><p>${line}</p>${next ? '<p>Optional repair · The Titan’s Heart powers the bell.</p>' : ''}${ledger}</div></div>`;
}

const pending = new WeakSet<Game>();
export async function confirmClock(host: Host, v: string) {
  const g = host.game, st = g.state, n = clockLevel(st), next = CLOCK[n];
  if (pending.has(g) || v !== String(n)) return;
  pending.add(g);
  try {
    if (!next) {
      await host.notice('Brasswick clock · 5 / 5',st.flag('shift_bell') ? 'The bell rings on its own again.' : 'The strike is ready. The clock still needs power.');
      return;
    }
    const work = n === 4 && st.flag('shift_chapter') >= 13 ? 'Fit the last lever and set the heart in motion.' : next.work;
    const summary = `Brasswick clock · ${n+1} / ${CLOCK.length}<small>Optional repair · The Titan’s Heart powers the bell.</small><small>${next.part} · ${work}</small>`;
    const left = st.d.scrip-next.cost;
    if (left < 0) {
      await host.notice(summary,`Costs ${scripHtml(next.cost)} · Need ${-left} more`);
      return;
    }
    const ok = await host.confirm(summary + `<small>${scripHtml(st.d.scrip)} → ${scripHtml(left)}</small>`, 'Pay ' + scripHtml(next.cost),'Later');
    if (!ok) return;
    if (!repairClock(st,n)) { g.sfx('ui_deny'); return; }
    g.sfx('ui_buy');
    g.hud.toast(next.part + ' fitted','good',`Brasswick clock · ${n+1} / ${CLOCK.length}`);
  } finally { pending.delete(g); }
}
