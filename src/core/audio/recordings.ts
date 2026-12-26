import type { MusicState } from './music';

export function recording(state: MusicState, intensity: number, arena: boolean) {
  switch (state) {
    case 'none': case 'victory': return null;
    case 'town': case 'title': return 'town';
    case 'boss': case 'boss3': return arena ? 'titan' : 'foreman';
    case 'gauntlet': return 'works';
    case 'dungeon': return 'vault';
    case 'combat': return 'brood';
    case 'storm': case 'night': return state;
    case 'wild': return 'west';
    case 'band1': case 'band2': case 'band3': return intensity >= 1.5 ? 'brood' : 'low';
    case 'band4': case 'band5': return intensity >= 1.5 ? 'works' : 'high';
    case 'band6': return intensity >= 1.5 ? 'foreman' : 'high';
  }
}


export type ScoreWeather = 'night' | 'storm' | null;
type TrackName = NonNullable<ReturnType<typeof recording>> | 'strain' | 'squall' | 'afterdark';
type Performance = { source: AudioBufferSourceNode; volume: GainNode; name: TrackName };
type TrackSource = (s: AudioScheduledSourceNode) => void;

/** A single part of the score. A fetch and its decode share the same identity,
 * so even a slow decode finishing after a skip cannot re-enter the mix. */
class Part {
  private live?: Performance;
  private desired: TrackName | null = null;
  private pending?: AbortController;
  private settle = 0;
  private retry = 0;
  private level = 0;

  constructor(private ctx: AudioContext, private bus: AudioNode, private track?: TrackSource) {}

  update(name: TrackName | null, level: number, settle: number, release = .32) {
    const now = this.ctx.currentTime;
    if (name !== this.desired) {
      this.desired = name;
      this.pending?.abort();
      this.pending = undefined;
      this.settle = now + settle;
      this.retry = 0;
      if (!name) this.fade(release);
    }
    if (level !== this.level) {
      this.level = level;
      if (this.live?.name === name) {
        const gain = this.live.volume.gain;
        const current = gain.value;
        gain.cancelScheduledValues(now);
        gain.setValueAtTime(current, now);
        gain.setTargetAtTime(level, now, .28);
      }
    }
    if (name && this.live?.name !== name && !this.pending && now >= this.settle && now >= this.retry) {
      this.pending = new AbortController();
      void this.open(name, this.pending);
    }
    return !!this.live;
  }

  private fade(seconds: number) {
    if (!this.live) return;
    const { source, volume } = this.live;
    const t = this.ctx.currentTime, current = volume.gain.value;
    volume.gain.cancelScheduledValues(t);
    volume.gain.setValueAtTime(current, t);
    volume.gain.linearRampToValueAtTime(0, t + seconds);
    source.stop(t + seconds + .02);
    this.live = undefined;
  }

  private async open(name: TrackName, job: AbortController) {
    const timeout = setTimeout(() => job.abort(), 8000);
    try {
      const response = await fetch('score/' + name + '.mp3', { signal: job.signal });
      if (!response.ok) throw new Error('Score pack unavailable');
      const bytes = await response.arrayBuffer();
      if (job.signal.aborted) return;
      const buffer = await this.ctx.decodeAudioData(bytes);
      if (job.signal.aborted) return;
      const source = this.ctx.createBufferSource(), volume = this.ctx.createGain();
      source.buffer = buffer;
      source.loop = true;
      source.connect(volume);
      volume.connect(this.bus);
      source.onended = () => { source.disconnect(); volume.disconnect(); };
      const t = this.ctx.currentTime;
      volume.gain.setValueAtTime(0, t);
      volume.gain.linearRampToValueAtTime(this.level, t + 1.1);
      source.start();
      this.track?.(source);
      this.fade(1.15);
      this.live = { source, volume, name };
    } catch { /* Leave the local score in charge if a pack is absent. */ }
    finally {
      clearTimeout(timeout);
      if (this.pending === job) {
        this.pending = undefined;
        if (this.live?.name !== name) {
          this.fade(.65);
          this.retry = this.ctx.currentTime + 45;
        }
      }
    }
  }
}

/** At rest only the local theme is decoded. Two short, unpitched mono
 * accompaniments can add pressure and weather without replacing the tune. */
export class Recordings {
  private theme: Part;
  private weather: Part;
  private rhythm: Part;

  constructor(ctx: AudioContext, bus: AudioNode, track?: TrackSource) {
    this.theme = new Part(ctx, bus, track);
    this.weather = new Part(ctx, bus, track);
    this.rhythm = new Part(ctx, bus, track);
  }

  update(state: MusicState, intensity: number, arena: boolean, weather: ScoreWeather = null) {
    const theme = recording(state, intensity, arena);
    const sounding = this.theme.update(theme, .64 + .055 * intensity, state === 'title' ? 1.4 : .38);
    const layer = sounding && weather && state.startsWith('band');
    this.weather.update(layer ? weather === 'storm' ? 'squall' : 'afterdark' : null, weather === 'storm' ? .22 : .17, .45, theme ? 1.1 : .32);
    const pressure = sounding && intensity > 0 && state !== 'title';
    this.rhythm.update(pressure ? 'strain' : null, .15 + intensity * .09, .15, theme ? .88 : .32);
    return sounding;
  }
}
