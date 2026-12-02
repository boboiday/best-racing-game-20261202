// Crescent Bay Circuit geometry: a sampled centreline, checkpoints for lap
// detection, and the off-track / wall tests the physics uses.
import {
  TRACK_POINTS,
  TRACK_HALF_WIDTH,
  RUNOFF_WIDTH,
  SAMPLES_PER_SEGMENT,
  CHECKPOINT_COUNT,
} from './config.js';

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return [
    0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
  ];
}

// Sample the closed loop: one point per subdivision of every control segment.
export const SAMPLES = (() => {
  const pts = [];
  const n = TRACK_POINTS.length;
  for (let i = 0; i < n; i++) {
    const p0 = TRACK_POINTS[(i - 1 + n) % n];
    const p1 = TRACK_POINTS[i];
    const p2 = TRACK_POINTS[(i + 1) % n];
    const p3 = TRACK_POINTS[(i + 2) % n];
    for (let s = 0; s < SAMPLES_PER_SEGMENT; s++) {
      pts.push(catmullRom(p0, p1, p2, p3, s / SAMPLES_PER_SEGMENT));
    }
  }
  return pts;
})();

export const SAMPLE_COUNT = SAMPLES.length;

// The start/finish line sits mid-way along the bay straight, so the grid
// behind it stays clear of the minimap in the bottom-left corner.
export const START_SAMPLE = 20;

// Heading of the centreline at each sample, from the next sample.
export const HEADINGS = SAMPLES.map((p, i) => {
  const q = SAMPLES[(i + 1) % SAMPLE_COUNT];
  return Math.atan2(q[1] - p[1], q[0] - p[0]);
});

// Cumulative distance along the loop, for corner-speed lookahead.
export const DISTANCES = (() => {
  const d = [0];
  for (let i = 1; i <= SAMPLE_COUNT; i++) {
    const a = SAMPLES[i - 1];
    const b = SAMPLES[i % SAMPLE_COUNT];
    d.push(d[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  return d;
})();
export const TRACK_LENGTH = DISTANCES[SAMPLE_COUNT];

// Curvature ahead of a sample: average heading change over the next stretch.
export function curvatureAhead(index, lookahead) {
  let total = 0;
  for (let k = 0; k < lookahead; k++) {
    const a = HEADINGS[(index + k) % SAMPLE_COUNT];
    const b = HEADINGS[(index + k + 1) % SAMPLE_COUNT];
    let diff = b - a;
    while (diff > Math.PI) diff -= 2 * Math.PI;
    while (diff < -Math.PI) diff += 2 * Math.PI;
    total += Math.abs(diff);
  }
  return total;
}

// Nearest centreline sample to a point, plus the signed lateral offset:
// positive is to the left of the direction of travel.
export function nearestSample(x, y) {
  let best = 0;
  let bestD = Infinity;
  for (let i = 0; i < SAMPLE_COUNT; i++) {
    const dx = SAMPLES[i][0] - x;
    const dy = SAMPLES[i][1] - y;
    const d = dx * dx + dy * dy;
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  }
  const h = HEADINGS[best];
  const lateral = -(x - SAMPLES[best][0]) * Math.sin(h) + (y - SAMPLES[best][1]) * Math.cos(h);
  return { index: best, dist: Math.sqrt(bestD), lateral };
}

// Checkpoints are spread evenly around the loop. A lap only counts when a
// car passes them in order, so cutting a corner can never skip a lap.
export const CHECKPOINTS = Array.from({ length: CHECKPOINT_COUNT }, (_, k) => {
  const idx = (START_SAMPLE + Math.floor((k * SAMPLE_COUNT) / CHECKPOINT_COUNT)) % SAMPLE_COUNT;
  return { index: idx, x: SAMPLES[idx][0], y: SAMPLES[idx][1] };
});

export function surfaceAt(x, y) {
  const { dist } = nearestSample(x, y);
  if (dist <= TRACK_HALF_WIDTH) return 'asphalt';
  if (dist <= TRACK_HALF_WIDTH + RUNOFF_WIDTH) return 'runoff';
  return 'wall';
}

// Push a point back inside the wall line; returns how far it was pushed.
export function clampToWall(x, y) {
  const { index, dist } = nearestSample(x, y);
  const limit = TRACK_HALF_WIDTH + RUNOFF_WIDTH;
  if (dist <= limit) return { x, y, pushed: 0 };
  const s = SAMPLES[index];
  const f = (limit - 2) / dist;
  return { x: s[0] + (x - s[0]) * f, y: s[1] + (y - s[1]) * f, pushed: dist - limit + 2 };
}

// The start/finish line sits across the straight at the start sample.
export const START = { x: SAMPLES[START_SAMPLE][0], y: SAMPLES[START_SAMPLE][1], heading: HEADINGS[START_SAMPLE] };
