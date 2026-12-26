import { Vector3 } from 'three';
import type { CineShot } from '../core/camera';
import type { Game } from '../game';
import type { Station } from '../data/shift';
import { NORTH_FACE } from './northface';

/** The camera and brass barrel share one line. Point the glass through the
 * centre of the fault, even when the player returns after the repairs. */
export function surveyBearing(game: Game, stand: Station) {
  const pivot = new Vector3(stand.x, game.terrain.h(stand.x, stand.z) + 1.6, stand.z);
  const aim = new Vector3(NORTH_FACE.x, NORTH_FACE.y, NORTH_FACE.z);
  const dir = aim.clone().sub(pivot);
  const metres = dir.length();
  dir.normalize();
  const yaw = Math.atan2(dir.x, dir.z), pitch = -Math.asin(dir.y);
  return { eye: pivot.addScaledVector(dir, .68), aim, metres, yaw, pitch };
}

function eyepiece(game: Game, bearing: ReturnType<typeof surveyBearing>) {
  const host = document.createElement('button');
  host.type = 'button';
  host.className = 'shift-survey';
  host.setAttribute('aria-label', 'North face through Prime’s sight. Lower the glass.');
  host.style.cssText = 'position:fixed;inset:0;z-index:18;display:grid;place-items:center;width:100%;height:100%;margin:0;padding:0;border:0;background:transparent;color:#fae9cd;touch-action:none;user-select:none;-webkit-tap-highlight-color:transparent;font:600 13px var(--font);text-shadow:0 1px 2px #000;cursor:pointer';
  const lens = document.createElement('span');
  lens.style.cssText = 'display:block;position:relative;width:min(86vw,76vh);aspect-ratio:1;border-radius:50%;border:2px solid #be9656;background:radial-gradient(closest-side,transparent 58%,#12344426 85%,#071519af);box-shadow:0 0 0 4px #322c23,0 0 0 5px #896e47,0 0 0 7px #10171a,0 0 0 120vmax #080f13f7';
  // Four hairs with an open centre, an etched scale and the old surveyor's
  // doubled pencil mark. The image behind the marks is always the live world.
  lens.innerHTML = `<svg viewBox="0 0 400 400" fill="none" width="100%" height="100%" aria-hidden="true">
    <g stroke="#17212b" stroke-opacity=".85">
      <circle cx="200" cy="200" r="191" stroke-width="9" stroke-dasharray="1.3 8.7"/>
      <circle cx="200" cy="200" r="187" stroke-width="15" stroke-dasharray="2 46.96"/>
      <path d="M0 200h180m40 0h180M200 0v180m0 40v180" stroke-width="1.35"/>
      <path d="M20 200h105m150 0h105M200 20v105m0 150v105" stroke-width="3"/>
      <circle cx="200" cy="200" r="11"/>
    </g>
    <path d="M152 220l94 -7m-39 6l29 -2" stroke="#a53616" stroke-width="2.3" stroke-linecap="round"/>
  </svg>`;
  const label = document.createElement('span');
  label.style.cssText = 'position:absolute;top:max(var(--sat,0px),calc(50% - min(43vw,38vh) - 38px));font-variant-numeric:tabular-nums;letter-spacing:.12em';
  const azimuth = (180 - bearing.yaw * 180 / Math.PI) % 360;
  label.textContent = 'NORTH FACE   ·   ' + Math.round(azimuth) + '°   ·   ' + Math.round(bearing.metres) + ' m';
  const hint = document.createElement('span');
  hint.style.cssText = 'position:absolute;bottom:max(var(--sab,0px),calc(50% - min(43vw,38vh) - 38px));letter-spacing:.04em';
  hint.textContent = game.input.isTouch ? 'Tap to lower the glass' : 'Click or press E to lower the glass';
  host.append(lens, label, hint);
  document.body.append(host);
  return host;
}

/** An optional repeatable view. No player lock, story receipt or reward.
 * Lower it on a threat, a step, a menu, a new camera owner or a tap. */
export function mountSurvey(g: Game, stand: Station, apron: Vector3) {
  const bearing = surveyBearing(g, stand);
  const shot: CineShot = { pos: () => bearing.eye, look: () => bearing.aim, letterbox: false };
  let mask: HTMLButtonElement | null = null, events: AbortController | null = null;
  let remaining = 0, settle = g.state.flag(stand.flag) ? 0 : .78;
  const safe = () => !g.interior && !g.player.dead && g.player.grounded && g.player.controllable && !g.player.mode &&
    !g.travelling && !g.panels?.isOpen && !g.combat.inCombat && !g.mobs.inCombat && !g.combat.aiming;
  const available = () => !mask && !g.cameraRig.cine && !settle && !!g.state.flag(stand.flag) && safe();
  const lower = () => {
    if (g.cameraRig.cine === shot) g.cameraRig.endCine();
    events?.abort(); events = null;
    mask?.remove(); mask = null;
  };
  const size = () => { shot.fov = Math.max(9, 8.35 / Math.max(.32, g.camera.aspect)); };
  g.interact.add({
    id: 'survey_sight', pos: apron, radius: 2.55, icon: 'sun', label: 'Look through the glass', enabled: available,
    onUse() {
      if (!available()) return;
      g.input.cancelTouches();
      mask = eyepiece(g, bearing);
      events = new AbortController();
      const options = { capture: true, signal: events.signal };
      window.addEventListener('blur', lower, options);
      window.addEventListener('pointerdown', e => { e.preventDefault(); e.stopImmediatePropagation(); lower(); }, options);
      window.addEventListener('keydown', e => {
        if (e.repeat || !['Escape', 'Enter', 'Space', 'KeyE'].includes(e.code)) return;
        e.preventDefault(); e.stopImmediatePropagation(); lower();
      }, options);
      mask.addEventListener('click', lower);
      remaining = 6;
      size();
      g.cameraRig.startCine(shot, true);
      g.sfx('vista');
    },
  });
  return (dt: number) => {
    if (settle && g.state.flag(stand.flag)) settle = Math.max(0, settle - dt);
    if (!mask) return;
    const input = g.input;
    size();
    remaining -= dt;
    if (g.cameraRig.cine !== shot || remaining <= 0 || !safe() || Math.hypot(input.moveX,input.moveY) > .18 ||
      input.down('attack') || input.consume('interact') || input.consume('jump')) lower();
  };
}
