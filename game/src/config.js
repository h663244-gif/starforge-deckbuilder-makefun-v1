// Starforge Salvage: every tuning number, card, enemy, relic and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the window.

export const FIELD = { width: 1280, height: 720 };

export const PLAYER = { maxHp: 60, startScrap: 12, startEnergy: 3, handSize: 5 };

export const LAYOUT = {
  topBar: 48,
  mapStrip: { x: 24, y: 56, h: 34 },
  enemy: { y: 118, w: 158, h: 168, gap: 26 },
  playerPanel: { x: 24, y: 316, w: 250, h: 138 },
  endTurn: { x: 1064, y: 316, w: 192, h: 52 },
  energy: { x: 196, y: 586, r: 44 },
  hand: { y: 478, w: 148, h: 198, gap: 10 },
  drawPile: { x: 24, y: 560, w: 118, h: 96 },
  discardPile: { x: 1138, y: 560, w: 118, h: 96 },
  hint: { y: 700 },
};

export const PALETTE = {
  backdrop: '#070b16',
  space: '#0b1226',
  nebula: '#16224a',
  panel: '#131c33',
  panelEdge: '#3d5a8f',
  text: '#eaf0ff',
  muted: '#93a3c4',
  gold: '#f2c94c',
  scrap: '#f2c94c',
  energy: '#4fd8ff',
  hp: '#5ad06e',
  block: '#6aa8ff',
  attack: '#ff7a5c',
  cardA: '#1b2a52',
  cardB: '#24386b',
  enemyA: '#3a1f2e',
  enemyB: '#4a2438',
  boss: '#4a1e2e',
  good: '#5ad06e',
  bad: '#ff6b6b',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

// Card definitions: id, name, cost, kind, text, art glyph and art colour.
// kind: attack | skill | power-ish (charge). combo: playing an attack right after
// another attack triggers the Scrap Combo bonus written on the card.
export const CARD_DEFS = {
  strike:   { name: 'Laser Strike', cost: 1, kind: 'attack', dmg: 6, text: 'Deal 6 damage.', glyph: '▲', art: '#ff7a5c' },
  shield:   { name: 'Deflector', cost: 1, kind: 'skill', block: 5, text: 'Gain 5 Shield.', glyph: '▣', art: '#6aa8ff' },
  charge:   { name: 'Overcharge', cost: 0, kind: 'skill', over: 2, text: 'Gain 2 Overcharge. Next attack +2 per Overcharge.', glyph: 'ϟ', art: '#f2c94c' },
  salvage:  { name: 'Salvage Run', cost: 1, kind: 'skill', scrap: 2, draw: 1, text: 'Gain 2 Scrap. Draw 1 card.', glyph: '⬡', art: '#5ad06e' },
  lance:    { name: 'Plasma Lance', cost: 2, kind: 'attack', dmg: 9, text: 'Deal 9 damage. Combo: +4.', glyph: '◆', art: '#c98cff' },
  burst:    { name: 'Ion Burst', cost: 1, kind: 'attack', dmg: 3, hits: 3, text: 'Deal 3 damage 3 times.', glyph: '✦', art: '#4fd8ff' },
  ablative: { name: 'Ablative Hull', cost: 2, kind: 'skill', block: 9, text: 'Gain 9 Shield.', glyph: '▤', art: '#6aa8ff' },
  repair:   { name: 'Field Repair', cost: 1, kind: 'skill', heal: 5, text: 'Restore 5 Hull.', glyph: '✚', art: '#5ad06e' },
  cannon:   { name: 'Scrap Cannon', cost: 1, kind: 'attack', dmg: 4, scrapDmg: 1, text: 'Deal 4 + Scrap damage (max +6).', glyph: '●', art: '#f2c94c' },
  surge:    { name: 'Scrap Surge', cost: 1, kind: 'skill', draw: 2, text: 'Draw 2. Combo: gain 1 Energy.', glyph: '≋', art: '#4fd8ff' },
  overload: { name: 'Overload', cost: 1, kind: 'attack', dmg: 8, selfDmg: 2, text: 'Deal 8 damage. Take 2 damage.', glyph: '✖', art: '#ff7a5c' },
  siphon:   { name: 'Siphon Beam', cost: 2, kind: 'attack', dmg: 7, heal: 3, text: 'Deal 7 damage. Restore 3 Hull.', glyph: '◈', art: '#5ad06e' },
};

export const STARTER_DECK = ['strike', 'strike', 'strike', 'strike', 'shield', 'shield', 'shield', 'charge', 'charge', 'salvage'];

export const REWARD_POOL = ['lance', 'burst', 'ablative', 'repair', 'cannon', 'surge', 'overload', 'siphon'];

export const ENEMY_DEFS = {
  drone:   { name: 'Scrap Drone', hp: 18, glyph: '▲', color: '#ff8a6b', scrap: 6, patterns: [{ k: 'attack', n: 5 }, { k: 'attack', n: 7 }, { k: 'block', n: 5 }] },
  turret:  { name: 'Sentry Turret', hp: 24, glyph: '▣', color: '#ffb35c', scrap: 8, patterns: [{ k: 'block', n: 7 }, { k: 'attack', n: 9 }, { k: 'attack', n: 6 }] },
  raider:  { name: 'Void Raider', hp: 22, glyph: '◆', color: '#c98cff', scrap: 9, patterns: [{ k: 'attack', n: 6 }, { k: 'debuff', n: 2 }, { k: 'attack', n: 8 }] },
  warden:  { name: 'Warden Elite', hp: 34, glyph: '⬢', color: '#ff5c8a', scrap: 16, patterns: [{ k: 'buff', n: 3 }, { k: 'attack', n: 10 }, { k: 'attack', n: 12 }] },
  leviathan: { name: 'Void Leviathan', hp: 42, glyph: '✦', color: '#ff3d5e', scrap: 30, patterns: [{ k: 'attack', n: 9 }, { k: 'buff', n: 4 }, { k: 'attack', n: 14 }, { k: 'debuff', n: 3 }] },
};

export const RELIC_DEFS = {
  coil:   { name: 'Solar Coil', glyph: '☀', text: '+1 Energy on turn 1 of each combat.' },
  magnet: { name: 'Scrap Magnet', glyph: '∩', text: '+4 Scrap after each combat.' },
  plating:{ name: 'Hull Plating', glyph: '▣', text: '+8 Max Hull.' },
  core:   { name: 'Overcharge Core', glyph: 'ϟ', text: 'Start each combat with 2 Overcharge.' },
};

export const ROOM_KINDS = { combat: '⚔', elite: '★', rest: '✚', shop: '◈', boss: '✦' };
