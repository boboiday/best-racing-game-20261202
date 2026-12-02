// Canvas drawing: the bay-side circuit, the four distinct cars, skid marks
// and dust, the HUD kept off the road, and the menu / countdown / finish
// screens. Everything is drawn from simple shapes; no images are loaded.
import { CANVAS_W, CANVAS_H, TRACK_HALF_WIDTH, CARS, RACE_LAPS } from './config.js';
import { SAMPLES, SAMPLE_COUNT, HEADINGS, CHECKPOINTS, START, curvatureAhead } from './track.js';
import { CAR_LENGTH, CAR_WIDTH } from './car.js';

export const MENU_BUTTON = { x: 490, y: 470, w: 300, h: 64 };
export const FINISH_BUTTON = { x: 490, y: 560, w: 300, h: 64 };

export function formatTime(seconds) {
  if (seconds === null || seconds === undefined || !Number.isFinite(seconds)) return '--:--.---';
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return `${m}:${s.toFixed(3).padStart(6, '0')}`;
}

function kmh(speedPx) {
  return Math.round(Math.abs(speedPx) * 0.55);
}

function drawBackground(ctx) {
  // Grass infield and surrounds, sand along the bay at the bottom.
  const g = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  g.addColorStop(0, '#3d8b40');
  g.addColorStop(0.75, '#4a9a44');
  g.addColorStop(1, '#c9a86a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  // The bay: a strip of water along the bottom edge.
  ctx.fillStyle = '#2f7fb8';
  ctx.fillRect(0, 668, CANVAS_W, 52);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  for (let x = 40; x < CANVAS_W; x += 90) {
    ctx.fillRect(x, 682 + (x % 180 === 0 ? 8 : 0), 46, 3);
  }
}

function drawKerbs(ctx) {
  // Red-white kerb band on the outside of the corners: short edge segments
  // that follow the curve, so they can never pile up in a tight turn.
  ctx.lineWidth = 9;
  ctx.lineCap = 'butt';
  for (let i = 0; i < SAMPLE_COUNT; i += 2) {
    if (curvatureAhead(i, 4) < 0.09) continue;
    const a = SAMPLES[i];
    const b = SAMPLES[(i + 2) % SAMPLE_COUNT];
    const h = HEADINGS[i];
    const nx = -Math.sin(h);
    const ny = Math.cos(h);
    ctx.strokeStyle = Math.floor(i / 2) % 2 === 0 ? '#e33f2e' : '#f5f5f0';
    ctx.beginPath();
    ctx.moveTo(a[0] + nx * TRACK_HALF_WIDTH, a[1] + ny * TRACK_HALF_WIDTH);
    ctx.lineTo(b[0] + nx * TRACK_HALF_WIDTH, b[1] + ny * TRACK_HALF_WIDTH);
    ctx.stroke();
  }
}

function drawTrack(ctx) {
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  // Asphalt.
  ctx.beginPath();
  ctx.moveTo(SAMPLES[0][0], SAMPLES[0][1]);
  for (let i = 1; i <= SAMPLE_COUNT; i++) {
    const p = SAMPLES[i % SAMPLE_COUNT];
    ctx.lineTo(p[0], p[1]);
  }
  ctx.closePath();
  ctx.strokeStyle = '#33363b';
  ctx.lineWidth = TRACK_HALF_WIDTH * 2;
  ctx.stroke();
  // Centre dashes.
  ctx.beginPath();
  ctx.moveTo(SAMPLES[0][0], SAMPLES[0][1]);
  for (let i = 1; i <= SAMPLE_COUNT; i++) {
    const p = SAMPLES[i % SAMPLE_COUNT];
    ctx.lineTo(p[0], p[1]);
  }
  ctx.closePath();
  ctx.strokeStyle = 'rgba(245,245,240,0.55)';
  ctx.lineWidth = 3;
  ctx.setLineDash([18, 26]);
  ctx.stroke();
  ctx.setLineDash([]);
  // White edge lines.
  for (const side of [-1, 1]) {
    ctx.beginPath();
    for (let i = 0; i <= SAMPLE_COUNT; i++) {
      const p = SAMPLES[i % SAMPLE_COUNT];
      const h = HEADINGS[i % SAMPLE_COUNT];
      const x = p[0] - Math.sin(h) * TRACK_HALF_WIDTH * side;
      const y = p[1] + Math.cos(h) * TRACK_HALF_WIDTH * side;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.strokeStyle = 'rgba(245,245,240,0.8)';
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  drawKerbs(ctx);
  drawFinishLine(ctx);
}

function drawFinishLine(ctx) {
  // Checkered band across the straight at the start line.
  const h = START.heading;
  const nx = -Math.sin(h);
  const ny = Math.cos(h);
  const fx = Math.cos(h);
  const fy = Math.sin(h);
  const rows = 2;
  const cols = 8;
  const cellW = (TRACK_HALF_WIDTH * 2) / cols;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const lx = START.x + nx * (-TRACK_HALF_WIDTH + c * cellW) + fx * (r * 7 - 7);
      const ly = START.y + ny * (-TRACK_HALF_WIDTH + c * cellW) + fy * (r * 7 - 7);
      ctx.fillStyle = (r + c) % 2 === 0 ? '#111111' : '#f5f5f0';
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(h);
      ctx.fillRect(0, 0, 7, cellW + 1);
      ctx.restore();
    }
  }
}

function drawScenery(ctx) {
  // Grandstands: stepped blocks beside the straight and the hairpin.
  const stands = [
    { x: 560, y: 660, w: 220, h: 26 },
    { x: 60, y: 300, w: 26, h: 120 },
  ];
  for (const s of stands) {
    ctx.fillStyle = '#7a8288';
    ctx.fillRect(s.x, s.y, s.w, s.h);
    ctx.fillStyle = '#e8b23a';
    for (let i = 0; i < 5; i++) {
      ctx.fillRect(s.x + 8 + i * ((s.w - 16) / 5), s.y + 4, (s.w - 16) / 5 - 4, s.h - 8);
    }
  }
  // Palm trees: a trunk and a fan of fronds, dotted around the runoff.
  const palms = [
    [240, 500], [980, 520], [1180, 380], [420, 90], [760, 90], [90, 540], [1080, 130], [560, 330],
  ];
  for (const [x, y] of palms) {
    ctx.strokeStyle = '#6b4a2b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 3, y - 18);
    ctx.stroke();
    ctx.fillStyle = '#2f7d32';
    for (let a = 0; a < 6; a++) {
      const ang = (a / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(x + 3 + Math.cos(ang) * 9, y - 18 + Math.sin(ang) * 6, 11, 4, ang, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Bay label on the water, clear of the minimap and the grandstand.
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('CRESCENT BAY', 820, 700);
}

function drawCarShape(ctx, car) {
  const L = CAR_LENGTH;
  const W = CAR_WIDTH;
  const shape = car.spec.shape;
  ctx.fillStyle = car.spec.color;
  ctx.strokeStyle = car.spec.dark;
  ctx.lineWidth = 2;
  ctx.beginPath();
  if (shape === 'wedge') {
    // Low nose wedge.
    ctx.moveTo(L / 2, 0);
    ctx.lineTo(L / 2 - 8, -W / 2);
    ctx.lineTo(-L / 2 + 4, -W / 2);
    ctx.lineTo(-L / 2, 0);
    ctx.lineTo(-L / 2 + 4, W / 2);
    ctx.lineTo(L / 2 - 8, W / 2);
  } else if (shape === 'hatch') {
    // Rounded hatchback.
    ctx.moveTo(L / 2 - 4, -W / 2 + 3);
    ctx.quadraticCurveTo(L / 2, 0, L / 2 - 4, W / 2 - 3);
    ctx.lineTo(-L / 2 + 6, W / 2);
    ctx.quadraticCurveTo(-L / 2, 0, -L / 2 + 6, -W / 2);
  } else if (shape === 'tourer') {
    // Long-nose tourer.
    ctx.moveTo(L / 2, -W / 2 + 4);
    ctx.lineTo(L / 2 - 14, -W / 2);
    ctx.lineTo(-L / 2 + 8, -W / 2);
    ctx.lineTo(-L / 2, -W / 2 + 5);
    ctx.lineTo(-L / 2, W / 2 - 5);
    ctx.lineTo(-L / 2 + 8, W / 2);
    ctx.lineTo(L / 2 - 14, W / 2);
    ctx.lineTo(L / 2, W / 2 - 4);
  } else {
    // Boxy pickup racer.
    ctx.moveTo(L / 2, -W / 2);
    ctx.lineTo(L / 2, W / 2);
    ctx.lineTo(-L / 2, W / 2);
    ctx.lineTo(-L / 2, -W / 2);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Windshield and roof.
  ctx.fillStyle = 'rgba(20,30,40,0.85)';
  if (shape === 'pickup') {
    ctx.fillRect(-2, -W / 2 + 3, 10, W - 6);
    ctx.fillStyle = car.spec.dark;
    ctx.fillRect(-L / 2 + 3, -W / 2 + 3, 9, W - 6);
  } else {
    ctx.fillRect(-4, -W / 2 + 3, 9, W - 6);
  }
  // Wheels.
  ctx.fillStyle = '#141414';
  const wheelW = 8;
  const wheelH = 4;
  for (const [wx, wy] of [[L / 2 - 9, -W / 2 - 1], [L / 2 - 9, W / 2 - 3], [-L / 2 + 2, -W / 2 - 1], [-L / 2 + 2, W / 2 - 3]]) {
    ctx.fillRect(wx, wy, wheelW, wheelH);
  }
  // Racing number on the roof.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(CARS.indexOf(car.spec) + 1), 2, 0);
}

function drawCars(ctx, cars, player) {
  for (const car of cars) {
    // Skid marks under the car first.
    ctx.strokeStyle = 'rgba(20,20,20,0.55)';
    ctx.lineWidth = 4;
    for (const m of car.skidMarks) {
      ctx.globalAlpha = Math.min(1, m.life);
      ctx.beginPath();
      ctx.moveTo(m.x1, m.y1);
      ctx.lineTo(m.x2, m.y2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // Dust puffs.
    for (const d of car.dust) {
      ctx.globalAlpha = Math.max(0, d.life * 0.5);
      ctx.fillStyle = '#d8c9a3';
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // Sparks from a wall scrape.
    for (const p of car.sparks) {
      ctx.globalAlpha = Math.max(0, p.life * 2.5);
      ctx.fillStyle = '#ffd23e';
      ctx.fillRect(p.x - 1.5, p.y - 1.5, 3, 3);
    }
    ctx.globalAlpha = 1;
    // The car itself, with a ring on the player car.
    ctx.save();
    ctx.translate(car.x, car.y);
    ctx.rotate(car.heading);
    if (car === player) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 0, CAR_LENGTH / 2 + 5, CAR_WIDTH / 2 + 5, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    drawCarShape(ctx, car);
    ctx.restore();
    // Name tag above each car.
    ctx.fillStyle = car === player ? '#ffffff' : 'rgba(255,255,255,0.85)';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(car.name, car.x, car.y - CAR_WIDTH - 6);
  }
}

function pill(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(12,14,18,0.78)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
}

function drawHud(ctx, state) {
  const { player, cars, raceTime, paused } = state;
  const order = [...cars].sort((a, b) => b.progress - a.progress);
  const position = order.indexOf(player) + 1;
  // Top centre: lap, position, timer.
  pill(ctx, 440, 12, 400, 52);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`LAP ${Math.min(player.lap, RACE_LAPS)}/${RACE_LAPS}`, 540, 46);
  ctx.fillStyle = '#ffb347';
  ctx.fillText(`P${position}/${cars.length}`, 660, 46);
  ctx.fillStyle = '#ffffff';
  ctx.font = '20px monospace';
  ctx.fillText(formatTime(raceTime), 770, 46);
  // Top right: speed in big digits.
  pill(ctx, 1120, 12, 148, 64);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(String(kmh(player.speed)), 1236, 50);
  ctx.font = 'bold 13px sans-serif';
  ctx.fillStyle = '#9fb3c8';
  ctx.fillText('km/h', 1260, 68);
  ctx.textAlign = 'left';
  // Bottom right: best lap.
  pill(ctx, 1080, 648, 188, 56);
  ctx.fillStyle = '#9fb3c8';
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText('BEST LAP', 1096, 668);
  ctx.fillStyle = '#ffffff';
  ctx.font = '20px monospace';
  ctx.fillText(formatTime(player.bestLap), 1096, 692);
  drawMinimap(ctx, cars, player);
  if (paused) {
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 44px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED', CANVAS_W / 2, CANVAS_H / 2 - 10);
    ctx.font = '18px sans-serif';
    ctx.fillText('Press P to resume', CANVAS_W / 2, CANVAS_H / 2 + 26);
    ctx.textAlign = 'left';
  }
}

function drawMinimap(ctx, cars, player) {
  // Sits below the straight (cars run at y <= 609), so it never covers a car
  // that is on the road.
  const box = { x: 16, y: 620, w: 190, h: 92 };
  pill(ctx, box.x, box.y, box.w, box.h);
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const p of SAMPLES) {
    minX = Math.min(minX, p[0]);
    maxX = Math.max(maxX, p[0]);
    minY = Math.min(minY, p[1]);
    maxY = Math.max(maxY, p[1]);
  }
  const sx = (box.w - 20) / (maxX - minX);
  const sy = (box.h - 20) / (maxY - minY);
  const scale = Math.min(sx, sy);
  const ox = box.x + 10 + ((box.w - 20) - (maxX - minX) * scale) / 2;
  const oy = box.y + 10 + ((box.h - 20) - (maxY - minY) * scale) / 2;
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i <= SAMPLE_COUNT; i++) {
    const p = SAMPLES[i % SAMPLE_COUNT];
    const x = ox + (p[0] - minX) * scale;
    const y = oy + (p[1] - minY) * scale;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.stroke();
  for (const car of cars) {
    ctx.fillStyle = car.spec.color;
    ctx.beginPath();
    ctx.arc(ox + (car.x - minX) * scale, oy + (car.y - minY) * scale, car === player ? 5 : 4, 0, Math.PI * 2);
    ctx.fill();
    if (car === player) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }
}

function drawCountdown(ctx, lights) {
  // lights: how many red lamps are lit (0..3); 4 means GO.
  const cx = CANVAS_W / 2;
  const y = 110;
  pill(ctx, cx - 130, y - 34, 260, 68);
  for (let i = 0; i < 3; i++) {
    const x = cx - 80 + i * 80;
    const lit = lights > i;
    ctx.fillStyle = lit ? '#ff2e2e' : '#3a1111';
    ctx.beginPath();
    ctx.arc(x, y, 24, 0, Math.PI * 2);
    ctx.fill();
    if (lit) {
      ctx.fillStyle = 'rgba(255,46,46,0.35)';
      ctx.beginPath();
      ctx.arc(x, y, 30, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (lights >= 4) {
    ctx.fillStyle = '#37d67a';
    ctx.font = 'bold 54px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('GO!', cx, y + 110);
    ctx.textAlign = 'left';
  } else {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${4 - lights}`, cx, y + 100);
    ctx.textAlign = 'left';
  }
}

function drawMenu(ctx) {
  ctx.fillStyle = 'rgba(8,12,16,0.62)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.fillStyle = '#ffb347';
  ctx.font = 'bold 64px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('EMBER COAST', CANVAS_W / 2, 180);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 44px sans-serif';
  ctx.fillText('GRAND PRIX', CANVAS_W / 2, 232);
  ctx.font = '20px sans-serif';
  ctx.fillStyle = '#d7e3ee';
  ctx.fillText('Four cars, three laps, one coastal circuit. Brake early, drift the hairpin,', CANVAS_W / 2, 292);
  ctx.fillText('and hold the field together all the way to the checkered flag.', CANVAS_W / 2, 320);
  // Start button.
  ctx.fillStyle = '#e33f2e';
  ctx.beginPath();
  ctx.roundRect(MENU_BUTTON.x, MENU_BUTTON.y, MENU_BUTTON.w, MENU_BUTTON.h, 12);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('START RACE', CANVAS_W / 2, MENU_BUTTON.y + 42);
  ctx.font = '16px sans-serif';
  ctx.fillStyle = '#c8d4de';
  ctx.fillText('Arrows / WASD drive  •  Space handbrake  •  P pause  •  M mute  •  R restart', CANVAS_W / 2, 580);
  ctx.textAlign = 'left';
}

function drawFinish(ctx, state) {
  const { cars, player, raceTime } = state;
  const order = [...cars].sort((a, b) => {
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.progress - a.progress;
  });
  const position = order.indexOf(player) + 1;
  const points = [25, 18, 15, 12][position - 1] + (player.bestLap !== null && player.bestLap === Math.min(...cars.map((c) => c.bestLap ?? Infinity)) ? 3 : 0);
  ctx.fillStyle = 'rgba(8,12,16,0.66)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  pill(ctx, 340, 60, 600, 470);
  ctx.fillStyle = '#ffb347';
  ctx.font = 'bold 40px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('RACE COMPLETE', CANVAS_W / 2, 120);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText(`You finished P${position} — ${points} points`, CANVAS_W / 2, 158);
  ctx.font = '18px monospace';
  ctx.fillStyle = '#d7e3ee';
  ctx.fillText(`Total time  ${formatTime(raceTime)}      Best lap  ${formatTime(player.bestLap)}`, CANVAS_W / 2, 192);
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'left';
  let y = 240;
  order.forEach((car, i) => {
    const rowY = y + i * 40;
    ctx.fillStyle = car === player ? '#ffb347' : '#ffffff';
    ctx.fillText(`${i + 1}.`, 400, rowY);
    ctx.fillStyle = car.spec.color;
    ctx.fillRect(440, rowY - 14, 18, 18);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(car.name, 470, rowY);
    ctx.textAlign = 'right';
    ctx.fillText(car.finished ? formatTime(car.finishTime) : `Lap ${Math.min(car.lap, RACE_LAPS)}/${RACE_LAPS}`, 880, rowY);
    ctx.textAlign = 'left';
  });
  ctx.fillStyle = '#e33f2e';
  ctx.beginPath();
  ctx.roundRect(FINISH_BUTTON.x, FINISH_BUTTON.y, FINISH_BUTTON.w, FINISH_BUTTON.h, 12);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('RACE AGAIN', CANVAS_W / 2, FINISH_BUTTON.y + 40);
  ctx.textAlign = 'left';
  return points;
}

export function render(ctx, state) {
  drawBackground(ctx);
  drawTrack(ctx);
  drawScenery(ctx);
  drawCars(ctx, state.cars, state.player);
  // Speed streaks at high speed: the frame itself shows the pace.
  if (state.phase === 'racing' && Math.abs(state.player.speed) > 340) {
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      const y = 60 + ((i * 97 + Math.floor(state.raceTime * 600)) % 600);
      ctx.beginPath();
      ctx.moveTo(30, y);
      ctx.lineTo(110, y);
      ctx.stroke();
    }
  }
  if (state.phase === 'menu') {
    drawMenu(ctx);
  } else if (state.phase === 'countdown') {
    drawHud(ctx, state);
    drawCountdown(ctx, state.countdownLights);
  } else if (state.phase === 'finished') {
    drawHud(ctx, state);
    drawFinish(ctx, state);
  } else {
    drawHud(ctx, state);
  }
}

export { CHECKPOINTS };
