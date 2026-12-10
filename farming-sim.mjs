// Amber Acres — headless world simulation: play 40 days with a random-but-seeded farmer
// (till, plant, water, harvest, buy, sell, sleep) and fail loudly on any crash or stuck
// state. Run: node farming-sim.mjs
import { createRandom } from './game/src/random.js';
import { createWorld } from './game/src/world.js';
import { CROP_ORDER, FIELD } from './game/src/config.js';

const random = createRandom(20261210);
const world = createWorld(random);
const state = world.state;

let actions = 0;
let errors = 0;
const tools = ['hoe', 'water', 'seed', 'sickle'];

function randomPlotPixel() {
  const col = random.int(0, FIELD.cols - 1);
  const row = random.int(0, FIELD.baseRows - 1);
  return {
    x: FIELD.x + col * FIELD.cell + FIELD.cell / 2,
    y: FIELD.y + row * FIELD.cell + FIELD.cell / 2,
  };
}

// 40 days * 75 seconds a day, stepped at 1/60 s, with a random action every half second.
const totalSteps = 40 * 75 * 60;
for (let step = 0; step < totalSteps; step += 1) {
  if (step % 30 === 0) {
    const roll = random.next();
    try {
      if (roll < 0.45) {
        state.farmer.tool = random.pick(tools);
        const point = randomPlotPixel();
        world.useToolAt(point.x, point.y);
      } else if (roll < 0.55) {
        state.selectedSeed = random.pick(CROP_ORDER);
        world.buySeed(state.selectedSeed);
      } else if (roll < 0.62) {
        world.sellAll();
      } else if (roll < 0.68) {
        world.buyChicken();
      } else if (roll < 0.74) {
        world.buyUpgrade(random.pick(['extraField', 'goldenHoe', 'sprinkler']));
      } else if (roll < 0.8) {
        world.sleep();
      } else {
        world.moveFarmer(random.range(-1, 1), random.range(-1, 1), 1 / 60);
      }
      actions += 1;
    } catch (err) {
      errors += 1;
      console.error(`action failed at step ${step}: ${err.message}`);
    }
  }
  const events = world.step(1 / 60);
  if (events < 0 || events > 255) {
    errors += 1;
    console.error(`bad event flags ${events} at step ${step}`);
  }
  if (!Number.isFinite(state.gold) || !Number.isFinite(state.day)) {
    throw new Error(`non-finite state at step ${step}: gold=${state.gold} day=${state.day}`);
  }
}

const tilled = state.plots.filter((p) => p.tilled).length;
const planted = state.plots.filter((p) => p.crop).length;
console.log(`sim done: day ${state.day}, gold ${state.gold}g, earned ${state.earned}g, harvested ${state.harvested}, tilled ${tilled}, planted ${planted}, chickens ${state.chickens.length}, eggs ${state.eggs}, actions ${actions}, errors ${errors}`);
if (errors > 0) process.exit(1);
if (state.day < 40) throw new Error(`only reached day ${state.day}, expected 40+`);
console.log('40-day simulation passed.');
