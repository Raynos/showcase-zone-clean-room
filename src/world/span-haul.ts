import { Group, Vector3 } from 'three';
import { lerp } from '../core/util';
import { CLEAT, SPAN } from '../data/rescue';
import type { Game } from '../game';
import { Geo } from '../gfx/geo';
import { worldMat } from '../gfx/material';
import { T } from '../gfx/textures';
import { POSTS, type SpanHaul } from '../systems/span-haul';
import { pixelText } from './props';
import { Rope } from './west/kitB';

const iron = { color: 0x303a40, layer: T.METAL };
const brass = { color: 0xd59842, layer: T.BRASS, emit: .28 };
const green = { color: 0x16746b, layer: T.METAL, emit: .22 };
const chalk = { color: 0xffefbd, layer: T.FLAT, emit: .78 };
const flax = { color: 0xffbc56, layer: T.TIMBER, emit: .45 };
const half = Math.PI / 2;
const axle: [number, number, number] = [half, 0, 0];
const bottom = 5.55, top = 1.05, eye = .39, block = .14;

function trolley() {
  const g = new Geo();
  g.box(1.2,.14,1.04,{ ...iron, at:[0,.31,0], bevel:.035 });
  for (const x of [-.39,.39]) {
    g.cyl(.062,.062,1.02,8,{ ...iron, at:[x,.19,0], rot:axle });
    for (const s of [-1,1]) {
      g.cyl(.132,.132,.13,12,{ ...iron, at:[x,.19,s*.415], rot:axle });
      g.cyl(.074,.074,.05,10,{ ...brass, at:[x,.19,s*.49], rot:axle });
    }
  }
  // A strapped tool chest with a pair of pipe wrenches under the lid straps.
  g.box(1.08,.64,.91,{ color:0xbb773e, layer:T.CRATE2, uv:'fit', at:[0,.70,0] });
  g.box(1.14,.112,.96,{ ...green, at:[0,1.05,0], bevel:.018 });
  for (const z of [-.19,.19]) {
    const side = Math.sign(z);
    g.box(.77,.065,.086,{ ...iron, at:[0,1.14,z] });
    g.box(.36,.072,.092,{ ...flax, at:[-.22*side,1.14,z] });
    g.box(.09,.085,.206,{ ...iron, at:[.33*side,1.14,z] });
    for (const d of [-.085,.085]) g.box(.136,.085,.055,{ ...brass, at:[.40*side,1.14,z+d] });
  }
  for (const side of [-1,1]) {
    g.box(.068,.83,.994,{ ...iron, at:[side*.305,.772,0] });
    g.box(.12,.122,.046,{ ...brass, at:[side*.305,.82,-.505] });
    g.at(0,.715,.464*side,side < 0 ? Math.PI : 0,() => {
      g.box(.54,.264,.032,{ ...green });
      g.push().translate(0,0,.021);
      pixelText(g,'TOOLS',.026,chalk);
      g.pop();
    });
  }
  g.cyl(.109,.109,.23,12,{ ...brass, at:[-.59,eye,0], rot:axle });
  return g.mesh(worldMat());
}

/** A double purchase on the high pile. Both falls shorten as the
 * free end comes out of the low fairlead and into Rook's hands. */
