// Ember Coast Grand Prix — shared constants: canvas, track shape, cars, race rules.
export const CANVAS_W = 1280;
export const CANVAS_H = 720;

export const RACE_LAPS = 3;
export const RACER_COUNT = 4;

// Track: closed Catmull-Rom control points for the Crescent Bay Circuit.
// The long start/finish straight runs along the bottom (the bay side),
// the hairpin sits on the left, S-curves flow across the top, and a fast
// sweeping corner on the right feeds back onto the straight.
export const TRACK_POINTS = [
  [220, 600],
  [1050, 600],
  [1160, 500],
  [1140, 320],
  [1020, 200],
  [820, 170],
  [660, 230],
  [480, 160],
  [300, 200],
  [170, 320],
  [150, 470],
  [170, 570],
];

export const TRACK_HALF_WIDTH = 46;
export const RUNOFF_WIDTH = 26;
export const SAMPLES_PER_SEGMENT = 40;
export const CHECKPOINT_COUNT = 8;

// One racer per entry: distinct colour, silhouette and handling.
export const CARS = [
  {
    name: 'Ember',
    color: '#e33f2e',
    dark: '#8f1d12',
    shape: 'wedge',
    topSpeed: 430,
    accel: 300,
    grip: 1.0,
    isPlayer: true,
  },
  {
    name: 'Marina',
    color: '#14b8a6',
    dark: '#0a6e63',
    shape: 'hatch',
    topSpeed: 400,
    accel: 350,
    grip: 1.08,
    isPlayer: false,
  },
  {
    name: 'Dune',
    color: '#f5a623',
    dark: '#9a6405',
    shape: 'tourer',
    topSpeed: 448,
    accel: 265,
    grip: 0.92,
    isPlayer: false,
  },
  {
    name: 'Rocky',
    color: '#3b82f6',
    dark: '#1d4e9e',
    shape: 'pickup',
    topSpeed: 408,
    accel: 285,
    grip: 1.14,
    isPlayer: false,
  },
];

export const POINTS_BY_POSITION = [25, 18, 15, 12];
export const BEST_LAP_BONUS = 3;

// Countdown: seconds per light, then GO.
export const COUNTDOWN_STEP = 0.8;
