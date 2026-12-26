/**
 * One attempt at transferring the hall's load. The fight owns its lifetime.
 * Damage may open a joint but cannot do a rigger's work. Even a single blow
 * larger than the whole health bar can only advance one joint at a time.
 */
export class Relief {
  left = false;
  right = false;
  recalled = false;
  private evacuation = 0;
  get crewProgress() { return Math.min(1, this.evacuation / 6); }
  get crewClear() { return this.crewProgress === 1; }
  advance(dt: number) {
    if (this.recalled && !this.crewClear) this.evacuation += dt;
  }
  vented = false;

  release(phase: number, action: 'fist' | 'pylon' | 'bell' | 'vent'): boolean {
    if (phase === 1 && action === 'fist' && !this.left) this.left = true;
    else if (phase === 2 && action === 'pylon' && this.left && !this.right) this.right = true;
    else if (phase === 3 && action === 'bell' && this.right && !this.recalled) this.recalled = true;
    else if (phase === 3 && action === 'vent' && this.crewClear && !this.vented) this.vented = true;
    else return false;
    return true;
  }

  minHp(phase: number, maxHp: number): number {
    if (phase === 1) return Math.ceil(maxHp * 0.67) - Number(this.left);
    if (phase === 2) return Math.ceil(maxHp * 0.34) - Number(this.right);
    return this.vented ? 0 : 1;
  }

  instruction(phase: number) {
    if (phase === 1) return this.left ? 'Left jack locked · Break the grip' : 'Strike the planted fist';
    if (phase === 2) return this.right ? 'Right jack locked · Shed the casing' : 'Strike or use the lit pylon';
    if (!this.recalled) return 'Ring the crew bell by the entrance';
    if (!this.crewClear) return 'Crew crossing · Get to the vent';
    return this.vented ? 'Props locked · Cool the core' : 'Open the vent at the Titan’s feet';
  }
}
