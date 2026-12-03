import * as THREE from 'three';
import { RAY_WORLD } from '../core/physics';
import type { Game } from '../game';
import type { PanelSpec } from '../ui/panels/common';
import { endingPanel } from '../ui/panels/ending';

/** The main quest's last job: handing it in to Brask is the end of the zone's story. */
const LAST = 'q_titan';
/** Set the moment the card first plays, so it plays once a save (the Tally Book can show it again). */
export const CARD_FLAG = 'zone_card';
/** Times the hero went down. Counted from this module on; `deaths_kept` marks a save counted from its first minute. */
export const DEATHS = 'deaths', DEATHS_KEPT = 'deaths_kept';

/**
 * The zone-complete card. When Cratefall is handed in the conversation gives way to a full-screen card
 * (ui/panels/ending.ts) with a fanfare and the run's numbers, over the speaker's close-up; its button returns
 * to play and the zone stays open. The After Hours headline (systems/overtime) waits for it, as it waits for
 * any open panel.
 */
export class Ending {
  private pending = -1;

  constructor(private game: Game) {
    const g = game, st = g.state;
    if (g.panels) (g.panels as unknown as { specs: Record<string, PanelSpec> }).specs.ending = endingPanel;
    // a save that is this young has every death in front of it, so its count is the whole run's
    if (!st.flag(DEATHS_KEPT) && st.d.playTime < 5 && !st.flag(DEATHS)) st.setFlag(DEATHS_KEPT, 1);
    st.events.on('playerDeath', () => st.setFlag(DEATHS, st.flag(DEATHS) + 1));
    st.events.on('questUpdate', (e) => {
      if (e.id !== LAST || st.d.quests[LAST]?.state !== 'done' || st.flag(CARD_FLAG)) return;
      st.setFlag(CARD_FLAG, 1); st.save();
      // a beat for the hand-in's own chime and Brask's nod, then the card
      this.pending = 1.1;
    });
    g.addSystem(this);
  }

  update(_dt: number, rdt: number) {
    const g = this.game;
    // the card has gone and the conversation with it: the closing shot
    if (this.giver && g.panels?.current !== 'ending' && !g.panels?.current) { this.frame(this.giver); this.giver = null; }
    if (this.pending < 0) return;
    if ((this.pending -= rdt) > 0) return;
    this.pending = -1;
    // the one who took the hand-in (still in the conversation's close-up behind the card)
    const talking = (g.npcs as unknown as { talking?: { x: number; z: number } | null } | null)?.talking;
    this.giver = talking ? { x: talking.x, z: talking.z } : null;
    this.show(true);
  }
  private giver: { x: number; z: number } | null = null;

  /**
   * Back in play after the card, the camera stands off the line between the hero and the giver, on its clearer
   * side, so the two read as two people a pace apart rather than one behind the other.
   */
  private frame(n: { x: number; z: number }) {
    const g = this.game, p = g.player.pos;
    if (Math.hypot(p.x - n.x, p.z - n.z) < 0.5) return;
    const behind = Math.atan2(p.x - n.x, p.z - n.z), head = new THREE.Vector3(p.x, p.y + 1.5, p.z), dir = new THREE.Vector3();
    let best = behind, room = -1;
    for (const off of [0.55, -0.55]) {
      const yaw = behind + off;
      dir.set(Math.sin(yaw), 0, Math.cos(yaw));
      const hit = g.physics.raycast(head, dir, 6, RAY_WORLD), free = hit ? hit.dist : 6;
      if (free > room + 0.25) { room = free; best = yaw; }
    }
    g.cameraRig.snap(best, 0.12);
  }

  /** Open the card; `first` is the hand-in itself (the fanfare plays in full). */
  show(first = false, over = false) { this.game.panels?.open('ending', { first }, over); }
}

export function start(game: Game) { (game as unknown as { ending: Ending }).ending = new Ending(game); }
