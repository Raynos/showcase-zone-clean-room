// Custodian side only. No feedback to the judge. Never grants a pass.
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';

export function check(order, rows) {
  assert(Array.isArray(rows) && rows.length === order.length,'Expected one row per ID');
  const byId = new Map(rows.map(r=>[r.id,r]));
  const winners = new Map(), issues = [], review = [];
  for (const job of order) {
    const r = byId.get(job.id);
    assert(r && ['A','B','tie'].includes(r.pick), 'Missing ID or invalid pick '+job.id);
    assert(typeof r.reason==='string' && r.reason.trim() && Array.isArray(r.evidence) && r.evidence.length, 'Missing reasoning '+job.id);
    for(const e of r.evidence) {
      assert(['A','B','both'].includes(e.side) && Number.isInteger(e.first) && Number.isInteger(e.last)
        && e.first>=0 && e.first<=e.last && e.last<=89 && typeof e.observation==='string'
        && e.observation.trim(),'Invalid citation '+job.id);
    }
    if(job.expected && r.pick!==job.expected) issues.push(job.id+' incorrect outcome');
    const winner=r.pick==='tie'?'tie':job[r.pick.toLowerCase()];
    if(winners.has(job.scene) && winners.get(job.scene)!==winner) issues.push(job.id+' inconsistent reversal');
    winners.set(job.scene,winner);
    if(job.expected && job.expected!=='tie'){
      const side=job.expected==='A'?'B':'A';
      const windows={road:[[22,76]],street:[[26,75]],turn:[[20,65]],strike:[[20,39],[60,79]]};
      if(!r.evidence.some(e=>(e.side===side||e.side==='both') &&
        windows[job.scene].some(([lo,hi])=>e.first<=hi && e.last>=lo)))
        issues.push(job.id+' no citation covering the event on the affected side');
    }
    review.push({id:job.id,reference:job.detail,answer:r});
  }
  return {status:issues.length?'failed':'pending independent evidence review',issues,review};
}

if(import.meta.main){
  process.umask(0o077);
  const [seed,file]=process.argv.slice(2);
  assert.match(seed,/^[a-f0-9]{24}$/);
  const root='/tmp/v4calibration', dir=join(root,'private',seed);
  assert(!existsSync(join(dir,'retired.json')),'Retired issue. Do not administer or score.');
  const {order}=JSON.parse(readFileSync(join(dir,'key.json')));
  const attempts=join(dir,'attempts');
  mkdirSync(attempts,{recursive:true});
  const attempt=mkdtempSync(join(attempts,'entry-'));
  const raw=readFileSync(file);
  writeFileSync(join(attempt,'submission.txt'),raw);
  let report;
  try {
    const manifest=JSON.parse(readFileSync(join(dir,'checksums.json')));
    for(const [name,h] of Object.entries(manifest)){
      const data=readFileSync(join(root,'review-'+seed.slice(0,6),name));
      assert.equal(createHash('sha256').update(data).digest('hex'),h,'Media mismatch '+name);
    }
    report=check(order,JSON.parse(raw));
  } catch(err) { report={status:'invalid',issues:[err.message]}; }
  writeFileSync(join(attempt,'review.json'),JSON.stringify(report,null,2)+'\n');
  console.log(attempt,report.status);
  if(report.issues.length) process.exitCode=1;
}
