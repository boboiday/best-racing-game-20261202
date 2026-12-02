// Rival AI: follow the racing line, brake for corners, and rubber-band gently
// so the field stays close for the whole race.
import { SAMPLES, HEADINGS, SAMPLE_COUNT, START_SAMPLE, curvatureAhead, nearestSample } from './track.js';

function angleDiff(a, b) {
  let d = b - a;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d < -Math.PI) d += 2 * Math.PI;
  return d;
}

export class RivalDriver {
  constructor(car, laneOffset) {
    this.car = car;
    this.laneOffset = laneOffset;
    this.targetSpeed = car.spec.topSpeed;
  }

  // Steer toward a point a little way up the racing line, at this car's lane.
  update(dt, playerProgress) {
    const car = this.car;
    const { index, lateral } = nearestSample(car.x, car.y);
    const lookahead = 14 + Math.floor(Math.abs(car.speed) / 40);
    const targetIdx = (index + lookahead) % SAMPLE_COUNT;
    const tx = SAMPLES[targetIdx][0];
    const ty = SAMPLES[targetIdx][1];
    const th = HEADINGS[targetIdx];
    // Lane offset: to the left of the direction of travel.
    const aimX = tx - Math.sin(th) * this.laneOffset;
    const aimY = ty + Math.cos(th) * this.laneOffset;
    const desired = Math.atan2(aimY - car.y, aimX - car.x);
    const turn = angleDiff(car.heading, desired);

    // Corner speed: the tighter the road ahead, the earlier the braking.
    const bend = curvatureAhead(index, 26);
    const cornerSpeed = Math.max(150, car.spec.topSpeed - bend * 620);
    let cruise = Math.min(car.spec.topSpeed, cornerSpeed);

    // Rubber-banding: a rival far ahead of the player eases off, one far
    // behind finds a little extra, so the field never strings out.
    const gap = playerProgress - car.progress;
    if (gap > SAMPLE_COUNT * 0.6) cruise *= 1.07;
    else if (gap < -SAMPLE_COUNT * 0.6) cruise *= 0.93;
    this.targetSpeed = cruise;

    const input = {
      up: car.speed < cruise,
      down: car.speed > cruise + 30,
      left: turn < -0.06,
      right: turn > 0.06,
      handbrake: false,
    };
    // Steer from the sign of the angle error; the car's own smoothing in
    // drive() keeps the line tracking from zig-zagging.
    car.drive(input, dt);
    return { lateral, turn };
  }
}

// Place the four cars on the grid: two rows behind the start line, the
// player on pole at the front inside.
export function gridSlots() {
  const slots = [];
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 2; col++) {
      const idx = (START_SAMPLE - 6 - row * 8 + SAMPLE_COUNT) % SAMPLE_COUNT;
      const s = SAMPLES[idx];
      const h = HEADINGS[idx];
      const lat = col === 0 ? -16 : 16;
      slots.push({
        x: s[0] - Math.sin(h) * lat,
        y: s[1] + Math.cos(h) * lat,
        heading: h,
      });
    }
  }
  return slots;
}
