#!/usr/bin/env node
// Cuts the trailer from recorded frames, as tools/media/trailer/cuts.json says.
// trailer/make.mjs runs it, and the steps after it.
//
//   node tools/media/trailer/cut.mjs <frames dir> <out dir> [<edit>...] [--aspect l|p]
//
// <frames dir> holds <shot>-l (trailer/shoot.mjs), the title card's frames
// (card30-l for `card: "30"`) and trailer-<edit>.wav (render.mjs; without it
// the cut is silent). Writes <file>.mp4 (1920x1080), <file> being the edit's
// `file` or <name>-<edit>s: H.264 High, yuv420p, 30 fps, AAC 160k at -16 LUFS,
// faststart, at the edit's own crf, maxrate and bufsize. Then its poster,
// <file>-poster.jpg (the edit's `poster` beat, default the middle of the card)
// and a contact sheet (a frame every half second) in <frames dir>/_edit.
// `--aspect p` cuts -p takes to <file>-portrait.mp4 (1080x1920).
import { rmSync, readFileSync, readdirSync, existsSync, mkdirSync, writeFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const HERE = dirname(fileURLToPath(import.meta.url));
const FFMPEG = process.env.FFMPEG || 'ffmpeg';
const argv = process.argv.slice(2);
const ai = argv.indexOf('--aspect');
const ASPECTS = ai >= 0 ? [argv.splice(ai, 2)[1]] : ['l'];
if (argv.length < 2) { console.error('usage: cut.mjs <frames dir> <out dir> [<edit>...] [--aspect l|p]'); process.exit(1); }
const FR = resolve(argv[0]), OUT = resolve(argv[1]);
const cuts = JSON.parse(readFileSync(join(HERE, 'cuts.json'), 'utf8'));
const EDITS = argv.slice(2).length ? argv.slice(2) : Object.keys(cuts.edits);
const FPS = cuts.fps, PER_BEAT = (FPS * 60) / cuts.bpm;
const ff = (...a) => execFileSync(FFMPEG, ['-loglevel', 'error', '-y', ...a], { stdio: 'inherit' });
const work = join(FR, '_edit');
mkdirSync(OUT, { recursive: true }); mkdirSync(work, { recursive: true });

function framesOf(dir, start, n) {
  const d = join(FR, dir);
  const files = readdirSync(d).filter((f) => /\.(jpg|png)$/.test(f)).sort();
  if (start + n > files.length) throw new Error(`${dir}: wants frames ${start}..${start + n - 1}, has ${files.length}`);
  return files.slice(start, start + n).map((f) => join(d, f));
}

// One frame in a concat list. The framerate option matters: without it the demuxer stamps each JPEG at
// 25 fps, and the 30 fps encode then drops one frame in six and shows its neighbour twice.
const entry = (p) => `file '${p}'\noption framerate ${FPS}\nduration ${(1 / FPS).toFixed(6)}\n`;

// A shot's own `grade` (an ffmpeg filter chain: curves, eq, colorbalance) is burnt into copies of the
// frames it uses, made afresh on every cut so an old grade or an old take is never reused. The copies keep
// the shots' yuvj420p: another pixel format mid-list restarts the cut's filters, and its frame count.
function graded(name, files, grade) {
  const dir = join(work, 'grade-' + name), part = dir + '.txt';
  rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
  writeFileSync(part, files.map(entry).join('') + `file '${files[files.length - 1]}'\n`);
  ff('-f', 'concat', '-safe', '0', '-i', part, '-vf', grade, '-fps_mode', 'passthrough', '-frames:v', String(files.length),
    '-pix_fmt', 'yuvj420p', '-q:v', '1', '-qmin', '1', '-start_number', '0', join(dir, '%05d.jpg'));
  return files.map((_, i) => {
    const f = join(dir, String(i).padStart(5, '0') + '.jpg');
    if (!existsSync(f)) throw new Error(`${name}: the grade made ${i} of ${files.length} frames`);
    return f;
  });
}

for (const eid of EDITS) {
  const e = cuts.edits[eid];
  if (!e) throw new Error('no edit ' + eid + ' in cuts.json');
  for (const asp of ASPECTS) {
    const seq = [], log = [];
    let cardAt = -1;
    for (const s of e.shots) {
      const n = Math.round(s.beats * PER_BEAT);
      let fr, name;
      if (s.card) {
        // the card is PNG screenshots; the concat demuxer takes one image format, so it joins as JPEG
        // `card: true` is the plain card; `card: "30"` the variant shot as card30 (jobs.mjs)
        const cn = 'card' + (s.card === true ? '' : s.card);
        const src = join(FR, cn + '-' + asp), dst = join(FR, cn + '-' + asp + '-jpg');
        // (made again when the card was shot again: an old JPEG set would silently stand in for the new take)
        const stale = () => statSync(join(src, '00000.png')).mtimeMs > statSync(join(dst, '00000.jpg')).mtimeMs;
        if (!existsSync(dst) || readdirSync(dst).length < readdirSync(src).length || stale()) {
          mkdirSync(dst, { recursive: true });
          // (yuvj420p like the shots: a change of pixel format mid-list costs ffmpeg a frame, and the card comes up early)
          ff('-i', join(src, '%05d.png'), '-pix_fmt', 'yuvj420p', '-q:v', '1', '-qmin', '1', '-start_number', '0', join(dst, '%05d.jpg'));
        }
        fr = framesOf(cn + '-' + asp + '-jpg', s.in || 0, n); name = cn; cardAt = seq.length + Math.floor(n / 2);
      } else {
        fr = framesOf(`${s.shot}-${asp}`, asp === 'p' ? (s.pin ?? s.in) : s.in, n); name = s.shot;
        if (s.grade) fr = graded(`${eid}-${s.shot}-${asp}`, fr, s.grade);
      }
      log.push(`${(seq.length / FPS).toFixed(1).padStart(5)}s ${name} (${n} frames)`);
      seq.push(...fr);
    }
    const want = Math.round(e.beats * PER_BEAT);
    if (seq.length !== want) throw new Error(`${eid} ${asp}: ${seq.length} frames, want ${want}`);
    const lst = join(work, `${eid}-${asp}.txt`);
    // (frame times are set again by setpts below: the list's rounded durations drift, and cost the cut a frame)
    writeFileSync(lst, seq.map(entry).join(''));
    const size = asp === 'l' ? '1920:1080' : '1080:1920';
    const base = (e.file || `${cuts.name || 'trailer'}-${eid}s`) + (asp === 'l' ? '' : '-portrait');
    const out = join(OUT, base + '.mp4'), wav = join(FR, `trailer-${eid}.wav`), dur = seq.length / FPS;
    const sound = existsSync(wav);
    const cmd = ['-f', 'concat', '-safe', '0', '-i', lst, ...(sound ? ['-i', wav] : []),
      '-vf', `setpts=N/(${FPS}*TB),scale=${size}:flags=lanczos:in_range=pc:out_range=tv,fps=${FPS},format=yuv420p`, '-color_range', 'tv', '-frames:v', String(seq.length), '-t', dur.toFixed(3),
      // per edit: crf, maxrate, bufsize (trailer-30 runs near 10.5 Mbps)
      '-c:v', 'libx264', '-preset', 'slow', '-profile:v', 'high', '-crf', String(e.crf ?? 20), '-maxrate', e.maxrate ?? '3.5M', '-bufsize', e.bufsize ?? '7M',
      '-g', String(FPS), '-r', String(FPS), '-movflags', '+faststart'];
    // the game mixes for a phone speaker under play; a trailer stands alone, so it is brought to -16 LUFS
    if (sound) cmd.push('-c:a', 'aac', '-b:a', '160k', '-ar', '48000', '-af', `loudnorm=I=-16:TP=-1.5:LRA=11,afade=t=out:st=${(dur - 0.25).toFixed(3)}:d=0.25`);
    ff(...cmd, out);
    console.log(`${base}.mp4: ${dur.toFixed(1)} s, ${(statSync(out).size / 1e6).toFixed(1)} MB, ${sound ? 'sound' : 'silent'}`);
    for (const l of log) console.log('   ', l);
    const pf = e.poster !== undefined ? Math.round(e.poster * PER_BEAT) : cardAt >= 0 ? cardAt : Math.floor(seq.length / 2);
    ff('-i', seq[Math.min(seq.length - 1, pf)], '-vf', `scale=${size}:flags=lanczos`, '-q:v', '3', join(OUT, base + '-poster.jpg'));
    const cols = asp === 'l' ? 10 : 15, w = asp === 'l' ? 192 : 128, rows = Math.ceil(Math.floor(dur * 2) / cols);
    ff('-i', out, '-vf', `fps=2,scale=${w}:-1,tile=${cols}x${rows}`, '-frames:v', '1', join(work, base + '-sheet.jpg'));
  }
}
