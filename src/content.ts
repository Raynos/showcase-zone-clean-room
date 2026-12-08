import type { Game } from './game';
import { startCamFade } from './systems/camfade';
import { Coach } from './systems/coach';
import { Guide } from './systems/guide';
import { start as startEnding } from './systems/ending';
import { loadFieldstone } from './world/fieldstone';
import { loadCliffs, placeEscarpments } from './world/escarpment';
import { loadPieces } from './world/pieces';

// Optional modules are discovered with glob imports so the game still boots while a module is absent.
const mods = import.meta.glob(['./world/town.ts', './world/roads.ts', './entities/robots/index.ts', './entities/humanoid/index.ts', './core/audio.ts', './ui/panels.ts', './systems/npcs.ts', './world/east.ts', './world/vault.ts', './world/workings.ts', './world/locks.ts', './world/strata.ts', './world/arena.ts', './world/dressing.ts', './world/vista.ts', './world/encounters.ts', './systems/living.ts', './world/outposts.ts', './systems/tally.ts', './systems/overtime/index.ts']);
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
async function opt<T = any>(path: string): Promise<T | null> {
  const f = mods[path];
  if (!f) return null;
  try { return (await f()) as T; } catch (e) { console.warn('module failed', path, e); return null; }
}

/** Static world construction: everything that adds geometry to the chunk builders. */
export async function buildWorld(game: Game, _progress: (p: number, label: string) => void) {
  await Promise.all([loadPieces(), loadFieldstone()]);
  // each module's geometry is packed into the chunk stores as soon as the module is done with it,
  // so boot never holds more than one module's worth of loose vertex arrays
  const roads = await opt('./world/roads.ts');
  roads?.buildRoads?.(game.chunks, game.terrain, game.physics);
  game.chunks.flush();
  const town = await opt('./world/town.ts');
  if (town?.buildTown) game.town = town.buildTown(game.chunks, game.terrain);
  game.chunks.flush();
  const east = await opt('./world/east.ts');
  east?.buildEast?.(game);
  game.chunks.flush();
  for (const p of ['./world/vault.ts', './world/workings.ts', './world/locks.ts', './world/arena.ts', './world/dressing.ts', './world/outposts.ts', './world/vista.ts', './world/strata.ts', './world/encounters.ts']) { const m = await opt(p); try { m?.build?.(game); } catch (e) { console.warn('build failed', p, e); } game.chunks.flush(); }
  for (const p of Object.keys(west).sort()) {
    try { const m: any = await west[p](); westMods.push(m); m.build?.(game); } catch (e) { console.warn('west module failed', p, e); }
    game.chunks.flush();
  }
}

/** Dynamic systems that need the finished world. */
export async function startSystems(game: Game) {
  await placeEscarpments(game);
  const robots = await opt('./entities/robots/index.ts');
  if (robots?.makeRobot) game.robotFactory = robots.makeRobot;
  const human = await opt('./entities/humanoid/index.ts');
  if (human?.makeHumanoid) {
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
  const audio = await opt('./core/audio.ts');
  if (audio?.audio) { game.audio = audio.audio; const set = game.state.d.settings; audio.audio.setVolumes?.({ sfx: set.sfx, music: set.music }); audio.audio.attach?.(game); }
  const east = await opt('./world/east.ts');
  if (east?.East) game.east = new east.East(game);
  for (const p of ['./world/vault.ts', './world/workings.ts', './world/locks.ts', './world/arena.ts', './world/dressing.ts', './world/vista.ts', './world/outposts.ts']) { const m = await opt(p); try { m?.start?.(game); } catch (e) { console.warn('start failed', p, e); } }
  for (const m of westMods) { try { m.start?.(game); } catch (e) { console.warn('west start failed', e); } }
  new Coach(game);
  new Guide(game);
  const npcs = await opt('./systems/npcs.ts');
  if (npcs?.Npcs) game.npcs = new npcs.Npcs(game);
  const panels = await opt('./ui/panels.ts');
  if (panels?.Panels) game.panels = new panels.Panels(game);
  // the world is complete, its systems' solids too (hover-park obstacles, conveyors, chests, the weighbridge):
  // its stamp, before the living zone restores a landed drop by it. Doors, gates and drops that come and go
  // with progress are physics.toggle'd and left out, so a new and a finished save stamp alike (docs/SAVES.md)
  game.stampWorld();
  // the living zone: cratefall events, other adventurers, zone chat
  const living = await opt('./systems/living.ts');
  try { living?.start?.(game); } catch (e) { console.warn('start failed ./systems/living.ts', e); }
  // the Tally Book, then after hours (it pays through the book)
  for (const p of ['./systems/tally.ts', './systems/overtime/index.ts']) { const m = await opt(p); try { m?.start?.(game); } catch (e) { console.warn('start failed', p, e); } }
  // the zone-complete card when Cratefall is handed in (it reads the book's counts)
  try { startEnding(game); } catch (e) { console.warn('start failed ./systems/ending.ts', e); }
  // people and robots between the lens and the hero fade rather than block it
  startCamFade(game);
}
