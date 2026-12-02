// Sunpetal Valley — static game configuration.
// One source of truth for crops, seasons, economy and pacing, so tuning never
// means hunting magic numbers through the renderer or the loop.

// Canvas logical size (the page scales it, the game always draws at this size).
export const VIEW_W = 1280;
export const VIEW_H = 800;

// Garden layout.
export const COLS = 6;
export const ROWS = 4;
export const PLOT_W = 126;
export const PLOT_H = 104;
export const GARDEN_X = 232;
export const GARDEN_Y = 118;

// Time: one in-game day is a real minute; a season is a week of days.
export const DAY_LENGTH_S = 60;
export const DAYS_PER_SEASON = 7;
export const SEASONS = [
  { name: 'Spring',  sky: '#8fd3e8', grass: '#79c95a', leaf: '#4da34a', accent: '#ff8fb3' },
  { name: 'Summer',  sky: '#ffd94d', grass: '#5fb84a', leaf: '#2f8f3a', accent: '#ff9f1c' },
  { name: 'Autumn',  sky: '#f2a65a', grass: '#c98f3d', leaf: '#c96a1e', accent: '#e4572e' },
  { name: 'Winter',  sky: '#bcd6ea', grass: '#9db98a', leaf: '#5a7d5a', accent: '#7fb3d5' },
];

// Crops. growTicks = watered ticks needed to reach the next stage (4 stages:
// 0 seeds, 1 sprout, 2 growing, 3 ripe). sell = coins per harvested crop.
// seasonLock: -1 = any season, otherwise the season index that unlocks it.
export const CROPS = {
  carrot:    { name: 'Carrot',    color: '#ff7f2a', leaf: '#3f9e3f', seedPrice: 3,  sell: 6,  growTicks: 2, seasonLock: -1, blurb: 'Fast & friendly' },
  tomato:    { name: 'Tomato',    color: '#e63946', leaf: '#2e7d32', seedPrice: 5,  sell: 11, growTicks: 3, seasonLock: -1, blurb: 'Juicy classic' },
  pumpkin:   { name: 'Pumpkin',   color: '#f4841e', leaf: '#1b7a2e', seedPrice: 9,  sell: 22, growTicks: 4, seasonLock: 2,  blurb: 'Autumn giant' },
  moonberry: { name: 'Moonberry', color: '#9b5de5', leaf: '#6a4c93', seedPrice: 14, sell: 34, growTicks: 4, seasonLock: 1,  blurb: 'Glows at dusk' },
};
export const CROP_ORDER = ['carrot', 'tomato', 'pumpkin', 'moonberry'];

// Economy / goals.
export const START_COINS = 40;
export const START_SEEDS = { carrot: 5, tomato: 3, pumpkin: 0, moonberry: 0 };
export const SEASON_GOAL = [60, 140, 260, 420]; // cumulative coins banked to beat each season
export const ORDER_SLOTS = 3;
export const ORDER_REWARD_MULT = 1.6; // orders pay more than raw selling

// Pests: an aphid lands on a random planted plot every so often and eats the
// crop if it is not squashed in time.
export const PEST_EVERY_S = 26;
export const PEST_EAT_S = 18;

// Growth tick: every 4 seconds a watered plot advances one tick.
export const GROW_TICK_S = 4;
export const WATER_LASTS_S = 22;
