// Sunpetal Valley — all canvas drawing. One draw(state, ui) per frame; the
// layout is fixed at 1280x800 so screenshots and play look identical.

import { VIEW_W, VIEW_H, COLS, ROWS, PLOT_W, PLOT_H, GARDEN_X, GARDEN_Y,
  SEASONS, CROPS, CROP_ORDER, DAYS_PER_SEASON, SEASON_GOAL } from './config.js';
import { seasonIndex, seasonDay, cropUnlocked, plantedCount, ripeCount, seasonGoal } from './state.js';
import { isMuted } from './audio.js';

const TOP_H = 64;
const LEFT_W = 208;
const RIGHT_X = 1056;
const RIGHT_W = 200;
const BOTTOM_H = 46;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, fill = 'rgba(255,250,235,0.94)', stroke = '#8a6d3b') {
  rr(ctx, x, y, w, h, 10);
  ctx.fillStyle = fill; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = stroke; ctx.stroke();
}

function text(ctx, s, x, y, size = 14, color = '#3a2a12', align = 'left', weight = 'bold') {
  ctx.font = `${weight} ${size}px "Trebuchet MS", Verdana, sans-serif`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

// ---- crop sprites (procedural, per crop and growth stage) ----------------

export function drawCropIcon(ctx, key, cx, cy, scale = 1, stage = 3) {
  const c = CROPS[key];
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  if (stage === 0) {
    ctx.fillStyle = '#5b3a1a';
    [[-6, 2], [5, -2], [0, 5]].forEach(([x, y]) => { ctx.beginPath(); ctx.arc(x, y, 2.4, 0, 7); ctx.fill(); });
  } else if (stage === 1) {
    ctx.strokeStyle = c.leaf; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(0, 6); ctx.quadraticCurveTo(0, -4, -7, -8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, 6); ctx.quadraticCurveTo(0, -4, 7, -8); ctx.stroke();
    ctx.fillStyle = c.leaf;
    ctx.beginPath(); ctx.ellipse(-8, -9, 5, 3, -0.6, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(8, -9, 5, 3, 0.6, 0, 7); ctx.fill();
  } else {
    // stem + leaves, then the fruit itself when ripe
    ctx.strokeStyle = c.leaf; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 8); ctx.quadraticCurveTo(2, -4, 0, -12); ctx.stroke();
    ctx.fillStyle = c.leaf;
    ctx.beginPath(); ctx.ellipse(-9, -2, 8, 4, -0.5, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(9, -4, 8, 4, 0.5, 0, 7); ctx.fill();
    if (stage === 2) {
      ctx.fillStyle = c.color; ctx.globalAlpha = 0.75;
      ctx.beginPath(); ctx.arc(0, -8, 5, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
    } else {
      ctx.fillStyle = c.color;
      if (key === 'carrot') {
        ctx.beginPath(); ctx.moveTo(-6, -6); ctx.lineTo(6, -6); ctx.lineTo(0, 12); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(-4, 0); ctx.lineTo(4, 0); ctx.moveTo(-2.5, 5); ctx.lineTo(2.5, 5); ctx.stroke();
      } else if (key === 'pumpkin') {
        ctx.beginPath(); ctx.ellipse(0, 2, 11, 9, 0, 0, 7); ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(0, 10); ctx.moveTo(-6, -4); ctx.quadraticCurveTo(-7, 2, -5, 9); ctx.moveTo(6, -4); ctx.quadraticCurveTo(7, 2, 5, 9); ctx.stroke();
      } else if (key === 'moonberry') {
        ctx.beginPath(); ctx.arc(-4, 0, 5, 0, 7); ctx.arc(5, -3, 5, 0, 7); ctx.arc(1, 5, 5, 0, 7); ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.arc(-5, -1, 1.4, 0, 7); ctx.arc(4, -4, 1.4, 0, 7); ctx.fill();
      } else { // tomato
        ctx.beginPath(); ctx.arc(-4, 1, 6, 0, 7); ctx.arc(5, 0, 6, 0, 7); ctx.arc(0, -5, 6, 0, 7); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.beginPath(); ctx.arc(-6, -1, 2, 0, 7); ctx.fill();
      }
    }
  }
  ctx.restore();
}

// ---- watering can (the tool in hand) -------------------------------------

export function drawWateringCan(ctx, x, y, scale = 1, tilt = -0.35) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#3e7cb1';
  rr(ctx, -14, -10, 26, 20, 5); ctx.fill();            // body
  ctx.fillStyle = '#2c5d84';
  ctx.fillRect(-14, -10, 26, 5);                        // lid band
  ctx.strokeStyle = '#2c5d84'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(12, -6); ctx.quadraticCurveTo(26, -8, 30, 2); ctx.stroke(); // spout
  ctx.beginPath(); ctx.moveTo(-14, -4); ctx.quadraticCurveTo(-26, -8, -24, 6); ctx.stroke(); // handle
  ctx.fillStyle = '#7fb3d5';
  ctx.beginPath(); ctx.arc(31, 3, 4, 0, 7); ctx.fill(); // rose
  ctx.restore();
}

function drawDroplets(ctx, x, y, t) {
  ctx.fillStyle = 'rgba(90,170,255,0.85)';
  for (let i = 0; i < 5; i++) {
    const dy = ((t * 90 + i * 14) % 34);
    ctx.beginPath(); ctx.arc(x + (i - 2) * 7, y + dy, 2.6, 0, 7); ctx.fill();
  }
}

// ---- main draw ------------------------------------------------------------

export function draw(ctx, state, ui) {
  const season = SEASONS[seasonIndex(state)];
  const now = performance.now() / 1000;

  // Sky + grass.
  ctx.fillStyle = season.sky; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#fff8d0'; ctx.globalAlpha = 0.85;
  ctx.beginPath(); ctx.arc(1120, 46, 26, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
  ctx.fillStyle = season.grass; ctx.fillRect(0, TOP_H, VIEW_W, VIEW_H - TOP_H - BOTTOM_H);
  // grass texture dots
  ctx.fillStyle = 'rgba(0,0,0,0.06)';
  for (let i = 0; i < 90; i++) {
    const gx = (i * 137) % VIEW_W, gy = TOP_H + 8 + ((i * 89) % (VIEW_H - TOP_H - BOTTOM_H - 16));
    ctx.fillRect(gx, gy, 5, 2);
  }
  // Sun / moon: moonberries glow at dusk of the day.
  const dusk = state.dayT > 45;
  if (dusk) { ctx.fillStyle = 'rgba(20,20,60,0.18)'; ctx.fillRect(0, TOP_H, VIEW_W, VIEW_H - TOP_H - BOTTOM_H); }

  drawTopBar(ctx, state, season);
  drawLeftPanel(ctx, state, ui);
  drawGarden(ctx, state, ui, now);
  drawRightPanel(ctx, state, ui);
  drawBottomBar(ctx, state);

  // Floating feedback text.
  for (const f of state.floaters) {
    ctx.globalAlpha = Math.max(0, 1 - f.t / 1.4);
    text(ctx, f.text, f.x, f.y - f.t * 34, 16, f.color, 'center');
    ctx.globalAlpha = 1;
  }
  // Watering splashes.
  for (const s of state.splashes) drawDroplets(ctx, s.x, s.y, s.t);

  // Watering can follows the cursor when it is the active tool. With no
  // mouse on the canvas (screenshots, keyboard play) it rests over a bed,
  // mid-water, so the can is always visible in hand.
  if (state.tool === 'can' && !state.over && state.started) {
    if (ui.mouseIn) {
      drawWateringCan(ctx, ui.mx - 6, ui.my - 18, 1.15);
    } else {
      const cx = GARDEN_X + 2 * (PLOT_W + 10) + PLOT_W / 2;
      const cy = GARDEN_Y + 1 * (PLOT_H + 10) + 26;
      drawWateringCan(ctx, cx, cy, 1.15);
      drawDroplets(ctx, cx + 42, cy + 6, now);
    }
  }
  if (state.tool === 'trowel' && ui.mouseIn && state.started) {
    ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(ui.mx - 8, ui.my + 10); ctx.lineTo(ui.mx + 8, ui.my - 10); ctx.stroke();
  }

  if (!state.started) drawTitle(ctx, state);
  else if (state.seasonDone) drawSeasonSummary(ctx, state);
  else if (state.over) drawYearEnd(ctx, state);
}

function drawTopBar(ctx, state, season) {
  ctx.fillStyle = 'rgba(43,32,16,0.92)'; ctx.fillRect(0, 0, VIEW_W, TOP_H);
  text(ctx, '🌻 Sunpetal Valley', 16, 24, 24, '#ffe9a8');
  text(ctx, 'Moonlight Market Garden', 16, 48, 12, '#d8c9a3');

  // Season calendar: 4 seasons x 7 day dots.
  const calX = 330, calY = 12;
  text(ctx, 'SEASON CALENDAR', calX, calY + 4, 11, '#ffe9a8');
  SEASONS.forEach((s, si) => {
    const x = calX + si * 118;
    const active = si === seasonIndex(state);
    rr(ctx, x, calY + 12, 110, 34, 8);
    ctx.fillStyle = active ? s.accent : 'rgba(255,255,255,0.16)'; ctx.fill();
    text(ctx, s.name, x + 55, calY + 22, 12, active ? '#fff' : '#d8c9a3', 'center');
    for (let d = 0; d < DAYS_PER_SEASON; d++) {
      const dx = x + 12 + d * 13, dy = calY + 36;
      const done = si < seasonIndex(state) || (si === seasonIndex(state) && d < seasonDay(state) - 1);
      const today = si === seasonIndex(state) && d === seasonDay(state) - 1;
      ctx.beginPath(); ctx.arc(dx, dy, today ? 5 : 3.6, 0, 7);
      ctx.fillStyle = today ? '#fff' : done ? '#ffe9a8' : 'rgba(255,255,255,0.35)'; ctx.fill();
      if (today) { ctx.lineWidth = 2; ctx.strokeStyle = '#e4572e'; ctx.stroke(); }
    }
  });

  // Day clock + coins + goal.
  const right = VIEW_W - 16;
  const dayFrac = state.dayT / 60;
  text(ctx, `Day ${state.day} of 28`, right - 330, 22, 15, '#fff', 'left');
  rr(ctx, right - 330, 34, 130, 10, 5); ctx.fillStyle = 'rgba(255,255,255,0.2)'; ctx.fill();
  rr(ctx, right - 330, 34, 130 * dayFrac, 10, 5); ctx.fillStyle = '#ffd94d'; ctx.fill();
  text(ctx, duskLabel(state), right - 330, 56, 11, '#d8c9a3');
  text(ctx, `🪙 ${state.coins}`, right - 170, 24, 22, '#ffd94d');
  text(ctx, `Goal ${seasonGoal(state)} · banked ${state.banked}`, right - 170, 48, 12, '#d8c9a3');
  text(ctx, state.over ? '' : (seasonGoal(state) <= state.banked ? '★ Goal met!' : ''), right, 24, 13, '#8dff8d', 'right');
}

function duskLabel(state) {
  if (state.dayT < 15) return 'Morning — plant & water';
  if (state.dayT < 40) return 'Afternoon — crops are growing';
  if (state.dayT < 52) return 'Dusk — moonberries glow';
  return 'Night — day ends soon';
}

function drawLeftPanel(ctx, state, ui) {
  const x = 12, y = TOP_H + 12, w = LEFT_W;
  panel(ctx, x, y, w, 262);
  text(ctx, '🌱 SEED POUCH', x + 12, y + 18, 14, '#3a2a12');
  CROP_ORDER.forEach((key, i) => {
    const c = CROPS[key];
    const sy = y + 44 + i * 48;
    const locked = !cropUnlocked(state, key);
    const selected = state.selectedSeed === key;
    rr(ctx, x + 8, sy, w - 16, 42, 8);
    ctx.fillStyle = selected ? '#ffe9a8' : locked ? '#e8e0d0' : '#fff';
    ctx.fill();
    ctx.lineWidth = selected ? 3 : 1.5; ctx.strokeStyle = selected ? '#e4572e' : '#b09a6a'; ctx.stroke();
    ctx.globalAlpha = locked ? 0.45 : 1;
    drawCropIcon(ctx, key, x + 30, sy + 21, 1.05);
    text(ctx, c.name, x + 52, sy + 13, 13, '#3a2a12');
    text(ctx, locked ? `🔒 ${SEASONS[c.seasonLock].name}` : `own ${state.seeds[key]}`, x + 52, sy + 30, 11, '#6b5636');
    ctx.globalAlpha = 1;
    if (!locked) {
      // Explicit buy button: a packet click selects, only this button buys.
      rr(ctx, x + w - 62, sy + 9, 50, 24, 6);
      ctx.fillStyle = '#4da34a'; ctx.fill();
      text(ctx, `+ ${c.seedPrice}🪙`, x + w - 37, sy + 21, 11, '#fff', 'center');
    }
  });
  text(ctx, 'Click a packet to select ·', x + 12, y + 234, 10, '#6b5636');
  text(ctx, 'green + button buys 1 seed', x + 12, y + 248, 10, '#6b5636');

  // Tools.
  const ty = y + 274;
  panel(ctx, x, ty, w, 150);
  text(ctx, '🧰 TOOLS  (keys 1-3)', x + 12, ty + 18, 14, '#3a2a12');
  const tools = [
    { id: 'trowel', label: 'Trowel — plant', key: '1' },
    { id: 'can', label: 'Watering can', key: '2' },
    { id: 'basket', label: 'Basket — harvest', key: '3' },
  ];
  tools.forEach((t, i) => {
    const sy = ty + 40 + i * 34;
    const sel = state.tool === t.id;
    rr(ctx, x + 8, sy, w - 16, 28, 7);
    ctx.fillStyle = sel ? '#bfe3ff' : '#fff'; ctx.fill();
    ctx.lineWidth = sel ? 3 : 1.5; ctx.strokeStyle = sel ? '#3e7cb1' : '#b09a6a'; ctx.stroke();
    if (t.id === 'can') drawWateringCan(ctx, x + 26, sy + 14, 0.7, -0.2);
    else if (t.id === 'trowel') { ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x + 18, sy + 22); ctx.lineTo(x + 34, sy + 6); ctx.stroke(); }
    else { ctx.strokeStyle = '#8a6d3b'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x + 26, sy + 15, 8, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x + 18, sy + 12); ctx.lineTo(x + 34, sy + 12); ctx.stroke(); }
    text(ctx, `${t.label}  [${t.key}]`, x + 44, sy + 14, 12, '#3a2a12');
  });

  // Harvest basket.
  const by = ty + 162;
  panel(ctx, x, by, w, 148);
  text(ctx, '🧺 HARVEST BASKET', x + 12, by + 18, 14, '#3a2a12');
  CROP_ORDER.forEach((key, i) => {
    const sy = by + 44 + i * 26;
    drawCropIcon(ctx, key, x + 26, sy, 0.85);
    text(ctx, `${CROPS[key].name}`, x + 44, sy, 12, '#3a2a12');
    text(ctx, `× ${state.harvest[key]}`, x + w - 18, sy, 13, '#3a2a12', 'right');
  });
  text(ctx, `Streak ${state.streak}  ·  Best ${state.bestStreak}`, x + 12, by + 136, 11, '#6b5636');
}

function drawGarden(ctx, state, ui, now) {
  // Fence + soil beds.
  rr(ctx, GARDEN_X - 14, GARDEN_Y - 14, COLS * PLOT_W + (COLS - 1) * 10 + 28, ROWS * PLOT_H + (ROWS - 1) * 10 + 28, 14);
  ctx.fillStyle = '#8a6d3b'; ctx.fill();
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const p = state.plots[r][c];
      const x = GARDEN_X + c * (PLOT_W + 10), y = GARDEN_Y + r * (PLOT_H + 10);
      const hover = ui.hoverPlot && ui.hoverPlot.r === r && ui.hoverPlot.c === c;
      rr(ctx, x, y, PLOT_W, PLOT_H, 10);
      ctx.fillStyle = p.water > 0 ? '#6b4a2f' : '#8a5f3c';
      ctx.fill();
      ctx.lineWidth = hover ? 4 : 2; ctx.strokeStyle = hover ? '#ffe9a8' : '#5b3a1a'; ctx.stroke();
      // soil furrows
      ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.lineWidth = 2;
      for (let f = 1; f < 4; f++) { ctx.beginPath(); ctx.moveTo(x + 10, y + f * 26); ctx.lineTo(x + PLOT_W - 10, y + f * 26); ctx.stroke(); }
      if (p.water <= 0 && p.crop) { // dry cracks
        ctx.strokeStyle = 'rgba(60,30,10,0.5)'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(x + 30, y + 20); ctx.lineTo(x + 40, y + 34); ctx.lineTo(x + 36, y + 48); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x + 90, y + 60); ctx.lineTo(x + 82, y + 74); ctx.stroke();
      }
      if (p.crop) {
        drawCropIcon(ctx, p.crop, x + PLOT_W / 2, y + PLOT_H / 2 + 6, 2.1, p.stage);
        // stage pips
        for (let s = 0; s < 4; s++) {
          ctx.beginPath(); ctx.arc(x + PLOT_W / 2 - 18 + s * 12, y + PLOT_H - 12, 4, 0, 7);
          ctx.fillStyle = s <= p.stage ? CROPS[p.crop].color : 'rgba(255,255,255,0.4)'; ctx.fill();
        }
        if (p.stage >= 3) {
          const pulse = 0.6 + 0.4 * Math.sin(now * 4);
          ctx.globalAlpha = pulse;
          text(ctx, 'RIPE!', x + PLOT_W / 2, y + 16, 13, '#fff200', 'center');
          ctx.globalAlpha = 1;
        }
        if (p.water <= 0 && p.stage < 3) text(ctx, '💧 thirsty', x + PLOT_W / 2, y + 16, 11, '#bfe3ff', 'center');
      } else {
        text(ctx, '+ plant', x + PLOT_W / 2, y + PLOT_H / 2, 13, 'rgba(255,255,255,0.55)', 'center');
      }
      if (p.pest > 0) {
        const px = x + PLOT_W / 2 + 26 * Math.sin(now * 6), py = y + 30;
        ctx.fillStyle = '#222';
        ctx.beginPath(); ctx.ellipse(px, py, 9, 6, 0, 0, 7); ctx.fill();
        ctx.strokeStyle = '#222'; ctx.lineWidth = 2;
        for (let l = -1; l <= 1; l++) { ctx.beginPath(); ctx.moveTo(px + l * 5, py + 4); ctx.lineTo(px + l * 7, py + 11); ctx.stroke(); }
        text(ctx, '🐛 aphid! click it!', x + PLOT_W / 2, y + PLOT_H - 26, 11, '#ffd2d2', 'center');
      }
      if (p.sparkle > 0) {
        ctx.globalAlpha = Math.min(1, p.sparkle);
        ctx.fillStyle = '#fff200';
        for (let s = 0; s < 4; s++) {
          const a = now * 3 + s * 1.7;
          ctx.beginPath(); ctx.arc(x + PLOT_W / 2 + Math.cos(a) * 26, y + PLOT_H / 2 + Math.sin(a) * 20, 3, 0, 7); ctx.fill();
        }
        ctx.globalAlpha = 1;
      }
    }
  }
  // Rain.
  if (state.rain > 0) {
    ctx.strokeStyle = 'rgba(160,200,255,0.7)'; ctx.lineWidth = 2;
    for (let i = 0; i < 40; i++) {
      const rx = (i * 97 + now * 220) % VIEW_W, ry = (i * 61 + now * 420) % (VIEW_H - TOP_H) + TOP_H;
      ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 6, ry + 16); ctx.stroke();
    }
    text(ctx, '🌧 Rain! Every bed is watered.', VIEW_W / 2, GARDEN_Y + ROWS * (PLOT_H + 10) + 22, 15, '#dff1ff', 'center');
  }
}

