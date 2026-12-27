import type { Game } from './game';
import { startCamFade } from './systems/camfade';
import { Coach } from './systems/coach';
import { Guide } from './systems/guide';
import { start as startEnding } from './systems/ending';
import { loadFieldstone } from './world/fieldstone';
import { loadCliffs, placeEscarpments } from './world/escarpment';
import { loadPieces } from './world/pieces';

// These modules define the playable world. Surface failures to the boot screen and the release check.
const mods = import.meta.glob(['./systems/scene-voice.ts', './systems/scenes.ts', './systems/wardrobe.ts', './world/town.ts', './world/roads.ts', './entities/robots/index.ts', './entities/humanoid/index.ts', './core/audio.ts', './ui/panels.ts', './systems/npcs.ts', './world/east.ts', './world/vault.ts', './world/workings.ts', './world/locks.ts', './world/strata.ts', './world/arena.ts', './world/dressing.ts', './world/vista.ts', './world/encounters.ts', './systems/living.ts', './world/outposts.ts', './systems/tally.ts', './systems/overtime/index.ts']);
/** West-side activity modules: each may export build(game) (static geometry) and start(game) (systems). */
const west = import.meta.glob('./world/west/*.ts');
const westMods: any[] = [];
/**
 * Start every world module downloading at once. buildWorld imports them one after another, which
 * on a phone network costs a round trip each; called early in boot, they arrive while the models do.
 */
export function preload() {
  for (const f of [...Object.values(mods), ...Object.values(west)]) void f().catch(() => { /* reported when imported for real */ });
  // the authored world pieces (crates, gates, the beacon towers) are stacked into the chunks as the world is built
  void loadPieces();
  void loadFieldstone();
  void loadCliffs();
}
async function required(path: string, ...entries: string[]): Promise<any> {
  const f = mods[path];
  if (!f) throw new Error(`Missing game module ${path}`);
  let mod: any;
  try { mod = await f(); } catch (e) { throw new Error('Unable to load ' + path, { cause: e }); }
  for (const name of entries) {
    if (typeof mod[name] !== 'function') throw new Error('Missing ' + name + ' in ' + path);
  }
  return mod;
}

/** Static world construction: everything that adds geometry to the chunk builders. */
export async function buildWorld(game: Game, _progress: (p: number, label: string) => void) {
  await Promise.all([loadPieces(), loadFieldstone()]);
  // each module's geometry is packed into the chunk stores as soon as the module is done with it,
  // so boot never holds more than one module's worth of loose vertex arrays
  const roads = await required('./world/roads.ts', 'buildRoads');
  roads.buildRoads(game.chunks, game.terrain, game.physics);
  game.chunks.flush();
  const town = await required('./world/town.ts', 'buildTown');
  game.town = town.buildTown(game.chunks, game.terrain);
  game.chunks.flush();
  const east = await required('./world/east.ts', 'buildEast');
  east.buildEast(game);
  game.chunks.flush();
  for (const p of ['./world/vault.ts', './world/workings.ts', './world/locks.ts', './world/arena.ts', './world/dressing.ts', './world/outposts.ts', './world/vista.ts', './world/strata.ts', './world/encounters.ts']) { const m = await required(p, 'build'); try { m.build(game); } catch (e) { throw new Error('Unable to build ' + p, { cause: e }); } game.chunks.flush(); }
  for (const p of Object.keys(west).sort()) {
    try { const m: any = await west[p](); westMods.push(m); m.build?.(game); } catch (e) { throw new Error('Unable to build ' + p, { cause: e }); }
    game.chunks.flush();
  }
}

/** Dynamic systems that need the finished world. */
export async function startSystems(game: Game) {
  await placeEscarpments(game);
  const robots = await required('./entities/robots/index.ts', 'makeRobot');
  game.robotFactory = robots.makeRobot;
  const human = await required('./entities/humanoid/index.ts', 'makeHumanoid', 'makeWeaponModel');
  {
    game.human = human;
    const pl = game.player;
    pl.setRig(human.makeHumanoid(human.HERO_LOOK));
    const cache = new Map<string, any>();
    const finish = () => {
      pl.weaponModel?.setForgeTier?.(game.state.up('forge'));
      pl.rig?.setWorkshopArmor?.(game.state.up('armor'), game.state.up('boots'));
    };
    const sync = () => {
      const id = game.state.weaponId;
      let m = cache.get(id);
      if (!m) { m = human.makeWeaponModel(id); cache.set(id, m); }
      pl.weaponModel = m; finish(); pl.rig?.setWeapon(m);
    };
    sync();
    game.state.events.on('equip', sync);
    game.state.events.on('stateChanged', finish);
  }
  const audio = await required('./core/audio.ts');
  if (!audio.audio) throw new Error('Missing game audio');
  { game.audio = audio.audio; const set = game.state.d.settings; audio.audio.setVolumes?.({ sfx: set.sfx, music: set.music }); audio.audio.attach?.(game); }
  const east = await required('./world/east.ts', 'East');
  game.east = new east.East(game);
  for (const p of ['./world/vault.ts', './world/workings.ts', './world/locks.ts', './world/arena.ts', './world/dressing.ts', './world/vista.ts', './world/outposts.ts']) { const m = await required(p, 'start'); try { m.start(game); } catch (e) { throw new Error('Unable to start ' + p, { cause: e }); } }
  for (const m of westMods) { m.start?.(game); }
  new Coach(game);
  new Guide(game);
  const npcs = await required('./systems/npcs.ts', 'Npcs');
  game.npcs = new npcs.Npcs(game);
  const panels = await required('./ui/panels.ts', 'Panels');
  game.panels = new panels.Panels(game);
  (await required('./systems/wardrobe.ts')).start(game);
  (await required('./systems/scenes.ts')).start(game);
  (await required('./systems/scene-voice.ts')).start(game);
  // the world is complete, its systems' solids too (hover-park obstacles, conveyors, chests, the weighbridge):
  // its stamp, before the living zone restores a landed drop by it. Doors, gates and drops that come and go
  // with progress are physics.toggle'd and left out, so a new and a finished save stamp alike (docs/SAVES.md)
  game.stampWorld();
  // the living zone: cratefall events, other adventurers, zone chat
  const living = await required('./systems/living.ts');
  const zone = living.start(game);
  game.farCull.actorGroups.push(game.npcs.group, zone.advs.group);
  // the Tally Book, then after hours (it pays through the book)
  for (const p of ['./systems/tally.ts', './systems/overtime/index.ts']) { const m = await required(p, 'start'); try { m.start(game); } catch (e) { throw new Error('Unable to start ' + p, { cause: e }); } }
  // the zone-complete card when Cratefall is handed in (it reads the book's counts)
  startEnding(game);
  // people and robots between the lens and the hero fade rather than block it
  startCamFade(game);
}
