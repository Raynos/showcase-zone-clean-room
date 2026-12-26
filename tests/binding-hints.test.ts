import test from 'node:test';
import assert from 'node:assert/strict';
import { Matrix4, Vector3 } from 'three';
import { skillLoadout, type SkillKind } from '../src/data/weapons';
import type { Game } from '../src/game';
import { keyAction, KEYMAP } from '../src/core/input';
import { aliases, climbTips, jumpHint, keyFor, skillKeys } from '../src/ui/bindings';
import { controlHelp, rangedHint } from '../src/ui/control-help';
import { pickLayout, type Form, type RangedLayout } from '../src/ui/layout';
import { Notices } from '../src/ui/notices';
import { ScopeHint, scopeBearing } from '../src/ui/scope-hint';

function fixture(kind: SkillKind = 'sword', form: Form = 'desktop', layout: RangedLayout = 'orbit') {
  const stance = ['bow', 'rifle', 'crossbow'].includes(kind) ? 'shooter' : 'melee';
  return {
    state: { d: { settings: {}, level: 9, loadout: ['shop_blade', 'trainer_bow'] }, weapon: { kind }, flag: () => false },
    started: true, player: {}, hooks: {}, cameraRig: {view: 'third'}, combat: {stance, skillSlots: skillLoadout(undefined, kind, 9)},
    hud: { wheelHandle: 'weapon', layout: pickLayout(form, stance, layout), touchUi: form !== 'desktop' },
  } as unknown as Game;
}
const plain = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/ +/g, ' ');

test('one bookmark shortcut, both aliases, and the actual stance dispatch for every skill', () => {
  assert.equal(keyFor('quests'), 'L');
  assert.equal(aliases('quests'), 'L / J');
  for (const code of ['KeyJ', 'KeyL']) assert.equal(keyAction(code, true), 'quests');
  for (const shooter of [false, true]) {
    const keys = skillKeys(shooter);
    assert.deepEqual(keys, shooter ? ['Q', '2', 'T'] : ['Q', 'R', 'T']);
    for (const [i, key] of keys.entries()) {
      const code = Object.keys(KEYMAP).find(code => code === 'Key' + key || code === 'Digit' + key)!;
      assert.equal(keyAction(code, shooter), 'skill' + (i + 1));
    }
    assert.equal(keyAction('KeyR', shooter), shooter ? 'reload' : 'skill2');
  }
});

test('R changes with the weapon in hand, never the camera or the size of the window', () => {
  const g = fixture('spear', 'portrait');
  g.cameraRig.view = 'first';
  const phone = plain(controlHelp(g, true));
  assert.match(phone, /Tap a robot/);
  assert.match(phone, /flask below/);
  assert.doesNotMatch(phone, /reload|\bTab\b/i);
  g.state.d.settings.lefty = true;
  assert.match(controlHelp(g, true), /low on the right/);
  Object.assign(g.hud, { touchUi: false });
  const keys = plain(controlHelp(g, true));
  assert.match(keys, /Melee skills Q Skewer Leap R Great Sweep T Impale/);
  assert.match(keys, /L \/ J quests/);
  assert.match(keys, /N recenter · V change view/);
  assert.doesNotMatch(keys, /reload|tap |stick/i);
  const rifle = fixture('rifle');
  assert.match(plain(controlHelp(rifle, false)), /Reload R .*Ranged skills Q Overcharge 2 Concussion Round T Snap Shot/);
  assert.doesNotMatch(controlHelp(rifle, false), /cycle enemies|draw a rifle/);
  rifle.combat.stance = 'melee';
  rifle.combat.holstered = true;
  assert.doesNotMatch(controlHelp(rifle, false), /Reload/);
});

test('custom slotted skills and the current wheel prompt follow the loadout', () => {
  const g = fixture('rifle');
  Object.assign(g.combat, {skillSlots: skillLoadout({rifle: ['snap_shot', 'arc_mine', 'overcharge']}, 'rifle', 9)});
  assert.match(plain(controlHelp(g, false)), /Q Snap Shot 2 Arc Mine T Overcharge/);
  Object.assign(g.hud, {touchUi: true, wheelHandle: 'prompt'});
  assert.match(plain(controlHelp(g, false)), /Hold the prompt\. Slide/);
  assert.doesNotMatch(plain(controlHelp(g, false)), /Concussion Round/);
});

test('bow, repeating bolts, single rifle shots, hold/tap aim and both touch layouts', () => {
  const bow = fixture('bow', 'landscape');
  assert.match(rangedHint(bow), /draw.*release/);
  assert.doesNotMatch(controlHelp(bow, true), /reload/i);
  assert.equal(jumpHint(bow), 'Wheel → Jump');
  const rifle = fixture('rifle', 'portrait');
  assert.match(rangedHint(rifle), /Tap Aim.*once per shot/);
  rifle.state.d.settings.adsMode = 'hold';
  assert.match(rangedHint(rifle), /Hold Aim/);
  assert.match(controlHelp(rifle, true), /Wheel → Reload/);
  const crossbow = fixture('crossbow', 'landscape', 'classic');
  assert.match(rangedHint(crossbow), /Hold Fire.*stream/);
  assert.match(controlHelp(crossbow, false), /Tap Reload.*Hold the first skill/);
  assert.equal(jumpHint(crossbow), 'Jump');
  Object.assign(rifle.player, { mode: { name: 'board' } });
  assert.equal(jumpHint(rifle), 'Jump');
  assert.match(controlHelp(rifle, true), /kickflip.*grab.*backflip/);
  assert.doesNotMatch(controlHelp(rifle, true), /flask below/);
});

