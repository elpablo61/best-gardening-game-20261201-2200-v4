// Sunpetal Valley — game state: the garden, the wallet, the orders, the year.
// Pure data plus the small mutations the loop and the input layer share.

import {
  COLS, ROWS, CROPS, CROP_ORDER, DAYS_PER_SEASON, START_COINS, START_SEEDS,
  ORDER_SLOTS, ORDER_REWARD_MULT, SEASON_GOAL,
} from './config.js';

export const TOOLS = { TROWEL: 'trowel', CAN: 'can', BASKET: 'basket' };

export function emptyPlot() {
  return { crop: null, stage: 0, ticks: 0, water: 0, pest: 0, sparkle: 0 };
}

export function createState() {
  const plots = [];
  for (let r = 0; r < ROWS; r++) {
    const row = [];
    for (let c = 0; c < COLS; c++) row.push(emptyPlot());
    plots.push(row);
  }
  return {
    day: 1,                 // 1..28 across the year
    dayT: 0,                // seconds into the current day
    coins: START_COINS,
    banked: 0,              // coins earned in total (drives the season goal)
    seeds: { ...START_SEEDS },
    harvest: { carrot: 0, tomato: 0, pumpkin: 0, moonberry: 0 },
    plots,
    orders: [],
    selectedSeed: 'carrot',
    tool: TOOLS.CAN,        // the watering can is the default hand
    selectedOrder: -1,
    streak: 0,              // consecutive harvests without a wither
    bestStreak: 0,
    harvestedTotal: 0,
    message: 'Welcome to Sunpetal Valley! Pick a seed, plant it, water it.',
    messageT: 0,
    rain: 0,                // seconds of rain left (waters everything)
    pestTimer: 0,
    growTimer: 0,
    over: false,            // year finished
    seasonDone: false,      // season summary overlay showing
    seasonDoneT: 0,
    paused: false,
    started: false,         // title screen dismissed
    floaters: [],           // {x, y, text, color, t} rising feedback text
    splashes: [],           // {x, y, t} watering droplets
  };
}

export function seasonIndex(state) {
  return Math.min(3, Math.floor((state.day - 1) / DAYS_PER_SEASON));
}

export function seasonGoal(state) {
  return SEASON_GOAL[seasonIndex(state)];
}

export function seasonDay(state) {
  return ((state.day - 1) % DAYS_PER_SEASON) + 1;
}

export function cropUnlocked(state, key) {
  const lock = CROPS[key].seasonLock;
  return lock === -1 || seasonIndex(state) >= lock;
}

export function plantedCount(state) {
  let n = 0;
  for (const row of state.plots) for (const p of row) if (p.crop) n++;
  return n;
}

export function ripeCount(state) {
  let n = 0;
  for (const row of state.plots) for (const p of row) if (p.crop && p.stage >= 3) n++;
  return n;
}

// ---- market orders -------------------------------------------------------

function randomOrder(state) {
  const unlocked = CROP_ORDER.filter((k) => cropUnlocked(state, k));
  const key = unlocked[Math.floor(Math.random() * unlocked.length)];
  const qty = 2 + Math.floor(Math.random() * 3); // 2..4
  const reward = Math.round(CROPS[key].sell * qty * ORDER_REWARD_MULT);
  return { crop: key, qty, reward, done: false };
}

export function refillOrders(state) {
  while (state.orders.length < ORDER_SLOTS) state.orders.push(randomOrder(state));
  state.orders = state.orders.slice(0, ORDER_SLOTS);
}

export function newDayOrders(state) {
  // Each morning one random open order is replaced by a fresh one.
  const open = state.orders.map((o, i) => (o.done ? -1 : i)).filter((i) => i >= 0);
  if (open.length) state.orders[open[Math.floor(Math.random() * open.length)]] = randomOrder(state);
  refillOrders(state);
}

// ---- demo states for the screenshots (real game state, seeded) -----------

