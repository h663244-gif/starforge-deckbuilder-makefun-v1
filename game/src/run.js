// The run: deck, draw/discard/exhaust piles, energy, combat turns, rewards,
// rest, shop, relics and victory/defeat. No drawing and no browser in here:
// render.js paints this state and main.js feeds it clicks and keys.
import { PLAYER, RELIC_DEFS, CARD_DEFS } from './config.js';
import { buildStarterDeck, makeCard, rollRewardCards, upgradeCard } from './cards.js';
import { createEnemy, rollIntent } from './enemies.js';
import { generateStarMap, advanceMap, nodeById } from './mapgen.js';
import { createRandom, shuffleDeck, sampleDistinct } from './random.js';

export function createRun(seed) {
  const random = createRandom(seed);
  const run = {
    seed, random,
    screen: 'title',
    hp: PLAYER.maxHp, maxHp: PLAYER.maxHp, scrap: PLAYER.startScrap,
    relics: [], deck: buildStarterDeck(),
    drawPile: [], discardPile: [], exhaustPile: [], hand: [],
    energy: 0, maxEnergy: PLAYER.startEnergy,
    block: 0, overcharge: 0, weakenTurns: 0,
    enemies: [], turn: 0, lastKind: null, comboFlash: '',
    starMap: generateStarMap(random),
    currentNode: null, rewardCards: [], shopItems: [],
    floats: [], log: ['Salvage pilot ready. Choose a room on the star map.'],
    selectedUid: null, targetIndex: 0, roomsCleared: 0, kills: 0,
    relicNotice: '',
  };
  return run;
}

export function startRun(run) {
  run.screen = 'map';
  run.log.push('Run started. Pick a glowing room.');
}

export function addFloat(run, text, color) {
  run.floats.push({ text, color: color || '#eaf0ff', age: 0 });
  if (run.floats.length > 6) run.floats.shift();
}

export function say(run, message) {
  run.log.push(message);
  if (run.log.length > 4) run.log.shift();
}

function hasRelic(run, id) { return run.relics.includes(id); }

export function drawCards(run, count) {
  for (let i = 0; i < count; i += 1) {
    if (run.drawPile.length === 0) {
      if (run.discardPile.length === 0) return;
      run.drawPile = shuffleDeck(run.random, run.discardPile.splice(0));
      say(run, 'Discard shuffled back into the draw pile.');
    }
    run.hand.push(run.drawPile.pop());
  }
}

export function enterNode(run, nodeId) {
  const node = nodeById(run.starMap, nodeId);
  if (!node || !node.available || node.cleared) return false;
  advanceMap(run.starMap, node);
  run.currentNode = node;
  run.selectedUid = null;
  if (node.kind === 'rest') { run.screen = 'rest'; say(run, 'Rest stop: repair the hull or reinforce it.'); return true; }
  if (node.kind === 'shop') { buildShop(run); run.screen = 'shop'; say(run, 'Salvage trader: spend Scrap, then leave.'); return true; }
  setupCombat(run, node.kind);
  return true;
}

function enemyKindsFor(kind, random) {
  if (kind === 'boss') return ['leviathan', 'drone'];
  if (kind === 'elite') return ['warden', 'raider'];
  return sampleDistinct(random, ['drone', 'turret', 'raider'], 2);
}

export function setupCombat(run, kind) {
  run.enemies = enemyKindsFor(kind, run.random).map((k) => createEnemy(k, run.random, kind === 'elite'));
  run.drawPile = shuffleDeck(run.random, run.deck.slice());
  run.discardPile = []; run.exhaustPile = []; run.hand = [];
  run.block = 0; run.lastKind = null; run.weakenTurns = 0;
  run.overcharge = hasRelic(run, 'core') ? 2 : 0;
  run.turn = 1;
  run.maxEnergy = PLAYER.startEnergy + (run.turn === 1 && hasRelic(run, 'coil') ? 1 : 0);
  run.energy = run.maxEnergy;
  drawCards(run, PLAYER.handSize);
  run.screen = 'combat';
  say(run, `Combat: ${run.enemies.map((e) => e.name).join(' + ')}. Their intents are shown above them.`);
}

function dealDamageToEnemy(run, enemy, amount) {
  let rest = amount;
  if (enemy.block > 0) {
    const absorbed = Math.min(enemy.block, rest);
    enemy.block -= absorbed; rest -= absorbed;
  }
  if (rest > 0) {
    enemy.hp -= rest;
    enemy.hitFlash = 1;
    addFloat(run, `-${rest}`, '#ff7a5c');
  }
  if (enemy.hp <= 0 && enemy.alive) {
    enemy.alive = false; enemy.hp = 0; run.kills += 1;
    say(run, `${enemy.name} destroyed.`);
  }
}

