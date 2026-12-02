// Sunpetal Valley — game loop, day/season clock, growth, pests, rain and
// the market. Wires state + input + render together and nothing else.

import {
  DAY_LENGTH_S, DAYS_PER_SEASON, CROPS, CROP_ORDER, GROW_TICK_S,
  WATER_LASTS_S, PEST_EVERY_S, PEST_EAT_S, SEASON_GOAL,
  GARDEN_X, GARDEN_Y, PLOT_W, PLOT_H,
} from './config.js';
import {
  createState, refillOrders, newDayOrders, seedDemo, seasonIndex,
} from './state.js';
import { draw } from './render.js';
import { attachInput } from './input.js';
import { sfx, ensureAudio } from './audio.js';

// Error trap: any uncaught error is shown on the page (and in the title, so a
// headless screenshot run can spot it) instead of failing silently.
window.__errors = [];
window.addEventListener('error', (e) => {
  window.__errors.push(String(e.message || e.error));
  document.getElementById('err').textContent = 'ERROR: ' + window.__errors.join(' | ');
  document.title = 'ERROR: ' + window.__errors[0];
});

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

let state = createState();
refillOrders(state);

// Demo states for screenshots: ?demo=2|3|4 seeds a real mid/late game.
// Plain play (no param) starts fresh on the title screen.
const demo = Number(new URLSearchParams(location.search).get('demo') || 0);
if (demo >= 2 && demo <= 4) seedDemo(state, demo);

const ui = { mx: 0, my: 0, mouseIn: false, hoverPlot: null };

function say(msg) {
  state.message = msg;
  state.messageT = 0;
}

function floater(x, y, text, color) {
  state.floaters.push({ x, y, text, color, t: 0 });
}

function plotXY(r, c) {
  return { x: GARDEN_X + c * (PLOT_W + 10) + PLOT_W / 2, y: GARDEN_Y + r * (PLOT_H + 10) + PLOT_H / 2 };
}

const actions = {
  say,

  plant(r, c) {
    const p = state.plots[r][c];
    const key = state.selectedSeed;
    if (p.crop) { say('That bed is already planted — water it or wait for harvest.'); sfx.error(); return; }
    if (state.seeds[key] <= 0) {
      say(`No ${CROPS[key].name} seeds left — click the packet again to buy one (${CROPS[key].seedPrice} coins).`);
      sfx.error(); return;
    }
    state.seeds[key]--;
    p.crop = key; p.stage = 0; p.ticks = 0; p.water = 0; p.sparkle = 1;
    const { x, y } = plotXY(r, c);
    floater(x, y - 20, `Planted ${CROPS[key].name}!`, '#fff');
    say(`${CROPS[key].name} planted. Water it so it can grow!`);
    state.tool = 'can';
    sfx.plant();
  },

  water(r, c, mx, my) {
    const p = state.plots[r][c];
    if (!p.crop) { say('Nothing planted here yet — pick a seed and plant first.'); sfx.error(); return; }
    if (p.stage >= 3) { say('Already ripe! Harvest it with the basket (key 3).'); return; }
    p.water = WATER_LASTS_S;
    state.splashes.push({ x: mx ?? plotXY(r, c).x, y: (my ?? plotXY(r, c).y) - 10, t: 0 });
    const { x, y } = plotXY(r, c);
    floater(x, y - 20, '💧 watered', '#bfe3ff');
    sfx.water();
  },

  harvest(r, c) {
    const p = state.plots[r][c];
    if (!p.crop) { say('Empty bed — plant something first.'); sfx.error(); return; }
    if (p.stage < 3) { say(`${CROPS[p.crop].name} is not ripe yet — keep watering it.`); sfx.error(); return; }
    const key = p.crop;
    state.harvest[key]++;
    state.harvestedTotal++;
    state.streak++; state.bestStreak = Math.max(state.bestStreak, state.streak);
    const { x, y } = plotXY(r, c);
    floater(x, y - 20, `+1 ${CROPS[key].name}`, CROPS[key].color);
    p.crop = null; p.stage = 0; p.ticks = 0; p.water = 0; p.pest = 0; p.sparkle = 1;
    say(`Harvested a ${CROPS[key].name}! Deliver it at the market for bonus coins.`);
    sfx.harvest();
  },

  squashPest(r, c) {
    const p = state.plots[r][c];
    if (p.pest <= 0) return;
    p.pest = 0;
    const { x, y } = plotXY(r, c);
    floater(x, y - 20, 'Squashed!', '#ffd2d2');
    say('Aphid squashed — the crop is safe!');
    sfx.squash();
  },

  deliverOrder(i) {
    const o = state.orders[i];
    if (!o) return;
    if (o.done) { say('That order is already delivered.'); return; }
    if (state.harvest[o.crop] < o.qty) {
      say(`Need ${o.qty} ${CROPS[o.crop].name} — you have ${state.harvest[o.crop]}. Harvest more!`);
      sfx.error(); return;
    }
    state.harvest[o.crop] -= o.qty;
    state.coins += o.reward;
    state.banked += o.reward;
    o.done = true;
    say(`Order delivered! +${o.reward} coins — the market loves fresh ${CROPS[o.crop].name}.`);
    sfx.coin();
    setTimeout(() => { state.orders[i] = null; state.orders = state.orders.filter(Boolean); refillOrders(state); }, 900);
  },

  nextSeason() {
    state.seasonDone = false;
    state.dayT = 0;
    say(`Welcome to ${['Spring', 'Summer', 'Autumn', 'Winter'][seasonIndex(state)]} — new seeds may be in the shop!`);
    sfx.season();
  },

  restart() {
    // Mutate the same state object in place: input.js holds a reference to
    // it, so replacing the object would leave clicks acting on a dead state.
    const fresh = createState();
    for (const k of Object.keys(state)) delete state[k];
    Object.assign(state, fresh);
    refillOrders(state);
    state.started = true;
    say('A fresh year begins — plant your first seeds!');
  },
};

