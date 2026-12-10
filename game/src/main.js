// Amber Acres — boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps, and the renderer paints what is there. The game moves between four
// screens: title, play, paused and the harvest-goal win screen.
//
// ?seed=N fixes the farm's random touches. ?shot=start|play|harvest|seasons (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.

import { STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_COIN, EVENT_ERROR, EVENT_HARVEST, EVENT_PLANT, EVENT_SLEEP, EVENT_TILL, EVENT_WATER, EVENT_WIN } from './world.js';
import { ACTION_CONFIRM, ACTION_CYCLE_SEED, ACTION_PAUSE, ACTION_SLEEP, ACTION_USE_TOOL, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';
import { stageShot } from './shots.js';
import {
  CHICKEN_BUTTON, CROP_ORDER, PANEL, SELL_BUTTON, SLEEP_BUTTON, TOOL_ORDER,
  seedBuyRect, seedRowRect, toolButtonRect, upgradeButtonRect,
} from './config.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function inside(point, rect) {
  return point.x >= rect.x && point.x < rect.x + rect.w && point.y >= rect.y && point.y < rect.y + rect.h;
}

/** A click on the shop panel (tools, seeds, upgrades, sell, sleep); null when it missed. */
function handlePanelClick(point) {
  const state = world.state;
  for (let index = 0; index < TOOL_ORDER.length; index += 1) {
    if (inside(point, toolButtonRect(index))) {
      state.farmer.tool = TOOL_ORDER[index];
      audio.play('coin');
      return true;
    }
  }
  for (let index = 0; index < CROP_ORDER.length; index += 1) {
    if (inside(point, seedBuyRect(index))) {
      const events = world.buySeed(CROP_ORDER[index]);
      playEvents(events);
      return true;
    }
    if (inside(point, seedRowRect(index))) {
      state.selectedSeed = CROP_ORDER[index];
      state.farmer.tool = 'seed';
      audio.play('coin');
      return true;
    }
  }
  for (let index = 0; index < 3; index += 1) {
    if (inside(point, upgradeButtonRect(index))) {
      const events = world.buyUpgrade(['extraField', 'goldenHoe', 'sprinkler'][index]);
      playEvents(events);
      return true;
    }
  }
  if (inside(point, CHICKEN_BUTTON)) {
    playEvents(world.buyChicken());
    return true;
  }
  if (inside(point, SELL_BUTTON)) {
    playEvents(world.sellAll());
    return true;
  }
  if (inside(point, SLEEP_BUTTON)) {
    playEvents(world.sleep());
    return true;
  }
  return false;
}

function playEvents(events) {
  if (events & EVENT_TILL) audio.play('till');
  if (events & EVENT_PLANT) audio.play('plant');
  if (events & EVENT_WATER) audio.play('water');
  if (events & EVENT_HARVEST) audio.play('harvest');
  if (events & EVENT_COIN) audio.play('coin');
  if (events & EVENT_ERROR) audio.play('error');
  if (events & EVENT_SLEEP) audio.play('sleep');
  if (events & EVENT_WIN) audio.play('win');
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, { mouse: { x: 0, y: 0, inside: false }, hoverPlot: null });
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Till a plot, plant a seed, water it.');
  }

  function handleClicks() {
    let click = input.takeClick();
    while (click) {
      audio.unlock();
      if (screen === SCREEN_TITLE || screen === SCREEN_WIN) {
        startGame();
        return;
      }
      if (screen !== SCREEN_PLAY) {
        click = input.takeClick();
        continue;
      }
      if (click.x >= PANEL.x - 8) {
        handlePanelClick(click);
      } else {
        playEvents(world.useToolAt(click.x, click.y));
      }
      click = input.takeClick();
    }
  }

  function handleActions() {
    const toolKey = input.takeToolKey();
    if (toolKey !== null && screen === SCREEN_PLAY) {
      world.state.farmer.tool = TOOL_ORDER[toolKey];
      audio.play('coin');
    }
    const actions = input.takeActions();
    if (actions & ACTION_CONFIRM) {
      audio.unlock();
      if (screen === SCREEN_TITLE || screen === SCREEN_WIN) startGame();
      else if (screen === SCREEN_PLAY) playEvents(world.useToolOnFarmer());
    }
    if (actions & ACTION_PAUSE) {
      if (screen === SCREEN_PLAY) {
        screen = SCREEN_PAUSED;
        announce('Paused.');
      } else if (screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      }
    }
    if (actions & ACTION_SLEEP && screen === SCREEN_PLAY) playEvents(world.sleep());
    if (actions & ACTION_CYCLE_SEED && screen === SCREEN_PLAY) {
      const order = CROP_ORDER;
      const next = order[(order.indexOf(world.state.selectedSeed) + 1) % order.length];
      world.state.selectedSeed = next;
      world.state.farmer.tool = 'seed';
      audio.play('coin');
    }
    if (actions & ACTION_USE_TOOL && screen === SCREEN_PLAY) playEvents(world.useToolOnFarmer());
  }

  function step() {
    if (screen === SCREEN_TITLE) {
      world.step(STEP);
      return;
    }
    const direction = input.direction();
    world.moveFarmer(direction.x, direction.y, STEP);
    const events = world.step(STEP);
    playEvents(events);
    if (events & EVENT_WIN && !world.state.winShown) {
      world.state.winShown = true;
      screen = SCREEN_WIN;
      announce(`Harvest goal reached! ${world.state.gold} gold.`);
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleClicks();
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    const hoverPlot = screen === SCREEN_PLAY && input.mouse.inside
      ? world.plotAtPixel(input.mouse.x, input.mouse.y)
      : null;
    renderer.draw(world.state, screen, { mouse: input.mouse, hoverPlot });
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });
  window.addEventListener('keydown', () => audio.unlock(), { once: true });

  announce('Amber Acres. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
