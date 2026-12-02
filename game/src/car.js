// Player car physics: acceleration, speed-sensitive steering, handbrake
// drift, off-track drag and wall scrapes.
import { nearestSample, surfaceAt, clampToWall, CHECKPOINTS, SAMPLE_COUNT } from './track.js';

export const CAR_LENGTH = 34;
export const CAR_WIDTH = 18;

export class Car {
  constructor(spec, x, y, heading) {
    this.spec = spec;
    this.name = spec.name;
    this.x = x;
    this.y = y;
    this.heading = heading;
    this.speed = 0;
    this.steer = 0;
    this.drifting = false;
    this.skidding = false;
    this.scraping = false;
    this.offTrack = false;
    this.lap = 1;
    this.nextCheckpoint = 1;
    this.progress = 0;
    this.lastSample = 0;
    this.lapStartTime = 0;
    this.lastLapTime = null;
    this.bestLap = null;
    this.finished = false;
    this.finishTime = null;
    this.skidMarks = [];
    this.dust = [];
    this.sparks = [];
    this.prevRearL = null;
    this.prevRearR = null;
  }

  // Monotonic race progress in samples, so positions stay stable across the
  // start line and a car can never gain by driving backwards.
  updateProgress() {
    const { index } = nearestSample(this.x, this.y);
    let delta = index - this.lastSample;
    if (delta < -SAMPLE_COUNT / 2) delta += SAMPLE_COUNT;
    if (delta > SAMPLE_COUNT / 2) delta -= SAMPLE_COUNT;
    this.progress += delta;
    this.lastSample = index;
    return index;
  }

  // Advance the checkpoint chain; crossing checkpoint 0 completes a lap.
  // A checkpoint counts when the car drives within 85 px of its point on the
  // centreline — past the wall line, so a car scraping the wall still counts,
  // but far inside the 450 px gap to the next checkpoint.
  checkCheckpoints(now, onLap) {
    const cp = this.nextCheckpoint;
    const target = CHECKPOINTS[cp];
    const dx = this.x - target.x;
    const dy = this.y - target.y;
    if (dx * dx + dy * dy < 85 * 85) {
      if (cp === 0) {
        const lapTime = now - this.lapStartTime;
        this.lastLapTime = lapTime;
        if (this.bestLap === null || lapTime < this.bestLap) this.bestLap = lapTime;
        this.lap += 1;
        this.lapStartTime = now;
        if (onLap) onLap(this, lapTime);
      }
      this.nextCheckpoint = (cp + 1) % 8;
    }
  }

  drive(input, dt) {
    const s = this.spec;
    const forward = Math.cos(this.heading);
    const right = Math.sin(this.heading);

    // Throttle / brake / reverse.
    if (input.up) this.speed += s.accel * dt;
    else if (input.down) this.speed -= (this.speed > 20 ? 620 : 260) * dt;
    else this.speed -= Math.sign(this.speed) * 90 * dt;
    if (this.speed > s.topSpeed) this.speed = s.topSpeed;
    if (this.speed < -130) this.speed = -130;
    if (Math.abs(this.speed) < 4 && !input.up && !input.down) this.speed = 0;

    // Steering bites less the faster the car goes.
    const speedRatio = Math.min(1, Math.abs(this.speed) / s.topSpeed);
    const steerAuthority = (1.9 - 0.95 * speedRatio) * s.grip;
    const steerTarget = (input.left ? -1 : 0) + (input.right ? 1 : 0);
    this.steer += (steerTarget - this.steer) * Math.min(1, dt * 10);
    const driftBoost = input.handbrake && Math.abs(this.speed) > 120 ? 1.55 : 1;
    this.heading += this.steer * steerAuthority * driftBoost * Math.sign(this.speed || 1) * dt * (0.35 + 0.65 * speedRatio);
    this.drifting = input.handbrake && Math.abs(this.speed) > 120 && this.steer !== 0;
    this.skidding = this.drifting || (Math.abs(this.steer) > 0.7 && speedRatio > 0.75);

    // Move, then resolve the surface under the car.
    this.x += Math.cos(this.heading) * this.speed * dt;
    this.y += Math.sin(this.heading) * this.speed * dt;
    const surface = surfaceAt(this.x, this.y);
    this.offTrack = surface !== 'asphalt';
    if (surface === 'runoff') {
      this.speed *= Math.max(0, 1 - 1.6 * dt);
    }
    if (surface === 'wall') {
      const fixed = clampToWall(this.x, this.y);
      this.x = fixed.x;
      this.y = fixed.y;
      if (Math.abs(this.speed) > 60) {
        this.scraping = true;
        this.spawnSparks();
      }
      this.speed *= 0.55;
      this.heading += (Math.random() - 0.5) * 0.02;
    } else {
      this.scraping = false;
    }
    if (this.drifting) this.speed *= Math.max(0, 1 - 0.35 * dt);

    this.leaveMarks(dt);
    this.updateEffects(dt);
    return { forward, right };
  }

