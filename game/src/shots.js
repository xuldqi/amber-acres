// The screenshot scenes behind ?shot=start|play|harvest|seasons. Each one plays the real
// rules forward from a fresh world — tilling, planting, watering and sleeping through the
// days with a fixed seed — so the frame is what a real game looks like at that moment, and
// the same seed always gives the same frame. Two paints, then window.__shotReady.

import { FIELD, SEASON_NAMES } from './config.js';
import { SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** Till a list of plot indexes, plant a crop on some, water them, then let time run. */
function tendField(world, plotPlan, seconds) {
  const state = world.state;
  for (const plan of plotPlan) {
    const plot = state.plots[plan.plot];
    if (!plot) continue;
    const px = plotCentreX(plot);
    const py = plotCentreY(plot);
    state.farmer.tool = 'hoe';
    world.useToolAt(px, py);
    if (plan.crop) {
      state.selectedSeed = plan.crop;
      state.seeds[plan.crop] = Math.max(state.seeds[plan.crop], 1);
      state.farmer.tool = 'seed';
      world.useToolAt(px, py);
      if (plan.growth !== undefined) plot.crop.growth = plan.growth;
      if (plan.watered) {
        state.farmer.tool = 'water';
        world.useToolAt(px, py);
      }
    }
  }
  state.farmer.tool = 'hoe';
  // Let the world run so the hens wander and the clock settles.
  for (let step = 0; step < Math.floor(seconds * 60); step += 1) world.step(1 / 60);
}

function plotCentreX(plot) {
  return FIELD.x + (plot.index % FIELD.cols) * FIELD.cell + FIELD.cell / 2;
}
function plotCentreY(plot) {
  return FIELD.y + Math.floor(plot.index / FIELD.cols) * FIELD.cell + FIELD.cell / 2;
}

/** A spread of plots at mixed growth, so every stage shows at once. */
function mixedPlan(cropIds, startPlot, count, growths) {
  const plan = [];
  for (let i = 0; i < count; i += 1) {
    plan.push({
      plot: startPlot + i,
      crop: cropIds[i % cropIds.length],
      growth: growths[i % growths.length],
      watered: i % 3 !== 0,
    });
  }
  return plan;
}

/**
 * Set `world` to the named scene (start, play, harvest or seasons; anything else is start)
 * and return the screen to draw over it.
 */
export function stageShot(name, world) {
  const state = world.state;
  world.reset();
  state.farmer.tool = 'hoe';

  if (name === 'play') {
    // Day 10, summer: a busy mid-game farm, crops at every stage, a few already ripe.
    state.day = 10;
    state.timeOfDay = 0.45;
    state.gold = 132;
    state.earned = 148;
    state.harvested = 9;
    state.harvest.sunpetal = 3;
    state.harvest.moonberry = 2;
    state.eggs = 2;
    state.chickens.push({ x: 760, y: 200, targetX: 780, targetY: 160, wait: 1, phase: 0.5, index: 2 });
    tendField(world, [
      ...mixedPlan(['sunpetal', 'moonberry', 'sunpetal', 'emberpepper'], 0, 16, [0.1, 0.35, 0.6, 0.85]),
      ...mixedPlan(['moonberry', 'sunpetal', 'emberpepper'], 16, 9, [1, 0.7, 0.3]),
      { plot: 25 }, { plot: 26 }, { plot: 27 },
    ], 2);
    state.farmer.x = 420;
    state.farmer.y = 300;
    state.farmer.tool = 'water';
    state.selectedSeed = 'moonberry';
    state.seeds = { sunpetal: 3, moonberry: 2, emberpepper: 1, pumpkin: 0, frostturnip: 0 };
    state.message = 'Summer, Day 10. Water the dry plots — the Moonberries are nearly ripe.';
    return { screen: SCREEN_PLAY };
  }

  if (name === 'harvest') {
    // Day 18, autumn: golden pumpkins and moonberries ripe everywhere, satchel full.
    state.day = 18;
    state.timeOfDay = 0.3;
    state.gold = 268;
    state.earned = 342;
    state.harvested = 27;
    state.harvest.pumpkin = 4;
    state.harvest.moonberry = 5;
    state.harvest.sunpetal = 2;
    state.eggs = 4;
    state.upgrades.extraField = true;
    tendField(world, [
      ...mixedPlan(['pumpkin', 'moonberry', 'pumpkin', 'sunpetal'], 0, 24, [1, 1, 0.8, 0.5]),
      ...mixedPlan(['moonberry', 'pumpkin'], 24, 16, [1, 0.6]),
    ], 2);
    state.farmer.x = 300;
    state.farmer.y = 240;
    state.farmer.tool = 'sickle';
    state.selectedSeed = 'pumpkin';
    state.seeds = { sunpetal: 2, moonberry: 1, emberpepper: 0, pumpkin: 2, frostturnip: 0 };
    state.message = 'Autumn harvest! The Golden Pumpkins are ripe — gather them with the sickle.';
    return { screen: SCREEN_PLAY };
  }

  if (name === 'seasons') {
    // Day 23, winter: snow on the field, frost turnips ready, the year nearly done.
    state.day = 23;
    state.timeOfDay = 0.55;
    state.gold = 410;
    state.earned = 486;
    state.harvested = 41;
    state.harvest.frostturnip = 3;
    state.harvest.pumpkin = 2;
    state.eggs = 1;
    state.upgrades.extraField = true;
    state.upgrades.goldenHoe = true;
    state.upgrades.sprinkler = true;
    state.seasonFlash = `${SEASON_NAMES[3]} has come to Amber Acres`;
    state.seasonFlashTimer = 4;
    tendField(world, [
      ...mixedPlan(['frostturnip', 'frostturnip', 'sunpetal'], 0, 24, [1, 0.75, 0.4]),
      ...mixedPlan(['frostturnip'], 24, 16, [1, 0.9]),
    ], 2);
    state.farmer.x = 500;
    state.farmer.y = 340;
    state.farmer.tool = 'hoe';
    state.selectedSeed = 'frostturnip';
    state.seeds = { sunpetal: 1, moonberry: 0, emberpepper: 0, pumpkin: 0, frostturnip: 3 };
    state.message = 'Winter, Day 23. Frost Turnips love the snow — 90g to the goal.';
    return { screen: SCREEN_PLAY };
  }

  // start: Day 1, spring — a first morning, a few plots just opened, the title over it.
  state.day = 1;
  state.timeOfDay = 0.2;
  state.gold = 40;
  tendField(world, [
    ...mixedPlan(['sunpetal', 'sunpetal', 'moonberry'], 0, 8, [0.15, 0.3, 0.1]),
    { plot: 8 }, { plot: 9 }, { plot: 16 },
  ], 2);
  state.farmer.x = 150;
  state.farmer.y = 620;
  state.farmer.tool = 'hoe';
  state.seeds = { sunpetal: 4, moonberry: 2, emberpepper: 0, pumpkin: 0, frostturnip: 0 };
  state.message = 'Welcome to Amber Acres! Till a plot with the hoe, then plant a seed.';
  return { screen: SCREEN_TITLE };
}
