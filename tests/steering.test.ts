import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { Input } from '../src/core/input';

// Native WebKit supplied this pair in the two-thumb Simulator check.
// Keep the canvas and window listeners separate, as they are on the phone.
function controls() {
  const canvas = new EventTarget();
  const page = Object.assign(new EventTarget(), { innerWidth: 402, innerHeight: 874 });
  Object.assign(globalThis, {
    window: page, document: new EventTarget(), matchMedia: () => ({matches: true}),
  });
  const input = new Input(canvas as HTMLCanvasElement);
  function finger(id: number) {
    return (type: string, x = 82, y = 654) => {
      const e = Object.assign(new Event('pointer' + type), {
        pointerId: id, pointerType: 'touch', button: 0, clientX: x, clientY: y,
      });
      (type === 'down' ? canvas : page).dispatchEvent(e);
      input.update(1 / 60);
    };
  }
  return { input, page, finger };
}

for (const id of [-911294421, 0, 118]) {
  test(`movement keeps the original finger ${id} while another thumb looks`, () => {
    const { input, finger } = controls();
    const walk = finger(id), steer = finger(id + 1);
    walk('down');
    walk('move', 82, 590);
    assert.equal(input.holdingMove, true);
    assert.equal(input.moveY, 1);
    steer('down', 161, 551);
    steer('move', 91, 558);
    assert.equal(input.moveY, 1);
    assert.equal(input.holdingLook, true);
    steer('up');
    assert.equal(input.holdingMove, true);
    assert.equal(input.holdingLook, false);
    walk('cancel');
    assert.equal(input.moveY, 0);
    assert.equal(input.holdingMove, false);
  });
}

test('only a still-held thumb resumes after a panel, never after a replacement or focus loss', () => {
  const { input, page, finger } = controls();
  const first = finger(-911294421), next = finger(-911294420);
  first('down');
  input.uiCapture = true;
  input.cancelTouches();
  first('move', 82, 590);
  assert.equal(input.holdingMove, false);
  input.uiCapture = false;
  first('move', 82, 575);
  assert.equal(input.holdingMove, true);
  input.cancelTouches();
  next('down');
  next('up');
  first('move', 100, 550);
  assert.equal(input.holdingMove, false);
  first('up');
  next('down');
  page.dispatchEvent(new Event('blur'));
  next('move', 20, 550);
  assert.equal(input.holdingMove, false);
});