export function seedDemo(state, shot) {
  // shot 2: a mid-Spring garden, can in hand, crops at every stage.
  // shot 3: a late-Summer garden, moonberries glowing, basket full.
  // shot 4: harvest morning with orders ready to deliver.
  const put = (r, c, crop, stage, water = 1) => {
    const p = state.plots[r][c];
    p.crop = crop; p.stage = stage; p.ticks = 0; p.water = water ? 18 : 0;
  };
  if (shot === 2) {
    state.day = 4; state.coins = 73; state.banked = 68;
    state.seeds = { carrot: 4, tomato: 2, pumpkin: 0, moonberry: 0 };
    state.harvest = { carrot: 2, tomato: 1, pumpkin: 0, moonberry: 0 };
    put(0, 0, 'carrot', 3); put(0, 1, 'carrot', 2); put(0, 2, 'carrot', 1); put(0, 3, 'carrot', 0);
    put(1, 0, 'tomato', 3); put(1, 1, 'tomato', 2); put(1, 2, 'tomato', 1);
    put(2, 1, 'tomato', 3); put(2, 2, 'carrot', 3); put(2, 4, 'tomato', 2);
    put(3, 0, 'carrot', 2); put(3, 3, 'tomato', 1);
    state.plots[1][1].pest = 10;
    state.orders = [
      { crop: 'carrot', qty: 3, reward: 29, done: false },
      { crop: 'tomato', qty: 2, reward: 35, done: false },
      { crop: 'carrot', qty: 2, reward: 19, done: false },
    ];
    state.message = 'Water the thirsty beds — ripe crops are ready to pick!';
    state.tool = TOOLS.CAN;
  } else if (shot === 3) {
    state.day = 12; state.coins = 214; state.banked = 232;
    state.seeds = { carrot: 6, tomato: 4, pumpkin: 2, moonberry: 3 };
    state.harvest = { carrot: 5, tomato: 4, pumpkin: 1, moonberry: 2 };
    put(0, 0, 'moonberry', 3); put(0, 1, 'moonberry', 2); put(0, 2, 'tomato', 3);
    put(0, 3, 'tomato', 3); put(0, 4, 'carrot', 3); put(0, 5, 'carrot', 2);
    put(1, 0, 'moonberry', 3); put(1, 1, 'tomato', 2); put(1, 2, 'pumpkin', 2);
    put(1, 3, 'pumpkin', 1); put(1, 4, 'carrot', 3); put(1, 5, 'tomato', 3);
    put(2, 0, 'carrot', 3); put(2, 1, 'carrot', 1); put(2, 2, 'moonberry', 1);
    put(2, 3, 'tomato', 3); put(2, 4, 'pumpkin', 3); put(2, 5, 'carrot', 0);
    put(3, 1, 'tomato', 2); put(3, 2, 'carrot', 3); put(3, 4, 'moonberry', 3);
    state.orders = [
      { crop: 'moonberry', qty: 2, reward: 109, done: false },
      { crop: 'pumpkin', qty: 2, reward: 70, done: false },
      { crop: 'tomato', qty: 4, reward: 70, done: false },
    ];
    state.message = 'Summer! Moonberries glow — harvest them before dusk.';
    state.tool = TOOLS.BASKET;
  } else if (shot === 4) {
    state.day = 6; state.coins = 96; state.banked = 121;
    state.seeds = { carrot: 3, tomato: 5, pumpkin: 0, moonberry: 0 };
    state.harvest = { carrot: 4, tomato: 3, pumpkin: 0, moonberry: 0 };
    put(0, 0, 'carrot', 3); put(0, 1, 'carrot', 3); put(0, 2, 'tomato', 3);
    put(0, 4, 'carrot', 2); put(1, 1, 'tomato', 3); put(1, 2, 'carrot', 1);
    put(2, 0, 'tomato', 2); put(2, 3, 'carrot', 3); put(3, 2, 'tomato', 1);
    state.orders = [
      { crop: 'carrot', qty: 3, reward: 29, done: true },
      { crop: 'tomato', qty: 2, reward: 35, done: false },
      { crop: 'carrot', qty: 2, reward: 19, done: false },
    ];
    state.message = 'Order delivered! +29 coins — the market loves you.';
    state.tool = TOOLS.CAN;
  }
  state.started = true;
}