function drawRightPanel(ctx, state, ui) {
  const x = RIGHT_X, y = TOP_H + 12, w = RIGHT_W;
  panel(ctx, x, y, w, 312);
  text(ctx, '🏪 MARKET ORDERS', x + 12, y + 18, 14, '#3a2a12');
  text(ctx, 'Deliver harvest, earn coins', x + 12, y + 36, 11, '#6b5636');
  state.orders.forEach((o, i) => {
    const oy = y + 52 + i * 78;
    rr(ctx, x + 8, oy, w - 16, 70, 8);
    ctx.fillStyle = o.done ? '#d9f2c2' : '#fff'; ctx.fill();
    ctx.lineWidth = 1.5; ctx.strokeStyle = o.done ? '#4da34a' : '#b09a6a'; ctx.stroke();
    drawCropIcon(ctx, o.crop, x + 30, oy + 24, 1.15);
    text(ctx, `${CROPS[o.crop].name} × ${o.qty}`, x + 52, oy + 16, 13, '#3a2a12');
    text(ctx, `have ${state.harvest[o.crop]}`, x + 52, oy + 34, 11, '#6b5636');
    const can = !o.done && state.harvest[o.crop] >= o.qty;
    rr(ctx, x + 52, oy + 46, 104, 20, 6);
    ctx.fillStyle = o.done ? '#4da34a' : can ? '#e4572e' : '#c9bda6'; ctx.fill();
    text(ctx, o.done ? '✓ DELIVERED' : can ? `DELIVER +${o.reward}🪙` : `+${o.reward}🪙`, x + 104, oy + 56, 11, '#fff', 'center');
  });
  text(ctx, 'Orders pay 60% more than', x + 12, y + 290, 10, '#6b5636');
  text(ctx, 'selling raw. New order each dawn.', x + 12, y + 304, 10, '#6b5636');

  // Season goal card.
  const gy = y + 324;
  panel(ctx, x, gy, w, 118);
  text(ctx, `${SEASONS[seasonIndex(state)].name} GOAL`, x + 12, gy + 18, 14, '#3a2a12');
  const goal = seasonGoal(state);
  const frac = Math.min(1, state.banked / goal);
  rr(ctx, x + 12, gy + 36, w - 24, 14, 7); ctx.fillStyle = '#e8e0d0'; ctx.fill();
  rr(ctx, x + 12, gy + 36, (w - 24) * frac, 14, 7); ctx.fillStyle = frac >= 1 ? '#4da34a' : '#e4572e'; ctx.fill();
  text(ctx, `${state.banked} / ${goal} coins banked`, x + 12, gy + 66, 12, '#3a2a12');
  text(ctx, frac >= 1 ? '★ Goal met — season secure!' : 'Beat the goal before the', x + 12, gy + 88, 11, '#6b5636');
  text(ctx, 'season ends to earn a star.', x + 12, gy + 102, 11, '#6b5636');

  // Garden stats.
  const sy = gy + 130;
  panel(ctx, x, sy, w, 92);
  text(ctx, '🌼 GARDEN', x + 12, sy + 18, 14, '#3a2a12');
  text(ctx, `Planted ${plantedCount(state)} / ${COLS * ROWS}  ·  Ripe ${ripeCount(state)}`, x + 12, sy + 42, 12, '#3a2a12');
  text(ctx, `Harvested ${state.harvestedTotal} crops`, x + 12, sy + 64, 12, '#3a2a12');
  text(ctx, state.rain > 0 ? '🌧 raining now' : '☀ clear skies', x + 12, sy + 82, 11, '#6b5636');
}

