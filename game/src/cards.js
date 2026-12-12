// Card helpers: building decks, naming cards, and the text a card shows.
import { CARD_DEFS, REWARD_POOL } from './config.js';
import { sampleDistinct } from './random.js';

let uidCounter = 1;

export function makeCard(id) {
  const def = CARD_DEFS[id];
  return { uid: uidCounter, id, name: def.name, cost: def.cost, kind: def.kind, upgraded: false };
}

export function buildStarterDeck() {
  uidCounter = 1;
  return ['strike', 'strike', 'strike', 'strike', 'shield', 'shield', 'shield', 'charge', 'charge', 'salvage'].map(makeCard);
}

export function cardDef(card) { return CARD_DEFS[card.id]; }

export function cardText(card) {
  const def = CARD_DEFS[card.id];
  let text = def.text;
  if (card.upgraded) text += ' Upgraded: +3 damage / +3 Shield.';
  return text;
}

export function rollRewardCards(random) {
  return sampleDistinct(random, REWARD_POOL, 3).map(makeCard);
}

export function upgradeCard(card) {
  card.upgraded = true;
  card.name = `${CARD_DEFS[card.id].name}+`;
  return card;
}