  wheelPositions() {
    const c = Math.cos(this.heading);
    const s = Math.sin(this.heading);
    const back = -CAR_LENGTH / 2 + 3;
    const side = CAR_WIDTH / 2 - 2;
    return {
      left: [this.x + back * c - (-side) * s, this.y + back * s + (-side) * c],
      right: [this.x + back * c - side * s, this.y + back * s + side * c],
    };
  }

  leaveMarks(dt) {
    if (!this.skidding) {
      this.prevRearL = null;
      this.prevRearR = null;
      return;
    }
    const wheels = this.wheelPositions();
    if (this.prevRearL) {
      this.skidMarks.push({ x1: this.prevRearL[0], y1: this.prevRearL[1], x2: wheels.left[0], y2: wheels.left[1], life: 1 });
      this.skidMarks.push({ x1: this.prevRearR[0], y1: this.prevRearR[1], x2: wheels.right[0], y2: wheels.right[1], life: 1 });
    }
    this.prevRearL = wheels.left;
    this.prevRearR = wheels.right;
    if (this.drifting && Math.random() < 0.6) {
      this.dust.push({ x: wheels.left[0], y: wheels.left[1], r: 3 + Math.random() * 4, life: 1, vx: (Math.random() - 0.5) * 30, vy: (Math.random() - 0.5) * 30 });
    }
    if (this.skidMarks.length > 400) this.skidMarks.splice(0, this.skidMarks.length - 400);
  }

  spawnSparks() {
    for (let i = 0; i < 6; i++) {
      this.sparks.push({
        x: this.x,
        y: this.y,
        vx: (Math.random() - 0.5) * 260,
        vy: (Math.random() - 0.5) * 260,
        life: 0.35 + Math.random() * 0.25,
      });
    }
  }

  updateEffects(dt) {
    for (const m of this.skidMarks) m.life -= dt * 0.12;
    this.skidMarks = this.skidMarks.filter((m) => m.life > 0);
    for (const d of this.dust) {
      d.life -= dt * 1.6;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.r += dt * 10;
    }
    this.dust = this.dust.filter((d) => d.life > 0);
    for (const p of this.sparks) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.92;
      p.vy *= 0.92;
    }
    this.sparks = this.sparks.filter((p) => p.life > 0);
  }

  resetToGrid(x, y, heading) {
    this.x = x;
    this.y = y;
    this.heading = heading;
    this.speed = 0;
    this.steer = 0;
    this.lap = 1;
    this.nextCheckpoint = 1;
    this.progress = 0;
    this.lastSample = 0;
    this.lapStartTime = 0;
    this.lastLapTime = null;
    this.bestLap = null;
    this.finished = false;
    this.finishTime = null;
    this.skidMarks = [];
    this.dust = [];
    this.sparks = [];
  }
}
