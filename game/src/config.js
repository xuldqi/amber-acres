// Amber Acres — every tunable number and the screen layout live here, so the rest of the
// game reads like a recipe instead of a pile of magic numbers. Original crop names only:
// Sunpetal, Moonberry, Ember Pepper, Golden Pumpkin and Frost Turnip are invented for this farm.

export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 800;

/** One in-game day lasts this long in real seconds: long enough to work a field, short enough to sleep. */
export const DAY_LENGTH_SECONDS = 75;
/** Days in a season; four seasons make one year of 28 days. */
export const DAYS_PER_SEASON = 7;
export const SEASON_NAMES = ['Spring', 'Summer', 'Autumn', 'Winter'];
/** Gold needed to win the season goal. */
export const GOAL_GOLD = 500;
/** Starting gold and the first seeds in the satchel. */
export const START_GOLD = 40;

export const STEP = 1 / 60;

/** The farm grid: 8 columns, 5 rows to start, 2 more rows when the extra field is bought. */
export const FIELD = { x: 24, y: 88, cols: 8, baseRows: 5, extraRows: 2, cell: 80 };
export const COOP = { x: 700, y: 88, w: 200, h: 190 };
export const POND = { x: 700, y: 300, w: 200, h: 188 };
export const PANEL = { x: 928, y: 88, w: 328, h: 704 };
export const MESSAGE_BAR = { x: 24, y: 752, w: 876, h: 40 };

/** Crops: growth seconds are the watered time from seed to ready; out of season they grow slower. */
export const CROPS = {
  sunpetal: {
    id: 'sunpetal', name: 'Sunpetal', growSeconds: 45, seedPrice: 4, sellPrice: 12,
    seasons: [0, 1], colour: '#f2b705', leaf: '#3f9e4d',
    blurb: 'Quick yellow blooms. Loves spring and summer sun.',
  },
  moonberry: {
    id: 'moonberry', name: 'Moonberry', growSeconds: 70, seedPrice: 9, sellPrice: 26,
    seasons: [1, 2], colour: '#8b5cf6', leaf: '#4c7a3f',
    blurb: 'Violet berries that ripen after dusk. Summer and autumn.',
  },
  emberpepper: {
    id: 'emberpepper', name: 'Ember Pepper', growSeconds: 100, seedPrice: 15, sellPrice: 44,
    seasons: [1], colour: '#e5484d', leaf: '#2f7d32',
    blurb: 'Hot red peppers. Only truly happy in high summer.',
  },
  pumpkin: {
    id: 'pumpkin', name: 'Golden Pumpkin', growSeconds: 130, seedPrice: 28, sellPrice: 75,
    seasons: [2], colour: '#f08c1e', leaf: '#5a7d2a',
    blurb: 'Big autumn squash. Slow, heavy, worth the wait.',
  },
  frostturnip: {
    id: 'frostturnip', name: 'Frost Turnip', growSeconds: 90, seedPrice: 12, sellPrice: 34,
    seasons: [3], colour: '#dfe9f5', leaf: '#5b8fb9',
    blurb: 'Pale roots that shrug off the snow. A winter crop.',
  },
};
export const CROP_ORDER = ['sunpetal', 'moonberry', 'emberpepper', 'pumpkin', 'frostturnip'];

export const EGG_PRICE = 6;
export const CHICKEN_PRICE = 30;
export const MAX_CHICKENS = 5;

export const UPGRADES = {
  extraField: { id: 'extraField', name: 'Extra Field', price: 60, blurb: '+16 plots (2 new rows)' },
  goldenHoe: { id: 'goldenHoe', name: 'Golden Hoe', price: 80, blurb: 'Hoe tills 3 plots at once' },
  sprinkler: { id: 'sprinkler', name: 'Sprinkler', price: 120, blurb: 'Waters every plot each morning' },
};
export const UPGRADE_ORDER = ['extraField', 'goldenHoe', 'sprinkler'];

export const TOOLS = {
  hoe: { id: 'hoe', name: 'Hoe', key: '1', blurb: 'Till grass into soil' },
  water: { id: 'water', name: 'Watering Can', key: '2', blurb: 'Water a tilled plot' },
  seed: { id: 'seed', name: 'Seeds', key: '3', blurb: 'Plant the chosen seed' },
  sickle: { id: 'sickle', name: 'Sickle', key: '4', blurb: 'Harvest a ready crop' },
};
export const TOOL_ORDER = ['hoe', 'water', 'seed', 'sickle'];

/** Right-panel button rectangles, shared by the renderer and the click handling. */
export function toolButtonRect(index) {
  return {
    x: PANEL.x + (index % 2) * 164,
    y: 120 + Math.floor(index / 2) * 48,
    w: 156,
    h: 44,
  };
}
export function seedRowRect(index) {
  return { x: PANEL.x, y: 248 + index * 52, w: PANEL.w, h: 48 };
}
export function seedBuyRect(index) {
  const row = seedRowRect(index);
  return { x: row.x + row.w - 84, y: row.y + 8, w: 76, h: 32 };
}
export function upgradeButtonRect(index) {
  return { x: PANEL.x, y: 544 + index * 44, w: PANEL.w, h: 40 };
}
export const CHICKEN_BUTTON = { x: PANEL.x, y: 684, w: 160, h: 40 };
export const SELL_BUTTON = { x: PANEL.x + 168, y: 684, w: 160, h: 40 };
export const SLEEP_BUTTON = { x: PANEL.x, y: 736, w: PANEL.w, h: 40 };

/** Where the farmer starts, and how fast they walk (pixels per second). */
export const FARMER_START = { x: 560, y: 620 };
export const FARMER_SPEED = 230;

/** Which season a day number falls in (day 1 is the first day of spring). */
export function seasonOfDay(day) {
  return Math.floor((day - 1) / DAYS_PER_SEASON) % SEASON_NAMES.length;
}
export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}
/** Growth speed multiplier for a crop in a given season: 1 in season, slower out of it. */
export function seasonMultiplier(crop, seasonIndex) {
  return crop.seasons.includes(seasonIndex) ? 1 : 0.4;
}
