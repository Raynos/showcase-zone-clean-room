import * as THREE from 'three';
import type { Game } from '../../game';
import { CLOCK, clockLevel, repairClock, changeWear, wearing, KEEPSAKES, type Keepsake } from '../../data/economy';
import { Wardrobe } from '../../entities/humanoid/wardrobe';
import type { HumanoidRig, WeaponId, WeaponModel } from '../../entities/humanoid/types';
import { GU } from '../../gfx/material';
import { icon } from '../icons';
import { btn, pips, scripHtml, type Host, type View } from './common';

interface Preview {
  weapon?: WeaponId;
  armor?: number;
  boots?: number;
  forge?: number;
  back?: boolean;
  hat?: Keepsake;
  close?: boolean;
}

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
  draw(canvas: HTMLCanvasElement, o: Preview, back: boolean) {
    const game = this.game, st = game.state, gl = game.renderer.gl;
    const id = o.weapon ?? st.weaponId;
    let w = this.models.get(id);
    if (!w) {
      w = game.human.makeWeaponModel(id) as WeaponModel;
      this.models.set(id,w);
    }
    this.rig.setWeapon(o.close ? null : w);
    this.wardrobe.dress(o.close ? null : w, {
      forge:o.forge ?? st.up('forge'), armor:o.armor ?? st.up('armor'),
      boots:o.boots ?? st.up('boots'), hat:o.hat ?? wearing(st),
    });
    const pose = {
      time:.2, locomotion:'ground' as const, speed:0, moveX:0, moveZ:0, vy:0, landT:9,
      weapon:w.kind, drawn:!back && !o.close, action:null, actionT:0, aimPitch:0,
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
    root.rotation.y = (back ? Math.PI : 0) - angle;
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
      const box = new THREE.Box3(new THREE.Vector3(-.46,-.02,0),new THREE.Vector3(.46,1.82,0));
      for (const point of [w.tip.position,w.base.position,new THREE.Vector3(0,w.kind === 'spear' ? -1 : -.2,0)]) {
        box.expandByPoint(w.object.localToWorld(point.clone()));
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
    const ctx = canvas.getContext('2d')!;
    const frame = ctx.createImageData(W,H);
    frame.data.set(this.pixels);
    ctx.putImageData(frame,0,0);
  }
}

export function mountRook(div: HTMLElement, game: Game, options: Preview = {}) {
  const stage = document.createElement('div');
  stage.style.cssText = 'position:relative;height:100%;width:100%;overflow:hidden;border-radius:7px;box-shadow:inset 0 0 0 1px #bd955745;background:radial-gradient(ellipse at 50% 94%,#121410 0%,transparent 24%),radial-gradient(ellipse at 48% 37%,#626357,#303a3c 56%,#151c20)';
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  canvas.style.cssText = 'display:block;object-fit:contain;width:100%;height:100%;transform:scaleY(-1)';
  const turn = document.createElement('button');
  turn.type = 'button';
  turn.style.cssText = 'position:absolute;right:0;bottom:0;display:grid;place-items:center;width:44px;height:44px;background:transparent;border:0;color:#fee4ac;cursor:pointer;touch-action:manipulation';
  if (options.boots !== undefined || (!options.close && !options.back)) {
    turn.style.bottom = 'auto';
    turn.style.top = '0';
  }
  turn.innerHTML = '<span style="background:#161e23cd;border:1px solid #c9aa74aa;border-radius:50%;width:32px;height:32px;display:grid;place-items:center">' + icon('swap',18) + '</span>';
  let back = !!options.back;
  const refresh = () => {
    let studio = studios.get(game);
    if (!studio) { studio = new Studio(game); studios.set(game,studio); }
    studio.draw(canvas,options,back);
    turn.setAttribute('aria-label', back ? 'Turn Rook to the front' : 'Turn Rook around');
    canvas.setAttribute('aria-label', 'Rook · ' + (back ? 'Back' : 'Front'));
  };
  turn.onclick = () => { back = !back; refresh(); game.sfx('ui_click'); };
  stage.append(canvas,turn);
  div.replaceChildren(stage);
  refresh();
}

export function makeWardrobe(host: Host): View {
  const g = host.game, st = g.state;
  let pick = wearing(st) ?? KEEPSAKES.find(k => st.flag(k.flag)) ?? KEEPSAKES[0];
  let signature = '';
  const current = () => KEEPSAKES.map(k => +!!st.flag(k.flag)).join('') + ':' + (wearing(st)?.slot ?? 0);
  const render = () => {
    signature = current();
    const owned = !!st.flag(pick.flag), worn = wearing(st);
    const list = KEEPSAKES.map(k => {
      const have = !!st.flag(k.flag), sel = k === pick;
      const color = '#' + k.tint.toString(16).padStart(6,'0');
      return `<button type="button" data-a="wear-try" data-v="${k.slot}" aria-pressed="${sel}" style="min-height:45px;display:flex;gap:6px;align-items:center;text-align:left;padding:4px 7px;cursor:pointer;color:${sel?'#ffe3a2':'#ede5d6'};background:${sel?'#5b442c':'#151f24'};border:1px solid ${sel?'#e7b768':'#766a504f'};border-left:4px solid ${color};border-radius:4px;font:inherit;font-size:13px;font-weight:700"><span style="display:flex;color:${have?'#ffd384':'#b2bcc0'}">${icon(k===worn?'check':have?'trophy':'lock',15)}</span>${k.name}</button>`;
    }).join('');
    host.body.innerHTML = `<div class="pn-sec">Gate keepsakes<em>${KEEPSAKES.filter(k => st.flag(k.flag)).length} / ${KEEPSAKES.length}</em></div>
      <div style="container-type:inline-size">
        <style>
          .wear-rack { display:grid; grid-template-columns:minmax(0,1fr) minmax(132px,1fr); gap:9px }
          .wear-rack [data-rook] { height:290px }
          .wear-list { display:grid; gap:4px }
          @container (max-width:249px) {
            .wear-rack { grid-template-columns:1fr }
            .wear-rack [data-rook] { height:165px }
          }
          @container (min-width:402px) {
            .wear-rack { grid-template-columns:minmax(0,1fr) 265px }
            .wear-list { grid-template-columns:1fr 1fr }
            .wear-rack [data-rook] { height:clamp(160px,46vh,290px) }
          }
        </style>
        <div class="wear-rack"><div data-rook></div><div class="wear-list">${list}</div></div>
      </div>
      <div class="pn-note">Appearance only · ${worn ? 'Wearing ' + worn.name : 'No headpiece equipped'}</div>`;
    mountRook(host.body.querySelector<HTMLElement>('[data-rook]')!,g,{hat:pick,close:true});
    const action = pick === worn ? btn('Remove','wear-fit','0','pri') :
      owned ? btn('Equip','wear-fit',String(pick.slot),'pri') : '';
    host.setFoot(`<div class="pn-row"><div class="grow"><b>${pick.name}</b>
      <small>${owned ? 'From ' : 'Earn from '}${pick.source}</small><p>${pick.detail}</p></div>${action}</div>`);
  };
  return {
    render,
    update() { if (signature !== current()) render(); },
    act(a,v) {
      if (a === 'wear-try') {
        pick = KEEPSAKES.find(k => k.slot === Number(v)) ?? pick;
        g.sfx('ui_click');
      } else if (a === 'wear-fit') {
        if (!changeWear(st,Number(v))) { g.sfx('ui_deny'); return; }
        g.sfx('ui_equip');
      } else return;
      render();
    },
  };
}

export function clockRow(g: Game) {
  const st = g.state, n = clockLevel(st), next = CLOCK[n];
  const line = next ? next.part : st.flag('shift_bell') ? 'The bell rings again.' : 'Strike restored. Awaiting power.';
  const poor = next && st.d.scrip < next.cost;
  const price = next ? btn(scripHtml(next.cost) + (poor ? `<small class="why">Need ${(next.cost-st.d.scrip).toLocaleString('en-US')} more</small>` : ''),'clock-repair',String(n),'buy sm' + (poor?' off':'')) : '';
  const total = CLOCK.slice(n).reduce((sum,step) => sum + step.cost,0);
  const ledger = next ? `<details><summary style="cursor:pointer;color:var(--cyan);padding:10px 0">Repair plan</summary>
    ${CLOCK.map((step,i) => `<p>${step.part} · ${i < n ? 'Fitted' : scripHtml(step.cost)}</p>`).join('')}
    <p><b>Left to pay · ${scripHtml(total)}</b></p></details>` : '';
  return `<div class="pn-row bev upg"><div class="wi sm cy">${icon('gear',24)}</div>
    <div class="grow"><b>Brasswick clock</b><small>${pips(n,CLOCK.length)} ${n} / ${CLOCK.length}</small><p>${line}</p>${next ? '<small>Optional repair · The Titan’s Heart powers the bell.</small>' : ''}${ledger}</div>${price}</div>`;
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
