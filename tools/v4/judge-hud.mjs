import assert from 'node:assert/strict';

// Screen coordinates may legitimately differ between lenses. Player-facing
// information, including short plate or distance changes, must match exactly.
export function matchedHud(left, right) {
  assert.equal(left.length,90);
  assert.equal(right.length,90);
  return left.map((row,i)=>{
    const a=row.hud, b=right[i].hud;
    assert(a && b && a.onScreen && b.onScreen && row.shown && right[i].shown &&
      a.opacity===1 && b.opacity===1 && a.text.trim(), 'Hidden or missing marker at '+i);
    assert.deepEqual(a,b,'Unmatched guidance at '+i);
    return a;
  });
}
