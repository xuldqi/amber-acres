// Amber Acres — the farm itself: plots, crops, chickens, the shop, the day clock and the
// win goal. Everything here is pure state plus small functions the loop and the screenshot
// scenes both call, so a staged scene is a real game state, not a mock-up.

import {
  CHICKEN_PRICE, CROP_ORDER, CROPS, DAY_LENGTH_SECONDS, DAYS_PER_SEASON,
  EGG_PRICE, FARMER_SPEED, FARMER_START, FIELD, GOAL_GOLD, MAX_CHICKENS,
  SEASON_NAMES, START_GOLD, UPGRADES, seasonMultiplier, seasonOfDay,
} from './config.js';

export const EVENT_NONE = 0;
export const EVENT_TILL = 1;
export const EVENT_PLANT = 2;
export const EVENT_WATER = 4;
export const EVENT_HARVEST = 8;
export const EVENT_COIN = 16;
export const EVENT_ERROR = 32;
export const EVENT_SLEEP = 64;
export const EVENT_WIN = 128;

const PLOT_COUNT = FIELD.cols * (FIELD.baseRows + FIELD.extraRows);

/** A fresh plot: grass until the hoe opens it. */
function freshPlot(index) {
  return { index, tilled: false, crop: null };
}

function freshChicken(random, index) {
  return {
    x: 730 + random.range(0, 140),
    y: 150 + random.range(0, 100),
    targetX: 800, targetY: 200, wait: random.range(0, 2),
    phase: random.range(0, Math.PI * 2), index,
  };
}

