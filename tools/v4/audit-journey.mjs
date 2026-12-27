// Verify the reloads separately from the end card. Every receipt contains the
// incoming storage bytes and a full copy of the sheet on the next title screen.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { isDeepStrictEqual as equal } from 'node:util';
import { checkReceipt } from './ios-journey.mjs';

const chapters = [1, 4, 8];

export function auditInterruptions(build, report, events, receiptFor) {
  const issues = [], reloads = [], pages = new Set();
  const check = (ok, why) => { if (!ok) issues.push(why); };
  const id = build.runId;
  check(id && id === report.runId && build.url === report.url && build.controller === 'scripted' &&
    report.startMode === 'fresh' && report.boost === 1, 'Expected one fresh, unboosted journey');
  check(equal(build.plannedInterruptions, chapters), 'Unexpected interruption plan');
  check(report.reloads === chapters.length && report.restores === 0, 'Unexpected reload or archive restore count');

  let page, pending, previous = -1, seen = 0;
  for (const row of events) {
    const time = Date.parse(row.timestamp);
    check(row.runId === id && time >= previous && Number.isSafeInteger(row.page), 'Unmatched or out-of-order sample');
    previous = time;
    if (!equal(row.faults, []) || row.event === 'error') {
      issues.push('Page error at ' + row.timestamp);
      break;
    }
    if (row.event === 'title') {
      const fresh = !pages.size;
      check(!pages.has(row.page) && row.entry === build.entry && row.url === build.url &&
        row.resumed === !fresh && !row.unplanned, 'Unexpected title at ' + row.timestamp);
      pages.add(page = row.page);
      if (fresh) {
        check(!row.interruption, 'First title has an interruption');
        continue;
      }
      if (!pending) {
        issues.push('Reload without a matching request');
        continue;
      }
      const chapter = pending.chapter;
      pending = undefined;
      const ticket = chapters.includes(chapter) && receiptFor(chapter);
      if (!ticket || ticket.runId !== id || ticket.timestamp !== row.timestamp ||
          ticket.first?.chapter !== chapter || row.interruption?.chapter !== chapter) {
        issues.push('Missing or mismatched chapter ' + chapter + ' receipt');
        continue;
      }

      const { first, live } = ticket;
      const input = JSON.parse(ticket.incoming);
      // The earlier tick can predate pagehide. Only monotone progress
      // has to survive that interval. At the title check every field.
      const result = checkReceipt(first, input, live);
      check(equal(ticket.stored, result.stored) && equal(ticket.loaded, result.loaded) &&
        equal(row.interruption.issues, result.issues) && equal(ticket.issues, result.issues),
        'Receipt summary mismatch at chapter ' + chapter);
      for (const issue of result.issues) issues.push('Chapter ' + chapter + ' ' + issue);
      const fields = new Set([...Object.keys(input), ...Object.keys(live)]);
      const changed = [...fields].filter(key => !equal(input[key], live[key]));
      if (changed.length) issues.push('Chapter ' + chapter + ' changed at title: ' + changed.join(', '));
      reloads.push({ chapter, fields: fields.size, changed, level: input.level, xp: input.xp,
        scrip: input.scrip, paid: result.stored.paid, playTime: input.playTime });
      continue;
    }

    if (page === undefined || row.event !== 'tick' || !row.status?.ok || page !== row.page || pending) {
      issues.push('Unexpected sample at ' + row.timestamp);
      break;
    }
    seen++;
    if (row.reload) {
      check(row.chapter === chapters[reloads.length] && row.safe && !row.hidden && !row.status.done,
        'Unexpected interruption after chapter ' + row.chapter);
      pending = row;
    }
  }
  check(!pending && pages.size === chapters.length + 1 && equal(reloads.map(r => r.chapter), chapters), 'Incomplete interruption sequence');
  const last = events.at(-1);
  check(last?.status?.done && last.status.outcome === 'complete' && report.outcome?.result === 'complete' &&
    last.reloads === report.reloads, 'Missing final sample');
  return { id, pages: pages.size, samples: seen, reloads, issues };
}

export function auditSafariArchive(dir) {
  const read = name => JSON.parse(readFileSync(join(dir, name), 'utf8'));
  const events = readFileSync(join(dir, 'progress.ndjson'), 'utf8').trim().split('\n').map(line => JSON.parse(line));
  return auditInterruptions(read('build.json'), read('report.json'), events,
    n => read('states/interruption-' + String(n).padStart(2, '0') + '.json'));
}

if (import.meta.main) {
  const result = auditSafariArchive(process.argv[2]);
  console.log(JSON.stringify(result, null, 2));
  if (result.issues.length) process.exitCode = 1;
}