export function rigSpan(g: Game, pitch: number) {
  const root = new Group(), deck = new Group(), frame = new Geo();
  root.name = 'Dock crew • tool haul';
  const y = g.terrain.h(SPAN.x,SPAN.z);
  deck.position.set(SPAN.x+SPAN.hinge, y+SPAN.height, SPAN.z);
  deck.rotation.z = pitch;
  for (const z of [-.415,.415]) {
    frame.box(6.19,.05,.082,{ ...iron, at:[3.1,.025,z] });
    frame.box(6.19,.012,.051,{ ...brass, at:[3.1,.055,z] });
    for (const x of [.48,6.12]) frame.box(.15,.20,.22,{ ...green, at:[x,.14,z] });
  }
  frame.box(.17,.42,.34,{ ...iron, at:[block,.22,0] });
  frame.box(.13,.16,1.76,{ ...iron, at:[block,eye,-.78] });
  for (const z of [0,-1.65]) frame.cyl(.15,.15,.22,12,{ ...brass, at:[block,eye,z], rot:axle });
  frame.box(.22,.11,.38,{ ...brass, at:[block,eye,-.94] });
  frame.box(.065,.065,1.6,{ ...flax, at:[block,eye+.104,-.81] });
  const cart = trolley(), cable = new Geo();
  cart.name = 'Crew tools';
  for (const h of [-.085,.085]) cable.cyl(.022,.022,1,6,{ ...flax, at:[.5,h,0], rot:[0,0,half] });
  const falls = cable.mesh(worldMat(),false);
  falls.position.set(block,eye,0);
  deck.add(frame.mesh(worldMat()),cart,falls);
  root.add(deck);

  const points = POSTS.map(p => new Vector3(p.x, g.terrain.h(p.x,p.z), p.z));
  const post = points[0].clone().add(new Vector3(.68,1.04,1.05));
  const staticGear = new Geo();
  const fixed = deck.localToWorld(new Vector3(block,eye+.11,-1.65));
  staticGear.tube([fixed.toArray(),post.toArray()],.021,6,{ color:0xce9147, layer:T.TIMBER, emit:.24, curve:false, div:1 });
  staticGear.at(post.x,post.y,post.z,0,() => {
    staticGear.box(.21,1.35,.21,{ color:0x885535, layer:T.TIMBER, at:[0,-.67,0] });
    for (const h of [-.74,-.18]) staticGear.box(.24,.10,.24,{ ...iron, at:[0,h,0] });
    staticGear.cyl(.19,.19,.28,12,{ ...brass, rot:axle });
    staticGear.cyl(.09,.09,.32,8,{ ...iron, rot:axle });
  });
  // Use the rescue cleat for the first turn. Only the receiving end needs a new one.
  const last = points[2];
  staticGear.at(last.x,last.y,last.z,0,() => {
    staticGear.cyl(.21,.24,.085,10,{ ...iron, at:[0,.04,0] });
    staticGear.cyl(.087,.12,CLEAT.height,10,{ ...brass, at:[0,.15,0] });
    staticGear.box(.48,.08,.13,{ ...iron, at:[0,CLEAT.height+.045,0] });
    staticGear.torus(.215,.032,6,16,{ ...flax, at:[0,.1,0], rot:axle });
  });
  root.add(staticGear.mesh(worldMat()));
  const winch = new Geo();
  for (const a of [0,half]) winch.box(.32,.032,.023,{ ...iron, rot:[0,0,a] });
  winch.cyl(.06,.06,.055,8,{ ...brass, rot:axle });
  winch.cyl(.032,.032,.09,8,{ ...chalk, rot:axle, at:[.135,0,-.04] });
  const drum = winch.mesh(worldMat(),false);
  drum.position.copy(post);
  drum.position.z -= .164;
  const target = new Geo();
  // Chalk corners with inward-facing chevrons leave the cleat itself visible.
  for (const side of [-1,1]) {
    for (const d of [-1,1]) {
      target.box(.34,.016,.068,{ ...chalk, at:[.55*side,0,.70*d] });
      target.box(.068,.016,.34,{ ...chalk, at:[.69*side,0,.56*d] });
      target.box(.28,.021,.086,{ ...flax, emit:1.15, at:[side*.49,.006,d*.093], rot:[0,side*d*-.7,0] });
    }
  }
  const mark = target.mesh(worldMat(),false);
  mark.name = 'Haul mark';
  // A short painted trail along the apron. Keep it out of the rescue
  // and the eastbound route to Big Pallet unless Rook takes the line.
  const trails = points.slice(1).map((to,i) => {
    const paint = new Geo(), from = points[i];
    for (const t of [.32,.50,.68]) {
      const x = lerp(from.x,to.x,t), z = lerp(from.z,to.z,t);
      for (const side of [-1,1]) {
        const x1 = x-.14, x2 = x+.14, z2 = z+side*.24;
        paint.beam([x1,g.terrain.h(x1,z)+.033,z],[x2,g.terrain.h(x2,z2)+.033,z2],.078,.078,flax);
      }
    }
    return paint.mesh(worldMat(),false);
  });
  const receipt = new Geo();
  receipt.box(.48,.4,.035,{ ...green });
  receipt.extrude([[-.17,.008],[-.11,.066],[-.04,-.007],[.11,.14],[.17,.08],[-.04,-.125]],.012,
    { ...chalk, at:[0,0,.025] });
  const ticket = receipt.mesh(worldMat(),false);
  ticket.name = 'Crew receipt';
  ticket.visible = false;
  ticket.position.set(0,1.13,-.523);
  ticket.rotation.y = Math.PI;
  cart.add(ticket);
  const line = new Rope(root,0xe7a448,.022,1.02);
  const handle = new Rope(root,brass.color,.048,1.08);
  const left = new Vector3(), right = new Vector3();
  root.add(mark,drum,...trails);
  root.visible = false;
  g.scene.add(root);
  let marked: SpanHaul['goal'] | undefined;
  return {
    root, points, post,
    show(haul: SpanHaul, working: boolean) {
      if (haul.done && ticket.visible) return;
      cart.position.x = lerp(bottom,top,haul.progress);
      falls.scale.x = cart.position.x - .59 - block;
      drum.rotation.z = -haul.progress * (bottom-top) * 2 / .19;
      ticket.visible = haul.done;
      mark.visible = working;
      const walking = working && haul.held && !haul.inReach(g.player.pos);
      trails[0].visible = walking && haul.secured === 0;
      trails[1].visible = walking && haul.secured === 1;
      if (working && marked !== haul.goal) {
        marked = haul.goal;
        const { x,z } = haul.goal;
        const h = (dx:number,dz:number) => g.terrain.h(x+dx,z+dz);
        mark.position.set(x,h(0,0)+.035,z);
        mark.rotation.set(Math.atan(h(0,-.5)-h(0,.5)),0,Math.atan(h(.5,0)-h(-.5,0)));
      }
      const sockets = g.player.rig?.sockets;
      if (haul.done) {
        // The chocked chest stays at the high end. Coil the running
        // line at the last cleat to clear the apron for the next shift.
        handle.hide();
        line.hide();
      } else if (haul.held && sockets) {
        sockets.handL.getWorldPosition(left);
        sockets.handR.getWorldPosition(right);
        handle.set(left,right);
        line.set(post,left.lerp(right,.5));
      } else if (haul.secured) {
        handle.hide();
        line.set(post,left.copy(points[haul.secured]).addScaledVector(up,CLEAT.height+.035));
      } else {
        left.copy(points[0]).addScaledVector(up,.064);
        right.copy(left);
        left.x -= .28; right.x += .28;
        left.y = g.terrain.h(left.x,left.z)+.064;
        right.y = g.terrain.h(right.x,right.z)+.064;
        handle.set(left,right);
        line.set(post,left.lerp(right,.5));
      }
    },
  };
}
const up = new Vector3(0,1,0);
