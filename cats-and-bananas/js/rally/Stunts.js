// 🤸 Notices cool tricks: flips, big air and wheelies. Pure logic, easy to test.
// Feed it the car every physics step; it returns a list of tricks that just happened.
export class Stunts {
  constructor() { this.reset(); this.flips = 0; }
  reset() { this.air = 0; this.turn = 0; this.lastA = null; this.wheelie = 0; this.wheelieGiven = 0; }

  // car: { a, touching, wheels: [{touch}], vx }   (wheel 0 is the BACK wheel)
  step(car, dt) {
    const out = [];
    if (this.lastA == null) this.lastA = car.a;
    const da = car.a - this.lastA;
    this.lastA = car.a;
    if (car.touching === 0 && !car.bodyTouch) {
      this.air += dt;
      this.turn += da;
    } else {
      // just landed
      if (this.air > 0) {
        const n = Math.floor((Math.abs(this.turn) + 0.7) / (Math.PI * 2));
        if (n > 0 && !car.headHit) {
          this.flips += n;
          out.push({ kind: 'flip', n, back: this.turn < 0 });
        }
        if (this.air >= 1.1 && !car.headHit) out.push({ kind: 'air', secs: this.air });
      }
      this.air = 0; this.turn = 0;
    }
    // wheelie: back wheel down, front wheel up, moving
    const back = car.wheels[0], front = car.wheels[car.wheels.length - 1];
    if (back.touch && !front.touch && car.vx > 120) {
      this.wheelie += dt;
      if (this.wheelie >= 1.5 && this.wheelie - this.wheelieGiven >= 1.5) { this.wheelieGiven = this.wheelie; out.push({ kind: 'wheelie', secs: this.wheelie }); }
    } else { this.wheelie = 0; this.wheelieGiven = 0; }
    return out;
  }
}
