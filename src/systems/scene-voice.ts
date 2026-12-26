import type { Engine } from '../core/audio';
import type { Game } from '../game';
import { SCRIPT, type SceneId } from './scene-script';
import { speech } from '../ui/speech';

// Vite enumerates just the names. No asset imports or requests at boot, and
// scenes with only a partial cast never request a missing take. The service
// worker caches these relative URLs on first use, including on subpath installs.
const files = new Set(import.meta.env ? Object.keys(import.meta.glob('/public/voice/*.mp3')) : []);

/** A changed line or recast role should fall back to captions until re-recorded.
 * Use this same name when exporting the trimmed, dry mono take to public/. */
export function sceneVoicePath(id: SceneId, index: number): string {
  const [, , actor, words] = SCRIPT[id].lines[index];
  return `voice/${id}-${index}-${slug(actor, words)}.mp3`;
}

const slug = (actor: string, words: string) =>
  (actor + ' ' + words).toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/-$/, '');

export function questVoicePath(id: string, side: 'intro' | 'outro', index: number, npc: string, words: string) {
  return `voice/${id}-${side}-${index}-${slug(npc, words)}.mp3`;
}

type Take = Promise<AudioBuffer | undefined>;
type Cue = { cancel?: () => void; controller?: AbortController };

/** An estimate of jaw opening over the next 35 ms of the dry take. Read a
 * few dozen mono samples from the buffer already in memory. This follows
 * breaths and pauses independently of caption speed or reduced motion. */
export function articulation(buffer: AudioBuffer, seconds: number) {
  const wave = buffer.getChannelData(0);
  const begin = Math.max(0, Math.floor(seconds * buffer.sampleRate));
  const end = Math.min(wave.length, begin + .035 * buffer.sampleRate);
  let sum = 0, count = 0;
  for (let i = begin; i < end; i += 21) {
    sum += wave[i] * wave[i];
    count++;
  }
  return Math.min(1, Math.max(0, Math.sqrt(sum / Math.max(1, count)) * 5.5 - .035));
}

async function load(ctx: AudioContext, url: string, signal: AbortSignal) {
  try {
    const res = await fetch(url, { signal });
    if (!res.ok) return;
    const bytes = await res.arrayBuffer();
    if (!signal.aborted) return await ctx.decodeAudioData(bytes);
  } catch { /* Offline, aborted on a skip, or undecodable. Captions stay on. */ }
}

export function start(game: Game) {
  if (game.hooks.sceneVoice) return;
  if (!files.size) {
    game.hooks.sceneVoice = () => undefined;
    return;
  }

  const engine = game.audio as Engine | null;
  let scene: SceneId | null = null;
  let batch: AbortController | undefined;
  const takes = new Map<number, Take>();
  let current: Cue | undefined;
  let duckAt = Infinity;

  function audible() {
    const { master, voice } = game.state.d.settings;
    return engine?.ready && master !== 0 && voice !== 0 && !document.hidden && !game.paused;
  }

  function stop() {
    const cue = current;
    current = undefined;
    duckAt = Infinity;
    speech.jaw = undefined;
    cue?.controller?.abort();
    cue?.cancel?.();
  }

  // Warm just this scene during its opening shot. Release the decoded samples
  // together on exit. An aborted fetch or decode cannot rejoin a later preview.
  function prepare(id: SceneId | null) {
    if (scene === id) return;
    stop();
    batch?.abort();
    takes.clear();
    scene = id;
    const ctx = engine?.ctx;
    if (!id || !ctx) return;
    batch = new AbortController();
    const { signal } = batch;
    SCRIPT[id].lines.forEach((_, index) => {
      const url = sceneVoicePath(id, index);
      if (files.has('/public/' + url)) takes.set(index, load(ctx, url, signal));
    });
  }

  // Short renewable holds let the score recover promptly after a skip.
  // The engine ducks music and ambience alone, preserving all warning cues.
  function duck(now: number) {
    engine?.duckHit(.95, .28);
    duckAt = now + .18;
  }

  game.addSystem({
    update() {
      const id = game.hooks.storyScene?.() ?? null;
      prepare(id && audible() ? id : null);
      if (current && !audible()) stop();
      if (!current?.cancel) return;
      const now = engine?.ctx?.currentTime;
      if (now !== undefined && now >= duckAt) duck(now);
    },
  });

  function play(take: Take, seconds: number, controller?: AbortController) {
    const ctx = engine?.ctx, bus = engine?.g?.voice;
    if (!ctx || !bus || !audible()) return;
    const cue: Cue = { controller };
    current = cue;
    const requested = performance.now();
    void take.then(buffer => {
      if (cue !== current) return;
      if (!buffer || !audible()) return stop();
      // Never chase a late download by skipping the opening syllables or
      // squeezing the delivery. Skip the whole take if it won't fit the shot.
      const late = (performance.now() - requested) / 1000;
      if (late > (controller ? .7 : .25) || buffer.duration + late > seconds) return stop();
      const source = ctx.createBufferSource(), gain = ctx.createGain();
      source.buffer = buffer;
      source.connect(gain);
      gain.connect(bus);
      source.onended = () => {
        source.disconnect();
        gain.disconnect();
        if (cue === current) {
          current = undefined;
          duckAt = Infinity;
          speech.jaw = undefined;
        }
      };
      const now = ctx.currentTime;
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(1, now + .005);
      source.start(now);
      speech.jaw = () => articulation(buffer, ctx.currentTime - now);
      cue.cancel = () => {
        const t = ctx.currentTime;
        gain.gain.cancelScheduledValues(t);
        gain.gain.setTargetAtTime(0, t, .004);
        source.stop(t + .024);
      };
      duck(now);
    }).catch(() => { if (current === cue) stop(); });
    return () => { if (cue === current) stop(); };
  }

  game.hooks.sceneVoice = (id: SceneId, index: number, actor: string, words: string, seconds: number) => {
    stop();
    const line = SCRIPT[id]?.lines?.[index];
    if (!audible() || !line || actor !== line[2] || words !== line[3] || !(seconds > 0)) return;
    prepare(id);
    const take = takes.get(index);
    return take && play(take, seconds);
  };

  // A player may accept or leave immediately. Request only the current
  // spoken beat, never queue anything behind it or delay a visible choice.
  game.hooks.questVoice = (id: string, side: 'intro' | 'outro', index: number, npc: string, words: string) => {
    if (scene || !audible() || !engine?.ctx) return;
    stop();
    const url = questVoicePath(id, side, index, npc, words);
    if (!files.has('/public/' + url)) return;
    const controller = new AbortController();
    return play(load(engine.ctx, url, controller.signal), Infinity, controller);
  };
}