function attackDamage(run, card, def) {
  let dmg = def.dmg || 0;
  if (card.upgraded) dmg += 3;
  if (def.scrapDmg) dmg += Math.min(run.scrap, 6);
  if (run.lastKind === 'attack' && card.id === 'lance') dmg += 4;
  if (run.weakenTurns > 0) dmg = Math.max(1, dmg - 2);
  if (run.overcharge > 0) { dmg += run.overcharge; run.comboFlash = `Overcharge +${run.overcharge} spent`; run.overcharge = 0; }
  return dmg;
}

export function playCard(run, uid, targetIndex) {
  if (run.screen !== 'combat') return false;
  const index = run.hand.findIndex((c) => c.uid === uid);
  if (index === -1) return false;
  const card = run.hand[index];
  if (card.cost > run.energy) { say(run, 'Not enough Reactor energy.'); return false; }
  const target = run.enemies[targetIndex] && run.enemies[targetIndex].alive ? run.enemies[targetIndex] : run.enemies.find((e) => e.alive);
  const isCombo = run.lastKind === 'attack' && card.kind === 'attack';
  run.energy -= card.cost;
  run.hand.splice(index, 1);
  const d = cardDefOf(card);
  if (d.dmg) {
    const hits = d.hits || 1;
    for (let h = 0; h < hits; h += 1) {
      if (!target || !target.alive) break;
      dealDamageToEnemy(run, target, attackDamage(run, card, d));
    }
    if (d.heal) { run.hp = Math.min(run.maxHp, run.hp + d.heal); addFloat(run, `+${d.heal} Hull`, '#5ad06e'); }
    if (d.selfDmg) { run.hp -= d.selfDmg; addFloat(run, `-${d.selfDmg} recoil`, '#ff6b6b'); }
  }
  if (d.block) {
    let b = d.block + (card.upgraded ? 3 : 0);
    run.block += b; addFloat(run, `+${b} Shield`, '#6aa8ff');
  }
  if (d.over) { run.overcharge += d.over; addFloat(run, `+${d.over} Overcharge`, '#f2c94c'); }
  if (d.scrap) { run.scrap += d.scrap; addFloat(run, `+${d.scrap} Scrap`, '#f2c94c'); }
  if (d.heal && !d.dmg) { run.hp = Math.min(run.maxHp, run.hp + d.heal); addFloat(run, `+${d.heal} Hull`, '#5ad06e'); }
  if (d.draw) drawCards(run, d.draw);
  if (card.id === 'surge' && isCombo) { run.energy += 1; addFloat(run, 'Combo: +1 Energy', '#4fd8ff'); }
  if (card.id === 'lance' && isCombo) run.comboFlash = 'Scrap Combo! Lance +4';
  run.lastKind = card.kind;
  if (card.id === 'overload') run.exhaustPile.push(card);
  else run.discardPile.push(card);
  run.selectedUid = null;
  if (run.hp <= 0) { run.screen = 'defeat'; say(run, 'Hull breached. The run ends.'); return true; }
  if (run.enemies.every((e) => !e.alive)) { combatWon(run); return true; }
  return true;
}

function cardDefOf(card) { return CARD_DEFS[card.id]; }

export function endTurn(run) {
  if (run.screen !== 'combat') return false;
  // Enemies act on their declared intents.
  for (const enemy of run.enemies) {
    if (!enemy.alive || !enemy.intent) continue;
    const it = enemy.intent;
    if (it.k === 'attack') {
      const dmg = Math.max(0, it.n + enemy.strength - run.block);
      run.block = Math.max(0, run.block - (it.n + enemy.strength));
      if (dmg > 0) { run.hp -= dmg; addFloat(run, `-${dmg} Hull`, '#ff6b6b'); }
      say(run, `${enemy.name} hits for ${dmg}.`);
    } else if (it.k === 'block') { enemy.block += it.n; }
    else if (it.k === 'buff') { enemy.strength += it.n; say(run, `${enemy.name} powers up +${it.n}.`); }
    else if (it.k === 'debuff') { run.weakenTurns = 2; say(run, `${enemy.name} glitches your targeting (-2 damage).`); }
  }
  if (run.hp <= 0) { run.hp = 0; run.screen = 'defeat'; say(run, 'Hull breached. The run ends.'); return true; }
  // New player turn: shield fades, fresh energy, fresh hand, fresh intents.
  run.block = 0;
  run.turn += 1;
  run.maxEnergy = PLAYER.startEnergy;
  run.energy = run.maxEnergy;
  if (run.weakenTurns > 0) run.weakenTurns -= 1;
  run.lastKind = null;
  run.discardPile.push(...run.hand.splice(0));
  for (const enemy of run.enemies) { if (enemy.alive) { enemy.block = 0; rollIntent(enemy, run.random); } }
  drawCards(run, PLAYER.handSize);
  return true;
}