test('queued climbing hints use the live device, preserve the original System line and retire on release', t => {
  const g = fixture('bow', 'portrait'), feed: string[] = [];
  const noop = () => {}, sub = { textContent: '', innerHTML: '' };
  const classes = new Set<string>();
  const el = {
    set className(name: string) { classes.clear(); name.split(' ').forEach(c => classes.add(c)); },
    classList: { add: (c: string) => classes.add(c), remove: (c: string) => classes.delete(c), toggle: noop },
    children: [{lastElementChild: {}}, sub, {}],
  };
  const old = Object.getOwnPropertyDescriptor(globalThis, 'document');
  t.after(() => { if (old) Object.defineProperty(globalThis, 'document', old); else Reflect.deleteProperty(globalThis, 'document'); });
  Object.defineProperty(globalThis, 'document', {configurable:true, value: {createElement: () => el}});
  const lane = new Notices(g, g.hud);
  Object.assign(g.hud, { log: (line: string) => feed.push(line), toast: lane.toast.bind(lane), pointAt: noop, laneKick: noop });
  Object.assign(g.player, { mode: {name: 'ladder'} });
  const grab = climbTips(g);
  grab();
  lane.toast('Summit Climb', 'pb', 'Go!');
  Object.assign(g.hud, {touchUi: false});
  lane.update(.05);
  assert.equal(lane.state.on, 'Climbing');
  assert.equal(sub.textContent, 'W up · S down · Space to let go');
  assert.match(feed[0], /Stick up or down.*Wheel → Jump/);
  Object.assign(g.hud, {touchUi: true});
  lane.update(.05);
  assert.match(sub.textContent, /Stick up or down.*Wheel → Jump/);
  assert.ok(classes.has('on'));
  g.player.mode = null;
  lane.update(.05);
  assert.notEqual(lane.state.on, 'Climbing');
  lane.clear();
  Object.assign(g.player, {mode: {name:'climb'}});
  Object.assign(g.hud, {touchUi: false});
  grab(); lane.update(.05);
  assert.match(sub.textContent, /A\/D traverse/);
  lane.clear();
  assert.ok(lane.tip({title:'Skills', text:'melee', secs:1}));
  lane.update(.65); lane.refreshTip('ranged');
  assert.equal(sub.innerHTML, 'ranged');
  assert.ok(classes.has('on'));
  lane.update(.4);
  assert.ok(!classes.has('on'));
  assert.equal(lane.tipOn, false);
});

test('lookout needs first person, then a bearing and a ring driven only by valid hold time', () => {
  const g = fixture('sword', 'landscape'), target = new Vector3(1, 0, -2);
  const shown: string[] = [], classes = new Set<string>();
  const timer = {dataset: {}};
  const trigger = {classList: {add: (c: string) => classes.add(c), remove: (c: string) => classes.delete(c)}};
  const attrs = new Map<string, string>();
  const elem = { hidden: false, style:{}, setAttribute: (a: string,v:string) => attrs.set(a,v), remove() {} };
  Object.assign(g, { camera: {matrixWorldInverse:new Matrix4()} });
  Object.assign(g.hud, {
    slots: {timer}, wheelTrigger: trigger, setTimer: (_:string, t:string, sub:string) => shown.push(t + ' · ' + sub),
    clearTimer: () => shown.push('clear'),
  });
  const sight = new ScopeHint(g, 'Mite nest');
  Object.assign(sight, {ring:elem, arrow:elem, fill:elem});
  sight.show(target);
  assert.equal(shown.at(-1), 'Hold weapon · → First person');
  assert.ok(classes.has('scope-target'));
  Object.assign(g.hud, {touchUi:false});
  sight.show(target);
  assert.equal(shown.at(-1), 'V · → First person');
  assert.ok(!classes.has('scope-target'));
  g.cameraRig.view = 'first';
  sight.show(target);
  assert.match(shown.at(-1)!, /Center/);
  assert.equal(attrs.get('transform'), 'rotate(90)');
  assert.equal(scopeBearing(-1, 0, 1), -90);
  sight.show(target, .45);
  assert.equal(shown.at(-1), '45% · Hold steady');
  assert.equal(attrs.get('stroke-dashoffset'), '55');
  sight.show(target, 0, true);
  assert.match(shown.at(-1)!, /blocked/);
  assert.equal(attrs.get('stroke-dashoffset'), '100');
  assert.ok('scope' in timer.dataset);
  Object.assign(g, {panels:{isOpen:true}});
  sight.show(target);
  assert.ok(!('scope' in timer.dataset));
  assert.equal(elem.hidden, true);
  sight.dispose();
  assert.equal(shown.at(-1), 'clear');
});
