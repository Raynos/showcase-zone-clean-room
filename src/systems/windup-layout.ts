import type { Input } from '../core/input';
import type { Hud } from '../ui/hud';
import { landscapeSeat, type Layout } from '../ui/layout';

type View = Pick<Hud, 'viewWidth' | 'viewHeight' | 'layout' | 'safe' | 'stickRest' | 'markerBounds'>;
type Grip = Pick<Input, 'isTouch' | 'mirror' | 'stick'>;

// Search up to a quarter turn either side of a blocked ray, in 3° steps.
const STEPS = 30, STEP = Math.PI/(2*STEPS);

/** Screen pixels. Reuse the HUD's LTRB format and one buffer across frames. */
export class WindupLayout {
  private boxes: number[] = [];
  private fixed = 0;
  private occupied = 0;
  private ui = 1;
  private layout?: Layout;
  private mirror = false;
  private cx = 0; private cy = 0;
  private l = 0; private t = 0; private r = 0; private b = 0;
  x = 0; y = 0;

  begin(view: View, input: Grip, chatOpen = false) {
    const { viewWidth: w, viewHeight: h, layout, safe: s } = view;
    const B = this.boxes;
    if (this.layout !== layout || this.mirror !== input.mirror || this.cx !== w/2 || this.cy !== h/2 ||
        this.l !== s.l || this.t !== s.t || this.r !== w-s.r || this.b !== h-s.b) {
      this.layout = layout; this.mirror = input.mirror;
      this.cx = w/2; this.cy = h/2;
      this.l = s.l; this.t = s.t; this.r = w-s.r; this.b = h-s.b;
      B.length = 0;
      // Protect Rook and the reticle even on a short phone.
      const shoulder = Math.min(w*.105, h*.079);
      B.push(w/2-shoulder, h*.44, w/2+shoulder, h*.78);
      const { ui, acts: k } = layout.scale(w,h);
      this.ui = ui;
      if (layout.form === 'desktop') {
        // The unit frame sits above the hotbar, chat and micro menu.
        const mid = (this.l+this.r)/2;
        B.push(0, this.b-(layout.slots.status.y! - 4)*ui, w, h,
          mid-210*ui, this.b-layout.slots.cast.y!*ui, mid+210*ui, h);
      } else {
        // The cached measurement can predate a rotation, mirror or weapon swap.
        const edge = input.mirror ? this.l : this.r, dir = input.mirror ? 1 : -1;
        const flank = (w*.3 - (input.mirror ? s.l : s.r))/k;
        const land = layout.form === 'landscape';
        for (const seat of layout.acts.seats) {
          const [,x,y,d] = land ? landscapeSeat(seat, flank) : seat;
          this.reserve(edge + dir*x*k, this.b-y*k, Math.max(22,d*k/2));
        }
        for (const [,x,y,d] of layout.acts.far ?? []) {
          this.reserve((input.mirror ? this.r : this.l) - dir*x*k,
            this.b-(land && this.b-this.t<316 ? 96 : y)*k, Math.max(22,d*k/2));
        }
        const focus = layout.slots.focus, size = Math.max(1,k);
        this.reserve(edge + dir*(focus.x!+22)*size, this.b-focus.y!*k-22*size, 22*size);
        if (land) B.push(0, this.b-35*ui, w, h);
        else B.push(0, 0, w, this.t+45*ui, 0, this.b-62*k, w, h);
      }
      this.fixed = B.length;
    }
    B.length = this.fixed;
    if (input.isTouch && layout.stick) {
      const a = input.stick, rest = view.stickRest;
      if (a.active) this.reserve(a.ox, a.oy, 66);
      else this.reserve(rest.x, rest.y, 62*rest.scale);
    }
    if (chatOpen && layout.form === 'desktop') {
      const log = layout.slots.log;
      const width = (log.x! + log.w!)*this.ui;
      B.push(input.mirror ? this.r-width : this.l, this.b-(log.y!+212)*this.ui,
        input.mirror ? this.r : this.l+width, this.b);
    }
    const hud = view.markerBounds;
    for (let i = 0; i < hud.length; i++) B.push(hud[i]);
    this.occupied = B.length;
  }

  private reserve(x: number, y: number, r: number) {
    this.boxes.push(x-r, y-r, x+r, y+r);
  }

  /** Follow the exact ray in from the safe edge. If blocked, jump to the
   * near face of the obstructing rectangle and check its neighbours. */
  private reach(dx: number, dy: number, pad: number, spacing: number) {
    let k = Math.min(dx ? ((dx>0 ? this.r-pad : this.l+pad)-this.cx)/dx : Infinity,
      dy ? ((dy>0 ? this.b-pad : this.t+pad)-this.cy)/dy : Infinity);
    const B = this.boxes, end = spacing ? B.length : this.occupied;
    while (k > 0) {
      const x = this.cx+dx*k, y = this.cy+dy*k;
      let next = k;
      for (let i = 0; i < end; i+=4) {
        const gap = i < this.occupied ? pad : spacing;
        if (x+gap <= B[i] || x-gap >= B[i+2] || y+gap <= B[i+1] || y-gap >= B[i+3]) continue;
        const u = dx ? ((dx>0 ? B[i]-gap : B[i+2]+gap)-this.cx)/dx : -Infinity;
        const v = dy ? ((dy>0 ? B[i+1]-gap : B[i+3]+gap)-this.cy)/dy : -Infinity;
        next = Math.min(next, Math.max(u,v)-.5);
      }
      if (next === k) return k;
      k = next;
    }
    return 0;
  }

  /** If the whole ray is occupied, fan out to either side. Only the anchor
   * moves; the arrow still points at the attacker. Separate simultaneous tells. */
  place(dx: number, dy: number, elite: boolean) {
    // Rear corners sweep just under 25px (30px elite). Reserve the full
    // pulse from frame one so the growing arrow never changes seats.
    const pad = elite ? 32 : 28;
    // In a tight pack only the arrows can share space. Leave controls alone.
    if (!this.find(dx,dy,pad,pad) && !this.find(dx,dy,pad,6) && !this.find(dx,dy,pad,0)) {
      this.x = dx < 0 ? this.l+pad : this.r-pad;
      this.y = this.cy;
    }
    this.reserve(this.x, this.y, pad);
  }

  private find(dx: number, dy: number, pad: number, spacing: number) {
    const min = Math.min(this.cx, this.cy)*.48;
    let best = 0, base = 0;
    // Fixed steps keep a displaced arrow still during small changes of bearing.
    for (let i = 0; i <= STEPS*2; i++) {
      if (i === 1) base = Math.round(Math.atan2(dy,dx)/STEP);
      const a = (base + (i%2 ? (i-1)/2 : -i/2))*STEP;
      const x = i ? Math.cos(a) : dx, y = i ? Math.sin(a) : dy;
      const k = this.reach(x,y,pad,spacing);
      if (!k) continue;
      const sameSide = dx*x >= -1e-6 && dy*y >= -1e-6;
      if (sameSide && k >= min) {
        this.x = this.cx+x*k; this.y = this.cy+y*k;
        return true;
      }
      const score = (sameSide ? 2 : 1) * (dx*x+dy*y);
      if (score > best) {
        this.x = this.cx+x*k; this.y = this.cy+y*k;
        best = score;
      }
    }
    return best > 0;
  }
}
