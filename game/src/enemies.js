// Enemies: creation and the visible intent each enemy declares before it acts.
// Intent kinds: attack (number = damage), block (number = shield), buff (number = strength),
// debuff (number = weaken applied to the player). Intents are rolled from the seeded RNG
// one turn ahead, so the player always sees what is coming.
import { ENEMY_DEFS } from './config.js';
import { pickFrom } from './random.js';

export const INTENT_LABEL = { attack: 'ATTACK', block: 'BLOCK', buff: 'BUFF', debuff: 'DEBUFF' };
export const INTENT_ICON = { attack: '⚔', block: '▣', buff: '▲', debuff: '▼' };

export function createEnemy(kind, random, elite) {
  const def = ENEMY_DEFS[kind];
  const hp = elite ? def.hp + 8 : def.hp;
  const enemy = {
    kind, name: def.name, glyph: def.glyph, color: def.color,
    hp, maxHp: hp, block: 0, strength: 0, intent: null, alive: true, hitFlash: 0,
  };
  rollIntent(enemy, random);
  return enemy;
}

export function rollIntent(enemy, random) {
  const def = ENEMY_DEFS[enemy.kind];
  const pattern = pickFrom(random, def.patterns);
  enemy.intent = { k: pattern.k, n: pattern.n };
}

export function enemyIntentText(enemy) {
  if (!enemy.intent) return '';
  return `${INTENT_ICON[enemy.intent.k]} ${INTENT_LABEL[enemy.intent.k]} ${enemy.intent.n}`;
}
