// Ember Coast Grand Prix — game loop, race state machine, and the staged
// screenshot states the page builds from the shot query parameter.
import { CANVAS_W, CANVAS_H, CARS, RACE_LAPS, COUNTDOWN_STEP } from './config.js';
import { SAMPLES, SAMPLE_COUNT, HEADINGS, START_SAMPLE } from './track.js';
import { Car } from './car.js';
import { RivalDriver, gridSlots } from './rivals.js';
import { Input } from './input.js';
import { RaceAudio } from './audio.js';
import { render, MENU_BUTTON, FINISH_BUTTON } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = CANVAS_W;
canvas.height = CANVAS_H;

const input = new Input(canvas);
const audio = new RaceAudio();

const state = {
  phase: 'menu',
  cars: [],
  player: null,
  drivers: [],
  raceTime: 0,
  countdownLights: 0,
  countdownTimer: 0,
  countdownStep: -1,
  paused: false,
  goShownUntil: 0,
};

// Debug handle for automated playtests: live race state.
window.__race = state;

function buildCars() {
  const slots = gridSlots();
  state.cars = CARS.map((spec, i) => new Car(spec, slots[i].x, slots[i].y, slots[i].heading));
  state.player = state.cars[0];
  state.drivers = state.cars.slice(1).map((car, i) => new RivalDriver(car, [-14, 10, -8][i] ?? 0));
  for (const car of state.cars) {
    car.lastSample = car.updateProgress();
    car.lapStartTime = 0;
  }
}

function startCountdown() {
  buildCars();
  state.phase = 'countdown';
  state.raceTime = 0;
  state.countdownLights = 0;
  state.countdownTimer = 0;
  state.countdownStep = -1;
  state.paused = false;
}

function placeCarAtSample(car, sampleIndex, lap, lateral, speed) {
  const s = SAMPLES[sampleIndex];
  const h = HEADINGS[sampleIndex];
  car.x = s[0] - Math.sin(h) * lateral;
  car.y = s[1] + Math.cos(h) * lateral;
  car.heading = h;
  car.speed = speed;
  car.lap = lap;
  car.lastSample = sampleIndex;
  car.progress = (lap - 1) * SAMPLE_COUNT + sampleIndex;
  const rel = (sampleIndex - START_SAMPLE + SAMPLE_COUNT) % SAMPLE_COUNT;
  car.nextCheckpoint = Math.floor(rel / (SAMPLE_COUNT / 8)) + 1;
  if (car.nextCheckpoint > 7) car.nextCheckpoint = 0;
  car.lapStartTime = 0;
  car.bestLap = null;
}

// Deterministic staged states for screenshots, from ?shot=.
function applyShot(shot) {
  if (shot === 'start') {
    buildCars();
    state.phase = 'countdown';
    state.countdownLights = 3;
    state.countdownTimer = COUNTDOWN_STEP * 2.99;
    state.countdownStep = 2;
  } else if (shot === 'play') {
    buildCars();
    state.phase = 'racing';
    state.raceTime = 84.5;
    // Mid-corner on the approach to the finish straight, lap 2, rivals close.
    placeCarAtSample(state.cars[0], 58, 2, -6, 305);
    placeCarAtSample(state.cars[1], 40, 2, 14, 298);
    placeCarAtSample(state.cars[2], 74, 2, -18, 312);
    placeCarAtSample(state.cars[3], 32, 2, 8, 290);
    state.player.bestLap = 27.341;
    state.player.lapStartTime = 84.5 - 12.4;
    state.cars[1].bestLap = 27.902;
    state.cars[2].bestLap = 28.114;
    state.cars[3].bestLap = 28.530;
  } else if (shot === 'end') {
    buildCars();
    state.phase = 'finished';
    state.raceTime = 95.432;
    const results = [
      { car: state.cars[2], time: 94.108, best: 26.981 },
      { car: state.cars[0], time: 95.432, best: 27.341 },
      { car: state.cars[1], time: 96.207, best: 27.902 },
      { car: state.cars[3], time: 97.845, best: 28.530 },
    ];
    results.forEach((r, i) => {
      r.car.finished = true;
      r.car.finishTime = r.time;
      r.car.bestLap = r.best;
      r.car.lap = RACE_LAPS;
      // Progress follows the finishing order so the HUD position agrees
      // with the standings panel.
      r.car.progress = RACE_LAPS * SAMPLE_COUNT + (results.length - i) * 10;
    });
    state.player = state.cars[0];
  }
}

