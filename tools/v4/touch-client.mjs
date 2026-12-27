// Standalone player's copy. The operator supplies a private socket path at launch.
import { connect } from 'node:net';
import { renameSync, writeFileSync } from 'node:fs';

const args = process.argv.slice(2);
if (!args.length || args[0] === 'help') {
  console.log(`Start with node touch.mjs shot. Use one command at a time.
  node touch.mjs shot | detail | tap X Y | press X Y MS
  swipe X Y X2 Y2 MOVE_MS
  drag X Y X2 Y2 MOVE_MS [END_HOLD_MS [START_HOLD_MS]]
  pair GESTURE + GESTURE
  repeat COUNT GAP_MS GESTURE
Each successful command replaces screen.png. Use 402 × 714 coordinates
even for 2× detail. Safe range 14–388, 6–706. Times are milliseconds.
Press 40–6000, move 40–3000, end hold 0–6000, start hold 0–2000.
Repeat 2–8 times with gaps of 50–2000. Total requested time at most 12 s.`);
} else {
  const socket = connect('__PRIVATE_SOCKET__');
  const chunks = [];
  socket.setTimeout(45_000, () => socket.destroy(Error('timeout')));
  socket.on('connect', () => socket.end(JSON.stringify(args)));
  socket.on('data', chunk => chunks.push(chunk));
  socket.on('error', () => { console.error('Session unavailable. Do not retry a gesture blindly.'); process.exitCode = 1; });
  socket.on('end', () => {
    const bytes = Buffer.concat(chunks);
    if (bytes[0] !== 137 || bytes.toString('ascii', 1, 4) !== 'PNG') {
      console.error(bytes.toString() || 'Session ended'); process.exitCode = 1; return;
    }
    const tmp = '.screen-' + process.pid;
    writeFileSync(tmp, bytes, { mode: 0o600, flag: 'wx' });
    renameSync(tmp, 'screen.png');
    console.log('screen.png', bytes.readUInt32BE(16), bytes.readUInt32BE(20));
  });
}