function drawBottomBar(ctx, state) {
  ctx.fillStyle = 'rgba(43,32,16,0.92)'; ctx.fillRect(0, VIEW_H - BOTTOM_H, VIEW_W, BOTTOM_H);
  const msg = state.message || '';
  text(ctx, msg, 16, VIEW_H - BOTTOM_H / 2, 14, '#ffe9a8');
  const right = `M mute ${isMuted() ? '🔇' : '🔊'}  ·  Space pause  ·  R restart`;
  text(ctx, right, VIEW_W - 16, VIEW_H - BOTTOM_H / 2, 12, '#d8c9a3', 'right');
}

function overlay(ctx) {
  ctx.fillStyle = 'rgba(20,26,14,0.55)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

function drawTitle(ctx, state) {
  overlay(ctx);
  panel(ctx, 340, 150, 600, 470, 'rgba(255,250,235,0.97)');
  text(ctx, '🌻', 640, 210, 64, '#3a2a12', 'center');
  text(ctx, 'Sunpetal Valley', 640, 268, 40, '#3a2a12', 'center');
  text(ctx, 'Moonlight Market Garden', 640, 306, 20, '#e4572e', 'center');
  const lines = [
    'Grow a market garden through four seasons.',
    'Plant seeds, water them with your can,',
    'harvest ripe crops and fill market orders',
    'to earn coins before each season ends.',
    '',
    '🖱 Click a seed packet, then a bed to plant.',
    '💧 Click a bed with the can to water it.',
    '🧺 Click ripe crops with the basket to harvest.',
    '🐛 Squash aphids before they eat your crops!',
  ];
  lines.forEach((l, i) => text(ctx, l, 640, 344 + i * 24, l ? 15 : 10, '#3a2a12', 'center'));
  rr(ctx, 520, 560, 240, 44, 10); ctx.fillStyle = '#e4572e'; ctx.fill();
  text(ctx, '▶  START GARDENING', 640, 582, 17, '#fff', 'center');
}

function drawSeasonSummary(ctx, state) {
  overlay(ctx);
  const si = seasonIndex(state);
  const goal = SEASON_GOAL[si];
  const met = state.banked >= goal;
  panel(ctx, 390, 220, 500, 300, 'rgba(255,250,235,0.97)');
  text(ctx, `${SEASONS[si].name} is over!`, 640, 268, 30, '#3a2a12', 'center');
  text(ctx, met ? '★ Season goal met — you earn a star!' : 'Goal missed — the next season is a fresh start.', 640, 312, 15, met ? '#2e7d32' : '#e4572e', 'center');
  text(ctx, `Coins banked: ${state.banked} / ${goal}`, 640, 348, 16, '#3a2a12', 'center');
  text(ctx, `Crops harvested: ${state.harvestedTotal}  ·  Best streak: ${state.bestStreak}`, 640, 378, 14, '#3a2a12', 'center');
  text(ctx, `Next up: ${SEASONS[Math.min(3, si + 1)].name} — new seeds may unlock!`, 640, 408, 14, '#3a2a12', 'center');
  rr(ctx, 520, 446, 240, 44, 10); ctx.fillStyle = '#4da34a'; ctx.fill();
  text(ctx, '▶  NEXT SEASON', 640, 468, 17, '#fff', 'center');
}

function drawYearEnd(ctx, state) {
  overlay(ctx);
  panel(ctx, 360, 180, 560, 420, 'rgba(255,250,235,0.97)');
  text(ctx, '🎉', 640, 232, 56, '#3a2a12', 'center');
  text(ctx, 'A Year in Sunpetal Valley', 640, 288, 30, '#3a2a12', 'center');
  text(ctx, `You banked ${state.banked} coins across four seasons.`, 640, 330, 17, '#3a2a12', 'center');
  text(ctx, `Crops harvested: ${state.harvestedTotal}  ·  Best streak: ${state.bestStreak}`, 640, 360, 15, '#3a2a12', 'center');
  const stars = SEASON_GOAL.filter((g) => state.banked >= g).length;
  text(ctx, `Season stars: ${'★'.repeat(stars)}${'☆'.repeat(4 - stars)}`, 640, 392, 20, '#e4572e', 'center');
  text(ctx, stars === 4 ? 'A legendary gardener!' : stars >= 2 ? 'A fine harvest year!' : 'A humble first year — plant again!', 640, 424, 15, '#3a2a12', 'center');
  rr(ctx, 520, 480, 240, 44, 10); ctx.fillStyle = '#e4572e'; ctx.fill();
  text(ctx, '↻  PLAY AGAIN', 640, 502, 17, '#fff', 'center');
}

// ---- hit-testing helpers shared with input.js ------------------------------

export function plotAt(x, y) {
  if (x < GARDEN_X || y < GARDEN_Y) return null;
  const c = Math.floor((x - GARDEN_X) / (PLOT_W + 10));
  const r = Math.floor((y - GARDEN_Y) / (PLOT_H + 10));
  if (c < 0 || c >= COLS || r < 0 || r >= ROWS) return null;
  const px = GARDEN_X + c * (PLOT_W + 10), py = GARDEN_Y + r * (PLOT_H + 10);
  if (x > px + PLOT_W || y > py + PLOT_H) return null;
  return { r, c };
}

export function seedPacketAt(x, y) {
  if (x < 20 || x > 20 + LEFT_W - 16 || y < TOP_H + 12 + 44) return -1;
  const i = Math.floor((y - (TOP_H + 12 + 44)) / 48);
  return i >= 0 && i < 4 && y < TOP_H + 12 + 44 + i * 48 + 42 ? i : -1;
}

// The green "+ N🪙" buy button at the right end of a seed packet row.
export function buySeedAt(x, y) {
  const bx0 = 12 + LEFT_W - 62, bx1 = 12 + LEFT_W - 12;
  if (x < bx0 || x > bx1 || y < TOP_H + 12 + 44) return -1;
  const i = Math.floor((y - (TOP_H + 12 + 44)) / 48);
  if (i < 0 || i >= 4) return -1;
  const sy = TOP_H + 12 + 44 + i * 48;
  return y >= sy + 9 && y <= sy + 33 ? i : -1;
}

export function toolAt(x, y) {
  const ty = TOP_H + 12 + 274;
  if (x < 20 || x > 20 + LEFT_W - 16 || y < ty + 40) return -1;
  const i = Math.floor((y - (ty + 40)) / 34);
  return i >= 0 && i < 3 && y < ty + 40 + i * 34 + 28 ? i : -1;
}

export function orderButtonAt(x, y) {
  const oy0 = TOP_H + 12 + 52;
  if (x < RIGHT_X + 52 || x > RIGHT_X + 52 + 104) return -1;
  for (let i = 0; i < 3; i++) {
    const oy = oy0 + i * 78 + 46;
    if (y >= oy && y <= oy + 20) return i;
  }
  return -1;
}

export function startButtonAt(x, y) { return x >= 520 && x <= 760 && y >= 560 && y <= 604; }
export function nextSeasonButtonAt(x, y) { return x >= 520 && x <= 760 && y >= 446 && y <= 490; }
export function playAgainButtonAt(x, y) { return x >= 520 && x <= 760 && y >= 480 && y <= 524; }
