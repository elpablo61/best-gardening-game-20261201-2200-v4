// Sunpetal Valley — mouse + keyboard input. Every click is resolved against
// the same hit-testers the renderer uses, so what you see is what you click.

import { CROPS, CROP_ORDER, SEASON_GOAL } from './config.js';
import { TOOLS, cropUnlocked, seasonIndex, seasonGoal } from './state.js';
import { sfx, ensureAudio, toggleMute } from './audio.js';
import { plotAt, seedPacketAt, buySeedAt, toolAt, orderButtonAt,
  startButtonAt, nextSeasonButtonAt, playAgainButtonAt } from './render.js';

export function attachInput(canvas, state, ui, actions) {
  function toGame(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) * (canvas.width / rect.width),
      y: (e.clientY - rect.top) * (canvas.height / rect.height),
    };
  }

  canvas.addEventListener('mousemove', (e) => {
    const p = toGame(e);
    ui.mx = p.x; ui.my = p.y; ui.mouseIn = true;
    ui.hoverPlot = plotAt(p.x, p.y);
  });
  canvas.addEventListener('mouseleave', () => { ui.mouseIn = false; ui.hoverPlot = null; });

  canvas.addEventListener('mousedown', (e) => {
    ensureAudio();
    const p = toGame(e);
    ui.mx = p.x; ui.my = p.y;

    // Overlays first.
    if (!state.started) {
      if (startButtonAt(p.x, p.y)) { state.started = true; actions.say('Plant your first seeds — the market opens at dawn!'); sfx.season(); }
      return;
    }
    if (state.seasonDone) {
      if (nextSeasonButtonAt(p.x, p.y)) actions.nextSeason();
      return;
    }
    if (state.over) {
      if (playAgainButtonAt(p.x, p.y)) actions.restart();
      return;
    }
    if (state.paused) return;

    // Seed buy button: only this buys a seed; the packet itself selects.
    const buy = buySeedAt(p.x, p.y);
    if (buy >= 0) {
      const key = CROP_ORDER[buy];
      if (!cropUnlocked(state, key)) { actions.say(`${CROPS[key].name} unlocks in ${['Spring', 'Summer', 'Autumn', 'Winter'][CROPS[key].seasonLock]}.`); sfx.error(); return; }
      if (state.coins >= CROPS[key].seedPrice) {
        state.coins -= CROPS[key].seedPrice; state.seeds[key]++;
        actions.say(`Bought 1 ${CROPS[key].name} seed for ${CROPS[key].seedPrice} coins.`);
        sfx.coin();
      } else { actions.say(`Not enough coins for a ${CROPS[key].name} seed (${CROPS[key].seedPrice} needed).`); sfx.error(); }
      return;
    }

    // Seed packets: click selects the seed and hands you the trowel.
    const pkt = seedPacketAt(p.x, p.y);
    if (pkt >= 0) {
      const key = CROP_ORDER[pkt];
      if (!cropUnlocked(state, key)) { actions.say(`${CROPS[key].name} unlocks in ${['Spring', 'Summer', 'Autumn', 'Winter'][CROPS[key].seasonLock]}.`); sfx.error(); return; }
      state.selectedSeed = key; state.tool = TOOLS.TROWEL;
      actions.say(`${CROPS[key].name} selected — ${CROPS[key].blurb}. Click a bed to plant.`);
      return;
    }

    // Tool buttons.
    const tool = toolAt(p.x, p.y);
    if (tool >= 0) {
      state.tool = [TOOLS.TROWEL, TOOLS.CAN, TOOLS.BASKET][tool];
      actions.say(state.tool === 'can' ? 'Watering can in hand — click a bed to water it.'
        : state.tool === 'trowel' ? 'Trowel in hand — click a bed to plant the selected seed.'
        : 'Basket in hand — click a ripe crop to harvest it.');
      return;
    }

    // Market order deliver buttons.
    const ord = orderButtonAt(p.x, p.y);
    if (ord >= 0) { actions.deliverOrder(ord); return; }

    // Garden plots.
    const plot = plotAt(p.x, p.y);
    if (plot) {
      const cell = state.plots[plot.r][plot.c];
      // Aphids are squashed by any click on their plot.
      if (cell.pest > 0) { actions.squashPest(plot.r, plot.c); return; }
      if (state.tool === TOOLS.TROWEL) actions.plant(plot.r, plot.c);
      else if (state.tool === TOOLS.CAN) actions.water(plot.r, plot.c, p.x, p.y);
      else actions.harvest(plot.r, plot.c);
    }
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === '1') state.tool = TOOLS.TROWEL;
    else if (e.key === '2') state.tool = TOOLS.CAN;
    else if (e.key === '3') state.tool = TOOLS.BASKET;
    else if (e.key === 'm' || e.key === 'M') { const m = toggleMute(); actions.say(m ? 'Sound muted.' : 'Sound on.'); }
    else if (e.key === ' ') { e.preventDefault(); if (state.started && !state.over) { state.paused = !state.paused; actions.say(state.paused ? 'Paused. Press Space to resume.' : 'Back to the garden!'); } }
    else if (e.key === 'r' || e.key === 'R') { if (state.started) actions.restart(); }
    else if (e.key === 'Enter') {
      if (!state.started) { state.started = true; actions.say('Plant your first seeds — the market opens at dawn!'); }
      else if (state.seasonDone) actions.nextSeason();
      else if (state.over) actions.restart();
    }
  });
}