export function createWorld(random) {
  const state = {
    day: 1,
    timeOfDay: 0.12,
    gold: START_GOLD,
    earned: 0,
    harvested: 0,
    plots: Array.from({ length: PLOT_COUNT }, (_, i) => freshPlot(i)),
    farmer: { x: FARMER_START.x, y: FARMER_START.y, facing: 1, moving: false, tool: 'hoe', swing: 0 },
    selectedSeed: 'sunpetal',
    seeds: { sunpetal: 4, moonberry: 2, emberpepper: 0, pumpkin: 0, frostturnip: 0 },
    harvest: { sunpetal: 0, moonberry: 0, emberpepper: 0, pumpkin: 0, frostturnip: 0 },
    eggs: 0,
    chickens: [freshChicken(random, 0), freshChicken(random, 1)],
    upgrades: { extraField: false, goldenHoe: false, sprinkler: false },
    message: 'Welcome to Amber Acres! Till a plot with the hoe, then plant a seed.',
    messageTimer: 0,
    won: false,
    winShown: false,
    seasonFlash: '',
    seasonFlashTimer: 0,
  };

  function say(text) {
    state.message = text;
    state.messageTimer = 6;
  }

  /** How many plot rows are open right now (the extra field adds two). */
  function openRows() {
    return FIELD.baseRows + (state.upgrades.extraField ? FIELD.extraRows : 0);
  }

  function plotAtPixel(px, py) {
    const col = Math.floor((px - FIELD.x) / FIELD.cell);
    const row = Math.floor((py - FIELD.y) / FIELD.cell);
    if (col < 0 || col >= FIELD.cols || row < 0 || row >= openRows()) return null;
    return state.plots[row * FIELD.cols + col];
  }

  function plotCentre(plot) {
    const col = plot.index % FIELD.cols;
    const row = Math.floor(plot.index / FIELD.cols);
    return { x: FIELD.x + col * FIELD.cell + FIELD.cell / 2, y: FIELD.y + row * FIELD.cell + FIELD.cell / 2 };
  }

  /** Till one plot (or three in a row with the Golden Hoe). */
  function tillPlot(plot) {
    if (plot.tilled) return EVENT_NONE;
    plot.tilled = true;
    return EVENT_TILL;
  }

  function applyHoe(plot) {
    let events = EVENT_NONE;
    if (state.upgrades.goldenHoe) {
      const col = plot.index % FIELD.cols;
      for (let dc = -1; dc <= 1; dc += 1) {
        const neighbour = state.plots[plot.index + dc];
        if (neighbour && (plot.index + dc) % FIELD.cols === col + dc && dc + col >= 0 && dc + col < FIELD.cols) {
          events |= tillPlot(neighbour);
        }
      }
    } else {
      events |= tillPlot(plot);
    }
    if (events & EVENT_TILL) say('Soil opened. Plant a seed (tool 3) or water it (tool 2).');
    return events;
  }

  function applyWater(plot) {
    if (!plot.tilled || !plot.crop) return EVENT_ERROR;
    if (plot.crop.watered) return EVENT_NONE;
    plot.crop.watered = true;
    return EVENT_WATER;
  }

  function applySeed(plot) {
    const crop = CROPS[state.selectedSeed];
    if (!plot.tilled) {
      say('Till the grass first (hoe, tool 1).');
      return EVENT_ERROR;
    }
    if (plot.crop) {
      say('Something already grows here.');
      return EVENT_ERROR;
    }
    if (state.seeds[crop.id] <= 0) {
      say(`No ${crop.name} seeds left — buy more in the seed list.`);
      return EVENT_ERROR;
    }
    state.seeds[crop.id] -= 1;
    plot.crop = { id: crop.id, growth: 0, watered: false };
    say(`${crop.name} planted. Water it to help it grow.`);
    return EVENT_PLANT;
  }

  function applySickle(plot) {
    if (!plot.crop || plot.crop.growth < 1) {
      say('Nothing ripe here yet — wait for the crop to finish growing.');
      return EVENT_ERROR;
    }
    const crop = CROPS[plot.crop.id];
    state.harvest[crop.id] += 1;
    state.harvested += 1;
    plot.crop = null;
    say(`${crop.name} harvested! Sell it from the panel, or keep gathering.`);
    return EVENT_HARVEST;
  }

  /** Use the farmer's current tool on the plot under a pixel (mouse click). */
  function useToolAt(px, py) {
    const plot = plotAtPixel(px, py);
    if (!plot) return EVENT_NONE;
    state.farmer.swing = 0.25;
    const tool = state.farmer.tool;
    if (tool === 'hoe') return applyHoe(plot);
    if (tool === 'water') return applyWater(plot);
    if (tool === 'seed') return applySeed(plot);
    if (tool === 'sickle') return applySickle(plot);
    return EVENT_NONE;
  }

  /** Use the tool on the plot the farmer stands on (Space / E). */
  function useToolOnFarmer() {
    const centre = { x: state.farmer.x, y: state.farmer.y + 10 };
    return useToolAt(centre.x, centre.y);
  }

  function buySeed(cropId) {
    const crop = CROPS[cropId];
    if (state.gold < crop.seedPrice) {
      say(`Not enough gold for ${crop.name} seeds (${crop.seedPrice}g).`);
      return EVENT_ERROR;
    }
    state.gold -= crop.seedPrice;
    state.seeds[cropId] += 1;
    state.selectedSeed = cropId;
    return EVENT_COIN;
  }

  function buyChicken() {
    if (state.chickens.length >= MAX_CHICKENS) {
      say('The coop is full — five hens is plenty.');
      return EVENT_ERROR;
    }
    if (state.gold < CHICKEN_PRICE) {
      say(`A hen costs ${CHICKEN_PRICE}g. Sell some harvest first.`);
      return EVENT_ERROR;
    }
    state.gold -= CHICKEN_PRICE;
    state.chickens.push(freshChicken(random, state.chickens.length));
    say('A new hen joins the coop. She will lay an egg each morning.');
    return EVENT_COIN;
  }

  function buyUpgrade(upgradeId) {
    const upgrade = UPGRADES[upgradeId];
    if (state.upgrades[upgradeId]) return EVENT_NONE;
    if (state.gold < upgrade.price) {
      say(`${upgrade.name} costs ${upgrade.price}g — not yet.`);
      return EVENT_ERROR;
    }
    state.gold -= upgrade.price;
    state.upgrades[upgradeId] = true;
    if (upgradeId === 'sprinkler') {
      for (const plot of state.plots) if (plot.crop) plot.crop.watered = true;
    }
    say(`${upgrade.name} bought! ${upgrade.blurb}`);
    return EVENT_COIN;
  }

  /** Sell every harvested crop and egg for gold. */
  function sellAll() {
    let gained = 0;
    for (const id of CROP_ORDER) {
      gained += state.harvest[id] * CROPS[id].sellPrice;
      state.harvest[id] = 0;
    }
    gained += state.eggs * EGG_PRICE;
    state.eggs = 0;
    if (gained === 0) {
      say('Nothing to sell yet — harvest a ripe crop first.');
      return EVENT_ERROR;
    }
    state.gold += gained;
    state.earned += gained;
    say(`Sold the harvest for ${gained}g.`);
    return EVENT_COIN;
  }

  /** End the day: crops grow overnight, hens lay, the season may turn. */
  function sleep() {
    const seasonBefore = seasonOfDay(state.day);
    for (const plot of state.plots) {
      if (!plot.crop) continue;
      const crop = CROPS[plot.crop.id];
      const overnight = plot.crop.watered ? 0.35 : 0.12;
      plot.crop.growth = Math.min(1, plot.crop.growth + overnight);
      plot.crop.watered = state.upgrades.sprinkler;
    }
    state.eggs += state.chickens.length;
    state.day += 1;
    state.timeOfDay = 0.12;
    const seasonNow = seasonOfDay(state.day);
    if (seasonNow !== seasonBefore) {
      state.seasonFlash = `${SEASON_NAMES[seasonNow]} has come to Amber Acres`;
      state.seasonFlashTimer = 4;
    }
    const dayIn = ((state.day - 1) % DAYS_PER_SEASON) + 1;
    say(`Day ${state.day} — ${SEASON_NAMES[seasonNow]} ${dayIn}. The hens laid ${state.chickens.length} egg${state.chickens.length === 1 ? '' : 's'}.`);
    return EVENT_SLEEP;
  }

  function checkWin() {
    if (!state.won && state.gold >= GOAL_GOLD) {
      state.won = true;
      return EVENT_WIN;
    }
    return EVENT_NONE;
  }

  /** Walk the farmer; returns nothing, movement is clamped to the farm. */
  function moveFarmer(dx, dy, dt) {
    const farmer = state.farmer;
    const length = Math.hypot(dx, dy);
    if (length === 0) {
      farmer.moving = false;
      return;
    }
    farmer.moving = true;
    farmer.facing = dx < 0 ? -1 : dx > 0 ? 1 : farmer.facing;
    farmer.x = Math.min(896, Math.max(28, farmer.x + (dx / length) * FARMER_SPEED * dt));
    farmer.y = Math.min(736, Math.max(96, farmer.y + (dy / length) * FARMER_SPEED * dt));
  }

  /** Advance the clock, grow crops, wander the hens. */
  function step(dt) {
    let events = EVENT_NONE;
    state.timeOfDay += dt / DAY_LENGTH_SECONDS;
    if (state.timeOfDay >= 1) {
      events |= sleep();
    }
    const season = seasonOfDay(state.day);
    for (const plot of state.plots) {
      if (!plot.crop || plot.crop.growth >= 1) continue;
      const crop = CROPS[plot.crop.id];
      const rate = (plot.crop.watered ? 1 : 0.25) * seasonMultiplier(crop, season);
      plot.crop.growth = Math.min(1, plot.crop.growth + (dt / crop.growSeconds) * rate);
    }
    for (const chicken of state.chickens) {
      chicken.phase += dt * 6;
      if (chicken.wait > 0) {
        chicken.wait -= dt;
      } else {
        const dx = chicken.targetX - chicken.x;
        const dy = chicken.targetY - chicken.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 4) {
          chicken.targetX = 716 + random.range(0, 168);
          chicken.targetY = 150 + random.range(0, 105);
          chicken.wait = random.range(0.5, 2.5);
        } else {
          chicken.x += (dx / dist) * 26 * dt;
          chicken.y += (dy / dist) * 26 * dt;
        }
      }
    }
    if (state.farmer.swing > 0) state.farmer.swing = Math.max(0, state.farmer.swing - dt);
    if (state.messageTimer > 0) state.messageTimer -= dt;
    if (state.seasonFlashTimer > 0) state.seasonFlashTimer -= dt;
    events |= checkWin();
    return events;
  }

  /** Reset to a fresh morning, keeping the same seed for replayable scenes. */
  function reset() {
    const fresh = createWorld(random).state;
    for (const key of Object.keys(state)) {
      if (key === 'plots' || key === 'chickens') continue;
      state[key] = fresh[key];
    }
    state.plots = Array.from({ length: PLOT_COUNT }, (_, i) => freshPlot(i));
    state.chickens = [freshChicken(random, 0), freshChicken(random, 1)];
  }

  return {
    state,
    openRows,
    plotAtPixel,
    plotCentre,
    useToolAt,
    useToolOnFarmer,
    buySeed,
    buyChicken,
    buyUpgrade,
    sellAll,
    sleep,
    moveFarmer,
    step,
    reset,
    say,
  };
}