function onLap(car, lapTime) {
  if (car === state.player) audio.lapChime();
  if (car === state.player && car.lap > RACE_LAPS && !car.finished) {
    car.finished = true;
    car.finishTime = state.raceTime;
    state.phase = 'finished';
  } else if (car.lap > RACE_LAPS && !car.finished) {
    car.finished = true;
    car.finishTime = state.raceTime;
  }
}

function update(dt) {
  if (state.phase === 'countdown') {
    state.countdownTimer += dt;
    const step = Math.floor(state.countdownTimer / COUNTDOWN_STEP);
    if (step !== state.countdownStep) {
      state.countdownStep = step;
      if (step < 3) {
        state.countdownLights = step + 1;
        audio.countdownBeep(false);
      } else if (step === 3) {
        state.countdownLights = 4;
        state.phase = 'racing';
        state.goShownUntil = state.raceTime + 0.9;
        audio.countdownBeep(true);
      }
    }
    return;
  }
  if (state.phase !== 'racing' || state.paused) return;
  state.raceTime += dt;
  const playerInput = {
    up: input.up,
    down: input.down,
    left: input.left,
    right: input.right,
    handbrake: input.handbrake,
  };
  state.player.drive(playerInput, dt);
  state.player.updateProgress();
  state.player.checkCheckpoints(state.raceTime, onLap);
  for (const driver of state.drivers) {
    driver.update(dt, state.player.progress);
    driver.car.updateProgress();
    driver.car.checkCheckpoints(state.raceTime, onLap);
  }
  audio.update(
    Math.min(1, Math.abs(state.player.speed) / state.player.spec.topSpeed),
    state.player.drifting,
  );
  if (state.phase === 'finished') {
    audio.update(0, false);
  }
}

function handleClicks() {
  for (const click of input.takeClicks()) {
    if (state.phase === 'menu') {
      if (
        click.x >= MENU_BUTTON.x && click.x <= MENU_BUTTON.x + MENU_BUTTON.w &&
        click.y >= MENU_BUTTON.y && click.y <= MENU_BUTTON.y + MENU_BUTTON.h
      ) {
        audio.ensure();
        startCountdown();
      }
    } else if (state.phase === 'finished') {
      if (
        click.x >= FINISH_BUTTON.x && click.x <= FINISH_BUTTON.x + FINISH_BUTTON.w &&
        click.y >= FINISH_BUTTON.y && click.y <= FINISH_BUTTON.y + FINISH_BUTTON.h
      ) {
        startCountdown();
      }
    }
  }
}

input.onPause = () => {
  if (state.phase === 'racing') state.paused = !state.paused;
};
input.onMute = () => audio.toggleMute();
input.onRestart = () => {
  if (state.phase === 'racing' || state.phase === 'finished' || state.phase === 'countdown') {
    startCountdown();
  }
};
input.onAnyKey = (k) => {
  if (state.phase === 'menu' && (k === 'enter' || k === ' ')) {
    audio.ensure();
    startCountdown();
  }
};

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');

let last = performance.now();
let shotReady = false;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  handleClicks();
  // A staged screenshot state never advances: the frame is the shot.
  if (!shot) update(dt);
  render(ctx, state);
  if (!shotReady) {
    shotReady = true;
    window.__shotReady = true;
  }
  requestAnimationFrame(frame);
}

if (shot) {
  applyShot(shot);
} else {
  buildCars();
}
requestAnimationFrame(frame);