function combatWon(run) {
  const kind = run.currentNode ? run.currentNode.kind : 'combat';
  const gained = run.enemies.reduce((s, e) => s + (e.maxHp >= 40 ? 30 : e.maxHp >= 30 ? 16 : 8), 0) + (hasRelic(run, 'magnet') ? 4 : 0);
  run.scrap += gained;
  run.roomsCleared += 1;
  say(run, `Room cleared. +${gained} Scrap.`);
  if (kind === 'boss') { run.screen = 'victory'; say(run, 'Void Leviathan destroyed. The salvage route is yours.'); return; }
  if (kind === 'elite') {
    const owned = run.relics;
    const pool = Object.keys(RELIC_DEFS).filter((id) => !owned.includes(id));
    if (pool.length > 0) {
      const id = pool[Math.floor(run.random() * pool.length)];
      run.relics.push(id);
      run.relicNotice = `Relic salvaged: ${RELIC_DEFS[id].name} — ${RELIC_DEFS[id].text}`;
      say(run, run.relicNotice);
    }
  }
  run.rewardCards = rollRewardCards(run.random);
  run.screen = 'reward';
}

export function chooseReward(run, cardUid) {
  if (cardUid !== null) {
    const card = run.rewardCards.find((c) => c.uid === cardUid);
    if (card) { run.deck.push(card); say(run, `${card.name} added to the deck (${run.deck.length} cards).`); }
  }
  run.rewardCards = [];
  run.screen = 'map';
}

function buildShop(run) {
  const cards = sampleDistinct(run.random, ['lance', 'burst', 'ablative', 'repair', 'cannon', 'surge', 'overload', 'siphon'], 2).map((id) => ({ kind: 'card', card: makeCard(id), price: 26 }));
  const relicPool = Object.keys(RELIC_DEFS).filter((id) => !run.relics.includes(id));
  const items = cards.slice();
  if (relicPool.length > 0) items.push({ kind: 'relic', relic: relicPool[Math.floor(run.random() * relicPool.length)], price: 45 });
  items.push({ kind: 'remove', price: 30 });
  run.shopItems = items;
}

export function buyShopItem(run, index) {
  const item = run.shopItems[index];
  if (!item || item.sold) return false;
  if (run.scrap < item.price) { say(run, 'Not enough Scrap.'); return false; }
  run.scrap -= item.price; item.sold = true;
  if (item.kind === 'card') { run.deck.push(item.card); say(run, `${item.card.name} bought.`); }
  else if (item.kind === 'relic') { run.relics.push(item.relic); say(run, `${RELIC_DEFS[item.relic].name} installed.`); }
  else if (item.kind === 'remove') {
    const removable = run.deck.filter((c) => c.id === 'strike' || c.id === 'shield');
    if (removable.length > 0) { const victim = removable[0]; run.deck.splice(run.deck.indexOf(victim), 1); say(run, `Jettisoned ${victim.name}.`); }
  }
  return true;
}

export function restChoice(run, choice) {
  if (choice === 'heal') { run.hp = Math.min(run.maxHp, run.hp + 18); say(run, 'Hull patched +18.'); }
  else { run.maxHp += 6; run.hp = Math.min(run.maxHp, run.hp + 6); say(run, 'Hull reinforced: +6 Max Hull.'); }
  run.screen = 'map';
}

export function upgradeRandomCard(run) {
  const target = run.deck[Math.floor(run.random() * run.deck.length)];
  if (target) upgradeCard(target);
  return target;
}

// Greedy autopilot used by the screenshot scenes: play shields when a big hit
// is incoming, charge before attacks, then attacks, then draw/salvage cards.
export function autopilotAct(run) {
  if (run.screen !== 'combat') return false;
  const incoming = run.enemies.filter((e) => e.alive && e.intent && e.intent.k === 'attack')
    .reduce((s, e) => s + e.intent.n + e.strength, 0);
  const hand = run.hand.slice();
  const find = (id) => hand.find((c) => c.id === id && c.cost <= run.energy);
  const play = (card) => {
    const target = run.enemies.findIndex((e) => e.alive);
    return playCard(run, card.uid, target);
  };
  if (incoming > run.block + 4) {
    const shield = find('ablative') || find('shield');
    if (shield) { play(shield); return true; }
  }
  const hasAttack = hand.some((c) => c.kind === 'attack' && c.cost <= run.energy);
  const charge = find('charge');
  if (charge && hasAttack && run.overcharge === 0) { play(charge); return true; }
  const attackOrder = ['lance', 'overload', 'burst', 'cannon', 'siphon', 'strike'];
  for (const id of attackOrder) {
    const card = find(id);
    if (card) { play(card); return true; }
  }
  const support = find('salvage') || find('surge') || find('repair') || find('shield');
  if (support) { play(support); return true; }
  const charge2 = find('charge');
  if (charge2) { play(charge2); return true; }
  return false;
}

export function autopilotTurn(run) {
  let guard = 0;
  while (autopilotAct(run) && guard < 20) { guard += 1; if (run.screen !== 'combat') return; }
  if (run.screen === 'combat') endTurn(run);
}
