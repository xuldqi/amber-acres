// Amber Acres — everything the player sees, painted on one 2D canvas: the warm farm, the
// plots with crops at four visible stages, the farmer with their tool, the hens, the pond,
// the shop panel and the day/season HUD. Warm palette throughout; each crop reads at a glance.

import {
  CHICKEN_BUTTON, CHICKEN_PRICE, COOP, CROP_ORDER, CROPS, DAY_LENGTH_SECONDS,
  DAYS_PER_SEASON, EGG_PRICE, FIELD, GOAL_GOLD, MESSAGE_BAR, PANEL, POND,
  SEASON_NAMES, SELL_BUTTON, SLEEP_BUTTON, TOOL_ORDER, TOOLS, UPGRADE_ORDER,
  UPGRADES, dayInSeason, seasonOfDay, seedBuyRect, seedRowRect,
  toolButtonRect, upgradeButtonRect,
} from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_WIN = 'win';

const SEASON_SKY = ['#bfe3f2', '#a5d8f0', '#f2c98a', '#cfe0ee'];
const SEASON_GROUND = ['#8fce6e', '#79c25e', '#c9a35a', '#e8eef2'];
const SEASON_TINT = ['rgba(255, 220, 240, 0.10)', 'rgba(255, 240, 150, 0.06)', 'rgba(240, 140, 60, 0.10)', 'rgba(200, 220, 255, 0.16)'];

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, value, x, y, size, colour, align = 'left', bold = false) {
  ctx.fillStyle = colour;
  ctx.font = `${bold ? 'bold ' : ''}${size}px "Trebuchet MS", Verdana, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(value, x, y);
}

/** Which of the four visible growth stages a crop is in (3 is ready). */
function growthStage(crop) {
  if (!crop) return -1;
  return Math.min(3, Math.floor(crop.growth * 4));
}

/** One crop plant, drawn at (cx, cy) with its base on the soil; stage 0 is a sprout, 3 is ripe. */
function drawCrop(ctx, crop, cx, cy) {
  const def = CROPS[crop.id];
  const stage = growthStage(crop);
  const leaf = def.leaf;
  ctx.strokeStyle = leaf;
  ctx.fillStyle = leaf;
  ctx.lineWidth = 3;
  if (stage === 0) {
    ctx.beginPath();
    ctx.moveTo(cx - 8, cy + 6);
    ctx.quadraticCurveTo(cx - 10, cy - 4, cx - 2, cy - 6);
    ctx.moveTo(cx + 8, cy + 6);
    ctx.quadraticCurveTo(cx + 10, cy - 4, cx + 2, cy - 6);
    ctx.stroke();
    return;
  }
  // Stem.
  const top = cy - (stage === 1 ? 12 : stage === 2 ? 22 : 28);
  ctx.beginPath();
  ctx.moveTo(cx, cy + 8);
  ctx.lineTo(cx, top);
  ctx.stroke();
  // Leaves.
  ctx.beginPath();
  ctx.ellipse(cx - 9, cy - 4, 9, 4, -0.5, 0, Math.PI * 2);
  ctx.ellipse(cx + 9, cy - 8, 9, 4, 0.5, 0, Math.PI * 2);
  ctx.fill();
  if (crop.id === 'pumpkin') {
    // Squash sits on the ground beside its vine.
    ctx.fillStyle = def.colour;
    ctx.beginPath();
    ctx.ellipse(cx + 12, cy + 4, stage === 3 ? 13 : 8, stage === 3 ? 10 : 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b45f06';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx + 12, cy - 6);
    ctx.lineTo(cx + 12, cy + 12);
    ctx.stroke();
    if (stage === 3) {
      ctx.fillStyle = def.colour;
      ctx.beginPath();
      ctx.ellipse(cx - 14, cy + 5, 9, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  if (stage === 1) return;
  if (stage === 2) {
    ctx.fillStyle = def.colour;
    ctx.beginPath();
    ctx.arc(cx, top - 2, 5, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  // Ripe: the crop's fruit or flower, with a glint so ripe plots pop.
  ctx.fillStyle = def.colour;
  if (crop.id === 'sunpetal') {
    for (let i = 0; i < 8; i += 1) {
      const angle = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(cx + Math.cos(angle) * 9, top - 4 + Math.sin(angle) * 9, 5, 3, angle, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#7a4a12';
    ctx.beginPath();
    ctx.arc(cx, top - 4, 6, 0, Math.PI * 2);
    ctx.fill();
  } else if (crop.id === 'moonberry') {
    for (const [dx, dy] of [[-8, -2], [7, -6], [0, 4], [9, 2]]) {
      ctx.beginPath();
      ctx.arc(cx + dx, top + dy, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (crop.id === 'emberpepper') {
    for (const [dx, dy, tilt] of [[-8, 2, 0.6], [8, 0, -0.6], [0, 8, 0.2]]) {
      ctx.save();
      ctx.translate(cx + dx, top + dy);
      ctx.rotate(tilt);
      ctx.beginPath();
      ctx.ellipse(0, 0, 4, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  } else if (crop.id === 'frostturnip') {
    ctx.fillStyle = '#f4f8ff';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 2, 10, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#9db8d6';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx - 6, cy - 2);
    ctx.lineTo(cx + 6, cy - 2);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.arc(cx - 12, top - 14, 1.6, 0, Math.PI * 2);
  ctx.arc(cx + 12, top - 10, 1.2, 0, Math.PI * 2);
  ctx.fill();
}

function drawPlot(ctx, plot, season) {
  const col = plot.index % FIELD.cols;
  const row = Math.floor(plot.index / FIELD.cols);
  const x = FIELD.x + col * FIELD.cell;
  const y = FIELD.y + row * FIELD.cell;
  const cx = x + FIELD.cell / 2;
  const cy = y + FIELD.cell / 2;
  // Grass tufts on untilled plots.
  if (!plot.tilled) {
    ctx.fillStyle = season === 3 ? '#dfe8ee' : '#7cc35f';
    roundRect(ctx, x + 4, y + 4, FIELD.cell - 8, FIELD.cell - 8, 10);
    ctx.fill();
    ctx.strokeStyle = season === 3 ? '#b9c9d4' : '#5da244';
    ctx.lineWidth = 2;
    for (const [dx, dy] of [[-16, -8], [4, 10], [18, -12]]) {
      ctx.beginPath();
      ctx.moveTo(cx + dx, cy + dy + 8);
      ctx.lineTo(cx + dx - 3, cy + dy - 2);
      ctx.moveTo(cx + dx, cy + dy + 8);
      ctx.lineTo(cx + dx + 3, cy + dy - 2);
      ctx.stroke();
    }
    return;
  }
  // Tilled soil: darker and damp-looking when watered.
  ctx.fillStyle = plot.crop?.watered ? '#5d3d24' : '#7a5230';
  roundRect(ctx, x + 4, y + 4, FIELD.cell - 8, FIELD.cell - 8, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 2;
  for (let line = 1; line <= 2; line += 1) {
    ctx.beginPath();
    ctx.moveTo(x + 10, y + 8 + line * 22);
    ctx.lineTo(x + FIELD.cell - 10, y + 8 + line * 22);
    ctx.stroke();
  }
  if (plot.crop?.watered) {
    ctx.fillStyle = '#7ec8f2';
    for (const [dx, dy] of [[-18, -16], [16, -18], [0, 16]]) {
      ctx.beginPath();
      ctx.ellipse(cx + dx, cy + dy, 3, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (plot.crop) drawCrop(ctx, plot.crop, cx, cy + 4);
}

function drawChicken(ctx, chicken) {
  const bob = Math.sin(chicken.phase) * 1.5;
  ctx.fillStyle = '#fff8ea';
  ctx.beginPath();
  ctx.ellipse(chicken.x, chicken.y + bob, 13, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(chicken.x + 9, chicken.y - 8 + bob, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e5484d';
  ctx.beginPath();
  ctx.arc(chicken.x + 8, chicken.y - 14 + bob, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f08c1e';
  ctx.beginPath();
  ctx.moveTo(chicken.x + 14, chicken.y - 8 + bob);
  ctx.lineTo(chicken.x + 19, chicken.y - 6 + bob);
  ctx.lineTo(chicken.x + 14, chicken.y - 5 + bob);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#f08c1e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(chicken.x - 4, chicken.y + 9);
  ctx.lineTo(chicken.x - 4, chicken.y + 14);
  ctx.moveTo(chicken.x + 4, chicken.y + 9);
  ctx.lineTo(chicken.x + 4, chicken.y + 14);
  ctx.stroke();
}

function drawFarmer(ctx, farmer) {
  const { x, y } = farmer;
  const swing = farmer.swing > 0 ? Math.sin((0.25 - farmer.swing) / 0.25 * Math.PI) * 0.9 : 0;
  const bob = farmer.moving ? Math.sin(Date.now() / 90) * 1.5 : 0;
  ctx.save();
  ctx.translate(x, y + bob);
  // Legs and blue overalls.
  ctx.fillStyle = '#3b6ea5';
  roundRect(ctx, -9, -2, 18, 20, 5);
  ctx.fill();
  ctx.fillStyle = '#5b3a1e';
  ctx.fillRect(-9, 16, 7, 5);
  ctx.fillRect(2, 16, 7, 5);
  // Shirt.
  ctx.fillStyle = '#c94f4f';
  roundRect(ctx, -11, -20, 22, 20, 7);
  ctx.fill();
  // Arms: one holds the tool.
  ctx.strokeStyle = '#c94f4f';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-10, -14);
  ctx.lineTo(-16, 2);
  ctx.moveTo(10, -14);
  ctx.lineTo(16 * farmer.facing, -2);
  ctx.stroke();
  // Head and straw hat.
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath();
  ctx.arc(0, -28, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8b64c';
  ctx.beginPath();
  ctx.ellipse(0, -34, 15, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -35, 8, Math.PI, 0);
  ctx.fill();
  // The tool in hand, swinging when used.
  ctx.save();
  ctx.translate(16 * farmer.facing, -2);
  ctx.rotate(swing * farmer.facing);
  ctx.strokeStyle = '#8a5a2b';
  ctx.lineWidth = 4;
  if (farmer.tool === 'hoe') {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(10 * farmer.facing, -22);
    ctx.stroke();
    ctx.fillStyle = '#9aa5b1';
    ctx.beginPath();
    ctx.moveTo(10 * farmer.facing, -22);
    ctx.lineTo(18 * farmer.facing, -16);
    ctx.lineTo(12 * farmer.facing, -12);
    ctx.closePath();
    ctx.fill();
  } else if (farmer.tool === 'water') {
    ctx.fillStyle = '#4a90c2';
    roundRect(ctx, -2, -16, 14, 12, 3);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(12, -12);
    ctx.lineTo(20, -18);
    ctx.stroke();
  } else if (farmer.tool === 'seed') {
    ctx.fillStyle = '#d9a441';
    ctx.beginPath();
    ctx.arc(6, -8, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f2b705';
    for (const [dx, dy] of [[-2, -10], [4, -12], [8, -6]]) {
      ctx.beginPath();
      ctx.arc(dx + 2, dy, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    ctx.strokeStyle = '#c8ccd2';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(8 * farmer.facing, -12, 9, -0.6, 1.8);
    ctx.stroke();
  }
  ctx.restore();
  ctx.restore();
}

function drawButton(ctx, rect, label, sub, enabled, selected) {
  ctx.fillStyle = selected ? '#f2b705' : enabled ? '#fff3d6' : '#d8cfc0';
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 8);
  ctx.fill();
  ctx.strokeStyle = selected ? '#a67c00' : '#b09a6a';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, label, rect.x + rect.w / 2, rect.y + rect.h / 2 - (sub ? 7 : 0), 15, '#4a3220', 'center', true);
  if (sub) text(ctx, sub, rect.x + rect.w / 2, rect.y + rect.h / 2 + 11, 11, '#7a5c38', 'center');
}

function drawPanel(ctx, state) {
  ctx.fillStyle = 'rgba(255, 248, 230, 0.94)';
  roundRect(ctx, PANEL.x - 8, PANEL.y - 8, PANEL.w + 16, PANEL.h + 16, 14);
  ctx.fill();
  ctx.strokeStyle = '#c9a86a';
  ctx.lineWidth = 2;
  ctx.stroke();

  text(ctx, 'TOOLS  (keys 1-4)', PANEL.x, 106, 14, '#7a4f1d', 'left', true);
  TOOL_ORDER.forEach((toolId, index) => {
    const tool = TOOLS[toolId];
    const rect = toolButtonRect(index);
    drawButton(ctx, rect, `${tool.key}  ${tool.name}`, tool.blurb, true, state.farmer.tool === toolId);
  });

  text(ctx, 'SEEDS  (click a row to pick it, +Buy for one more)', PANEL.x, 232, 14, '#7a4f1d', 'left', true);
  CROP_ORDER.forEach((cropId, index) => {
    const crop = CROPS[cropId];
    const row = seedRowRect(index);
    const selected = state.selectedSeed === cropId;
    ctx.fillStyle = selected ? '#ffe9a8' : '#fffaf0';
    roundRect(ctx, row.x, row.y, row.w, row.h, 8);
    ctx.fill();
    ctx.strokeStyle = selected ? '#a67c00' : '#d8c9a3';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = crop.colour;
    ctx.beginPath();
    ctx.arc(row.x + 18, row.y + 24, 9, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, crop.name, row.x + 34, row.y + 16, 14, '#4a3220', 'left', true);
    const inSeason = crop.seasons.includes(seasonOfDay(state.day));
    text(ctx, `${crop.growSeconds}s · ${inSeason ? 'in season' : 'slow now'} · sell ${crop.sellPrice}g`, row.x + 34, row.y + 35, 11, '#7a5c38');
    text(ctx, `own ${state.seeds[cropId]}`, row.x + row.w - 96, row.y + 16, 12, '#4a3220', 'right');
    const buy = seedBuyRect(index);
    drawButton(ctx, buy, `+ Buy ${crop.seedPrice}g`, null, state.gold >= crop.seedPrice, false);
  });

  text(ctx, 'UPGRADES', PANEL.x, 528, 14, '#7a4f1d', 'left', true);
  UPGRADE_ORDER.forEach((upgradeId, index) => {
    const upgrade = UPGRADES[upgradeId];
    const rect = upgradeButtonRect(index);
    const owned = state.upgrades[upgradeId];
    drawButton(ctx, rect, owned ? `✓ ${upgrade.name}` : `${upgrade.name} — ${upgrade.price}g`, upgrade.blurb, !owned && state.gold >= upgrade.price, owned);
  });

  const harvestCount = CROP_ORDER.reduce((sum, id) => sum + state.harvest[id], 0);
  drawButton(ctx, CHICKEN_BUTTON, `Hen ${CHICKEN_PRICE}g`, `${state.chickens.length}/5 in coop`, state.gold >= CHICKEN_PRICE && state.chickens.length < 5, false);
  drawButton(ctx, SELL_BUTTON, 'Sell Harvest', `${harvestCount} crops · ${state.eggs} eggs`, harvestCount + state.eggs > 0, false);
  drawButton(ctx, SLEEP_BUTTON, 'Sleep Until Morning  (B)', 'Crops grow · hens lay eggs', true, false);
}

function drawHud(ctx, state) {
  ctx.fillStyle = 'rgba(74, 50, 32, 0.92)';
  roundRect(ctx, 0, 0, 1280, 64, 0);
  ctx.fill();
  const season = seasonOfDay(state.day);
  text(ctx, `☀  Day ${state.day} · ${SEASON_NAMES[season]} ${dayInSeason(state.day)}/${DAYS_PER_SEASON}`, 24, 32, 20, '#ffe9a8', 'left', true);
  // Day clock: a small sun arc showing how far the day has run.
  const clockX = 330;
  ctx.strokeStyle = '#ffe9a8';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(clockX, 40, 16, Math.PI, 0);
  ctx.stroke();
  const angle = Math.PI + state.timeOfDay * Math.PI;
  ctx.fillStyle = '#f2b705';
  ctx.beginPath();
  ctx.arc(clockX + Math.cos(angle) * 16, 40 - Math.sin(angle) * 16, 5, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, 'Gold', 400, 22, 12, '#d8c9a3');
  text(ctx, `${state.gold}g`, 400, 46, 20, '#ffe9a8', 'left', true);
  // Goal progress bar.
  const goalX = 500;
  text(ctx, `Goal ${GOAL_GOLD}g`, goalX, 22, 12, '#d8c9a3');
  ctx.fillStyle = '#2c1e10';
  roundRect(ctx, goalX, 34, 180, 14, 7);
  ctx.fill();
  ctx.fillStyle = '#f2b705';
  roundRect(ctx, goalX, 34, Math.min(180, (state.gold / GOAL_GOLD) * 180), 14, 7);
  ctx.fill();
  // Inventory summary: seeds and harvest, colour-coded per crop.
  let ix = 720;
  text(ctx, 'Seeds', ix, 22, 12, '#d8c9a3');
  CROP_ORDER.forEach((id, index) => {
    ctx.fillStyle = CROPS[id].colour;
    ctx.beginPath();
    ctx.arc(ix + index * 48 + 8, 46, 5, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, String(state.seeds[id]), ix + index * 48 + 17, 46, 14, '#fff3d6', 'left', true);
  });
  ix = 990;
  text(ctx, 'Harvest', ix, 22, 12, '#d8c9a3');
  CROP_ORDER.forEach((id, index) => {
    ctx.fillStyle = CROPS[id].colour;
    ctx.beginPath();
    ctx.arc(ix + index * 36 + 8, 46, 5, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, String(state.harvest[id]), ix + index * 36 + 17, 46, 14, '#fff3d6', 'left', true);
  });
  text(ctx, `Eggs ${state.eggs}`, 1268, 46, 14, '#fff3d6', 'right', true);
}

function drawMeadow(ctx, state, random) {
  // A tended strip below the field: path, flower beds and a fence.
  const season = seasonOfDay(state.day);
  ctx.fillStyle = season === 3 ? '#e6edf2' : '#a5d977';
  roundRect(ctx, 24, 664, 876, 76, 12);
  ctx.fill();
  ctx.fillStyle = '#d9b380';
  roundRect(ctx, 24, 690, 876, 22, 10);
  ctx.fill();
  const flowers = ['#e5484d', '#f2b705', '#8b5cf6', '#f08c1e', '#ffffff'];
  for (let i = 0; i < 14; i += 1) {
    const x = 48 + i * 62 + ((i * 37) % 20);
    const y = 676 + ((i * 53) % 10);
    ctx.fillStyle = flowers[i % flowers.length];
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f2b705';
    ctx.beginPath();
    ctx.arc(x, y, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  void random;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function drawBackground(state) {
    const season = seasonOfDay(state.day);
    const sky = ctx.createLinearGradient(0, 0, 0, 800);
    sky.addColorStop(0, SEASON_SKY[season]);
    sky.addColorStop(0.5, '#fdf6e3');
    sky.addColorStop(1, SEASON_GROUND[season]);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 1280, 800);
    ctx.fillStyle = SEASON_TINT[season];
    ctx.fillRect(0, 0, 1280, 800);
    // Soft sun and drifting clouds.
    ctx.fillStyle = 'rgba(255, 236, 160, 0.9)';
    ctx.beginPath();
    ctx.arc(1150, 40, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    for (const [cx, cy, r] of [[180, 30, 22], [420, 44, 18], [880, 28, 20]]) {
      ctx.beginPath();
      ctx.ellipse(cx, cy, r * 1.8, r * 0.6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawCoop(state) {
    ctx.fillStyle = '#e8d9b0';
    roundRect(ctx, COOP.x, COOP.y, COOP.w, COOP.h, 10);
    ctx.fill();
    ctx.strokeStyle = '#a67c52';
    ctx.lineWidth = 3;
    ctx.stroke();
    text(ctx, 'Hen House', COOP.x + 12, COOP.y + 18, 14, '#7a4f1d', 'left', true);
    text(ctx, `${state.chickens.length} hens · ${state.eggs} eggs`, COOP.x + 12, COOP.y + 38, 12, '#7a5c38');
    // A little wooden coop.
    ctx.fillStyle = '#b5763f';
    ctx.beginPath();
    ctx.moveTo(COOP.x + 24, COOP.y + 150);
    ctx.lineTo(COOP.x + 24, COOP.y + 100);
    ctx.lineTo(COOP.x + 64, COOP.y + 78);
    ctx.lineTo(COOP.x + 104, COOP.y + 100);
    ctx.lineTo(COOP.x + 104, COOP.y + 150);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#5d3d24';
    ctx.beginPath();
    ctx.arc(COOP.x + 64, COOP.y + 132, 10, 0, Math.PI * 2);
    ctx.fill();
    for (const chicken of state.chickens) drawChicken(ctx, chicken);
  }

  function drawPond(state) {
    const season = seasonOfDay(state.day);
    ctx.fillStyle = season === 3 ? '#cfe0ee' : '#7ec8e3';
    ctx.beginPath();
    ctx.ellipse(POND.x + POND.w / 2, POND.y + POND.h / 2, POND.w / 2, POND.h / 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#5a8fb9';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 2;
    for (const [dx, dy, len] of [[-40, -20, 30], [10, 10, 36], [40, -30, 24]]) {
      ctx.beginPath();
      ctx.moveTo(POND.x + POND.w / 2 + dx, POND.y + POND.h / 2 + dy);
      ctx.lineTo(POND.x + POND.w / 2 + dx + len, POND.y + POND.h / 2 + dy);
      ctx.stroke();
    }
    text(ctx, season === 3 ? 'Frozen Pond' : 'Duck Pond', POND.x + POND.w / 2, POND.y + POND.h - 18, 13, '#2f5d7a', 'center', true);
  }

  function drawMessage(state) {
    ctx.fillStyle = 'rgba(74, 50, 32, 0.92)';
    roundRect(ctx, MESSAGE_BAR.x, MESSAGE_BAR.y, MESSAGE_BAR.w, MESSAGE_BAR.h, 10);
    ctx.fill();
    const shown = state.messageTimer > 0 || state.message.length > 0 ? state.message : 'WASD move · click a plot to use the tool · B sleep · P pause';
    text(ctx, shown, MESSAGE_BAR.x + 16, MESSAGE_BAR.y + 20, 14, '#ffe9a8');
  }

  function drawSeasonFlash(state) {
    if (state.seasonFlashTimer <= 0) return;
    ctx.fillStyle = 'rgba(74, 50, 32, 0.85)';
    roundRect(ctx, 340, 84, 600, 52, 12);
    ctx.fill();
    text(ctx, state.seasonFlash, 640, 110, 22, '#ffe9a8', 'center', true);
  }

  function drawOverlay(state, screen, best) {
    if (screen === SCREEN_TITLE) {
      ctx.fillStyle = 'rgba(40, 26, 12, 0.55)';
      ctx.fillRect(0, 0, 1280, 800);
      ctx.fillStyle = '#fff8e6';
      roundRect(ctx, 380, 190, 520, 400, 18);
      ctx.fill();
      ctx.strokeStyle = '#c9a86a';
      ctx.lineWidth = 3;
      ctx.stroke();
      text(ctx, 'Amber Acres', 640, 242, 46, '#7a4f1d', 'center', true);
      text(ctx, 'A little farm, four seasons, one harvest goal.', 640, 284, 16, '#7a5c38', 'center');
      text(ctx, 'Till the soil, plant seeds, water them,', 640, 332, 16, '#4a3220', 'center');
      text(ctx, 'harvest when ripe and sell for gold.', 640, 358, 16, '#4a3220', 'center');
      text(ctx, 'Hens lay eggs every morning. Reach 500g', 640, 384, 16, '#4a3220', 'center');
      text(ctx, 'before the year ends — and mind the seasons:', 640, 410, 16, '#4a3220', 'center');
      text(ctx, 'each crop has its favourite one.', 640, 436, 16, '#4a3220', 'center');
      text(ctx, 'WASD / arrows move · mouse uses the tool', 640, 482, 15, '#7a4f1d', 'center', true);
      text(ctx, '1-4 tools · Q change seed · B sleep · P pause', 640, 508, 15, '#7a4f1d', 'center', true);
      text(ctx, 'Press Space or click to start', 640, 556, 20, '#c94f4f', 'center', true);
      void best;
    } else if (screen === SCREEN_PAUSED) {
      ctx.fillStyle = 'rgba(40, 26, 12, 0.55)';
      ctx.fillRect(0, 0, 1280, 800);
      text(ctx, 'Paused', 640, 380, 44, '#fff3d6', 'center', true);
      text(ctx, 'Press P to keep farming', 640, 430, 18, '#ffe9a8', 'center');
    } else if (screen === SCREEN_WIN) {
      ctx.fillStyle = 'rgba(40, 26, 12, 0.55)';
      ctx.fillRect(0, 0, 1280, 800);
      ctx.fillStyle = '#fff8e6';
      roundRect(ctx, 340, 220, 600, 320, 18);
      ctx.fill();
      ctx.strokeStyle = '#c9a86a';
      ctx.lineWidth = 3;
      ctx.stroke();
      text(ctx, 'Harvest Goal Reached!', 640, 280, 36, '#7a4f1d', 'center', true);
      text(ctx, `You earned ${state.gold}g on Day ${state.day} — the farm is thriving.`, 640, 336, 17, '#4a3220', 'center');
      text(ctx, `Crops harvested: ${state.harvested} · Gold earned: ${state.earned}g`, 640, 372, 16, '#7a5c38', 'center');
      text(ctx, 'Press Space to keep playing your farm.', 640, 440, 18, '#c94f4f', 'center', true);
    }
  }

  function draw(state, screen, ui) {
    drawBackground(state);
    drawPond(state);
    drawCoop(state);
    const openRows = state.upgrades.extraField ? FIELD.baseRows + FIELD.extraRows : FIELD.baseRows;
    for (let index = 0; index < FIELD.cols * openRows; index += 1) {
      drawPlot(ctx, state.plots[index], seasonOfDay(state.day));
    }
    drawMeadow(ctx, state);
    // Hover highlight on the plot under the mouse.
    if (ui.mouse.inside && screen === SCREEN_PLAY && ui.hoverPlot) {
      const col = ui.hoverPlot.index % FIELD.cols;
      const row = Math.floor(ui.hoverPlot.index / FIELD.cols);
      ctx.strokeStyle = 'rgba(255, 233, 168, 0.95)';
      ctx.lineWidth = 3;
      roundRect(ctx, FIELD.x + col * FIELD.cell + 4, FIELD.y + row * FIELD.cell + 4, FIELD.cell - 8, FIELD.cell - 8, 10);
      ctx.stroke();
    }
    drawFarmer(ctx, state.farmer);
    drawPanel(ctx, state);
    drawHud(ctx, state);
    drawMessage(state);
    drawSeasonFlash(state);
    drawOverlay(state, screen);
    void DAY_LENGTH_SECONDS;
  }

  return { draw };
}
