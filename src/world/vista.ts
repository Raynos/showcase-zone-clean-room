import { plantQuarry } from './quarry';
import { startHighland } from './highland';
import { startWagonHoist } from './wagon-hoist';
import { startMainspring } from './mainspring';
import type { Game } from '../game';
import type * as THREE from 'three';
import { buildBeyond, type Beyond } from './vista/beyond';
import { buildBeams } from './vista/skyline';
import { startTraffic } from './vista/traffic';
import { startWeather } from './vista/weather';
import { startCinematics, type Cinematics } from './vista/cinematics';
import { startTrophyWall } from './trophies';
import { buildSeals } from './vista/seals';
import { buildThinBands } from './vista/fill';
import { buildRanges } from './vista/ranges';
import { buildNorthFace } from './northface';
import { buildRim } from './vista/rim';

/**
 * World scale and drama: what lies beyond the wall, what stands on the skyline, what crosses the
 * sky, and the moments the camera is taken to show them. Each part lives in `vista/`.
 */
export interface Vista { beyond?: Beyond; ranges?: THREE.Group; beams?: THREE.Mesh | null; cine?: Cinematics; fill?: { pieces: number; tris: number } }

export function build(game: Game) {
  const v: Vista = {};
  (game as any).vista = v;
  plantQuarry(game);
  v.beyond = buildBeyond(game);
  buildNorthFace(game, v.beyond.group);
  v.ranges = buildRanges(game);
  buildRim(game);
  v.beams = buildBeams(game);
  if (v.beams) game.scene.add(v.beams);
  buildSeals(game);
  const info = (game as any).dressing?.info as { tris: number } | undefined, t0 = info?.tris ?? 0;
  v.fill = { pieces: buildThinBands(game), tris: (info?.tris ?? 0) - t0 };
}

export function start(game: Game) {
  const v = (game as any).vista as Vista;
  game.cratefall = startTraffic(game);
  startWeather(game);
  startMainspring(game);
  startWagonHoist(game);
  startHighland(game);
  v.cine = startCinematics(game);
  (game as any).cine = v.cine;
  // the plaza's trophy wall shows what the player has won (it is town dressing, started here with the rest)
  startTrophyWall(game);
}