attachInput(canvas, state, ui, actions);

// ---- simulation tick ------------------------------------------------------

function spawnPest() {
  const planted = [];
  for (let r = 0; r < state.plots.length; r++)
    for (let c = 0; c < state.plots[r].length; c++) {
      const p = state.plots[r][c];
      if (p.crop && p.pest <= 0) planted.push([r, c]);
    }
  if (!planted.length) return;
  const [r, c] = planted[Math.floor(Math.random() * planted.length)];
  state.plots[r][c].pest = PEST_EAT_S;
  say('🐛 An aphid landed on a crop! Click it to squash it!');
}

function advanceDay() {
  state.day++;
  state.dayT = 0;
  newDayOrders(state);
  // A little morning rain now and then waters every bed for free.
  if (Math.random() < 0.3) {
    state.rain = 8;
    for (const row of state.plots) for (const p of row) if (p.crop) p.water = Math.max(p.water, WATER_LASTS_S);
    say('🌧 Morning rain — every bed is watered!');
    sfx.rain();
  } else {
    say(`Day ${state.day} — the market has a fresh order. Keep growing!`);
  }
  if ((state.day - 1) % DAYS_PER_SEASON === 0 && state.day > 1) {
    // Season boundary.
    if (state.day > 28) { state.over = true; return; }
    state.seasonDone = true;
    sfx.season();
  }
  if (state.day > 28) state.over = true;
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;

  if (state.started && !state.paused && !state.seasonDone && !state.over) {
    state.dayT += dt;
    state.growTimer += dt;
    state.pestTimer += dt;
    if (state.rain > 0) state.rain -= dt;
    if (state.dayT >= DAY_LENGTH_S) advanceDay();
    if (state.growTimer >= GROW_TICK_S) {
      state.growTimer = 0;
      for (const row of state.plots) {
        for (const p of row) {
          if (p.crop && p.stage < 3 && p.water > 0) {
            p.ticks++;
            if (p.ticks >= CROPS[p.crop].growTicks) {
              p.ticks = 0; p.stage++;
              p.sparkle = 1;
              if (p.stage === 3) sfx.grow();
            }
          }
          if (p.water > 0) p.water -= GROW_TICK_S;
          if (p.pest > 0) {
            p.pest -= GROW_TICK_S;
            if (p.pest <= 0 && p.crop) {
              // The aphid ate the crop.
              p.crop = null; p.stage = 0; p.ticks = 0; p.water = 0;
              state.streak = 0;
              say('An aphid ate a crop! Squash them faster next time.');
              sfx.error();
            }
          }
          if (p.sparkle > 0) p.sparkle -= dt * 1.5;
        }
      }
    }
    if (state.pestTimer >= PEST_EVERY_S) { state.pestTimer = 0; spawnPest(); }
  }

  for (const f of state.floaters) f.t += dt;
  state.floaters = state.floaters.filter((f) => f.t < 1.4);
  for (const s of state.splashes) s.t += dt;
  state.splashes = state.splashes.filter((s) => s.t < 0.5);
  if (state.messageT !== undefined) state.messageT += dt;

  draw(ctx, state, ui);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Expose the live state for headless verification runs.
window.__game = { get state() { return state; } };
