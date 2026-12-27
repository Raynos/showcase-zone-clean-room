import * as THREE from 'three';
import type { Game } from '../game';
import { CLOCK, CLOCK_FLAG, WORN, KEEPSAKES, clockLevel, clockPowered, restoreKeepsakes, wearing } from '../data/economy';
import { clockFlight } from '../world/clock-flight';
import { clockHands } from '../world/clock-hands';
import { Wardrobe } from '../entities/humanoid/wardrobe';
import { Geo } from '../gfx/geo';
import { T } from '../gfx/textures';
import { WorldMaterial } from '../gfx/material';
import { confirmClock } from '../ui/panels/wardrobe';

const brass = { color:0xe5b564, layer:T.BRASS, uvScale:2 };
const iron = { color:0x495961, layer:T.METAL, uvScale:2 };
const glow = { color:0xffbb4e, emit:.9 };
const pi = Math.PI;

/** The service hatch on the square side of the clock arch. Its five brass indicators
 * match Pim's ledger. The governor only turns once the story puts the heart in. */
function clockCase(level: number, running: boolean) {
  const g = new Geo();
  g.box(1.55,1.66,.18,{ ...iron, bevel:.065, grad:.63 });
  g.box(1.42,1.55,.065,{ color:0x284148, layer:T.PANEL, at:[0,0,.09], bevel:.027 });
  for (const s of [-1,1]) {
    g.box(.047,1.53,.066,{ ...brass, at:[s*.7,0,.108], bevel:.012 });
    g.box(1.49,.062,.084,{ ...brass, at:[0,s*.756,.108], bevel:.014 });
    for (const h of [-1,1]) g.ico(.046,0,{ ...iron, at:[s*.696,.752*h,.15] });
  }
  // Circular reveal around the winding arbor. Empty bearings are left in the case.
  g.push().translate(0,.117,.125);
  g.cyl(.534,.534,.034,32,{ color:0x1a2226, rot:[pi/2,0,0] });
  g.torus(.549,.029,6,32,brass);
  for (let i=0; i<12; i++) {
    g.push().rotateZ(i*pi/6);
    g.box(.028,.074,.023,{ ...brass, at:[0,.482,.024] });
    g.pop();
  }
  if (level >= 1) {
    g.cyl(.157,.171,.089,16,{ ...brass, rot:[pi/2,0,0], at:[0,0,.058] });
    g.torus(.111,.015,5,16,{ ...iron, at:[0,0,.103] });
  }
  if (level >= 2) {
    g.torus(.334,.039,6,24,{ ...brass, at:[0,0,.054] });
    for (let i=0; i<24; i++) {
      g.push().rotateZ(i*pi/12);
      g.box(.051,.078,.052,{ ...brass, at:[0,.372,.054] });
      if (i%4 === 0) g.box(.04,.219,.042,{ ...brass, at:[0,.225,.054] });
      g.pop();
    }
  }
  if (level >= 4) {
    g.beam([-.55,-.42,.118],[-.39,.3,.118],.057,.06,iron);
    g.box(.208,.135,.105,{ ...brass, at:[-.39,.31,.118], rot:[0,0,-.22], bevel:.024 });
    g.ico(.068,1,{ ...brass, at:[-.55,-.42,.118] });
  }
  if (level >= 5) {
    g.beam([0,0,.106],[.445,-.38,.106],.052,.046,brass);
    g.ico(.075,1,{ ...iron, at:[.445,-.38,.113] });
  }
  g.ico(.085,1,{ ...(running ? glow : iron), at:[0,0,.161] });
  g.pop();
  for (let i=0; i<CLOCK.length; i++) {
    g.push().translate((i-2)*.244,-.567,.144).rotateZ(pi/4);
    g.box(.141,.141,.043,{ ...brass, bevel:.009 });
    g.box(.104,.104,.051,i < level ? glow : iron);
    g.pop();
  }
  return g.build();
}

function installClock(game: Game) {
  const st = game.state;
  const mat = new WorldMaterial();
  const running = () => clockPowered(st);
  const hands = clockHands(mat);
  const flight = clockFlight(mat);
  game.scene.add(hands.mesh, flight.mesh);
  hands.setTime(game.env.hour, running());
  const panel = new THREE.Mesh(clockCase(clockLevel(st),running()),mat);
  panel.name = 'Brasswick strike';
  panel.rotation.y = pi/2;
  panel.position.set(-68.9,1.98,4.9);
  game.scene.add(panel);
  const fly = new Geo();
  fly.box(.57,.039,.042,iron);
  for (const s of [-1,1]) fly.box(.153,.124,.053,{ ...brass, at:[s*.238,0,0], rot:[.35,0,0], bevel:.014 });
  const vanes = fly.mesh(mat,false);
  vanes.position.set(0,.117,.265);
  panel.add(vanes);
  vanes.visible = clockLevel(st) >= 3;
  st.events.on('flag', ({key}) => {
    if (key !== CLOCK_FLAG && key !== 'shift_bell') return;
    const old = panel.geometry;
    panel.geometry = clockCase(clockLevel(st),running());
    old.dispose();
    vanes.visible = clockLevel(st) >= 3;
  });
  game.addSystem({update(dt) {
    hands.mesh.visible = !game.interior && hands.mesh.position.distanceToSquared(game.camera.position) < 200 * 200;
    if (hands.mesh.visible) hands.setTime(game.env.hour, running());
    flight.mesh.visible = !game.interior && flight.mesh.position.distanceToSquared(game.camera.position) < 65*65;
    if (flight.mesh.visible && !st.d.settings.reduceMotion) flight.update(dt,running());
    panel.visible = !game.interior && panel.position.distanceToSquared(game.player.pos) < 45*45;
    if (panel.visible && running() && !st.d.settings.reduceMotion) vanes.rotation.z -= dt*1.7;
  }});
  game.interact.add({
    id: 'clock_repair', icon: 'gear', pos: new THREE.Vector3(-68.5,1,4.9), radius: 3,
    label: () => {
      const next = CLOCK[clockLevel(st)];
      return next ? 'Clock · ' + next.part : 'Brasswick clock';
    },
    enabled: () => !game.interior && !!game.panels && !game.panels.isOpen,
    onUse: () => { void confirmClock(game.panels, String(clockLevel(st))); },
  });
  game.pois.push({ id:'clock_repair', icon:'gear', x:-68.5, z:4.9, label:'Brasswick clock', show:() => clockLevel(st) < CLOCK.length });
}

/** Game owns the hero rig and weapon cache. Listen after its equip handler has changed the model. */
export function start(game: Game) {
  const st = game.state, pl = game.player;
  const restored = restoreKeepsakes(st);
  if (restored.length) {
    const label = restored.length === 1 ? restored[0].name : restored.length + ' keepsakes';
    game.hud.toast(label + ' restored', 'loot', 'Pack · Wear');
  }
  const wardrobe = new Wardrobe(pl.rig, cam => game.view.draw(cam) === 'full');
  const sync = () => wardrobe.dress(pl.weaponModel, {
    armor:st.up('armor'), boots:st.up('boots'), forge:st.up('forge'), hat:wearing(st),
  });
  sync();
  st.events.on('stateChanged',sync);
  st.events.on('equip',sync);
  st.events.on('flag',({key}) => { if (key === WORN) sync(); });
  st.events.on('kill',({id}) => {
    if (!id) return;
    const piece = KEEPSAKES.find(k => k.id === id);
    if (!piece || st.flag(piece.flag)) return;
    st.setFlag(piece.flag);
    st.save();
    game.hud.toast(piece.name, 'loot', 'Pack · Wear');
  });
  installClock(game);
}
