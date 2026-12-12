// Boot and the one loop: input is read every frame and the renderer paints the
// run's state. The game moves between title, map, combat, reward, rest, shop,
// victory and defeat screens. ?seed=N fixes the run's seed.
// ?shot=start|play|boss|end (with &seed=N) stages that scene instead of
// running the loop, paints it twice and sets window.__shotReady.
import { FIELD } from './config.js';
import { createRandom } from './random.js';
import { createRun, startRun, enterNode, playCard, endTurn, chooseReward, restChoice, buyShopItem } from './run.js';
import { createRenderer, cardRect, enemyRect, mapNodeRect } from './render.js';
import { createInput, ACTION_CONFIRM, ACTION_END_TURN, ACTION_CYCLE } from './input.js';
import { availableNodes } from './mapgen.js';
import { stageShot } from './shots.js';
import { bleep } from './audio.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const renderer = createRenderer(canvas);

function announce(message) { status.textContent = message; }

function inRect(x, y, r) { return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h; }

function choiceRect(index, count, w, h, y) {
  const gap = 30;
  const total = count * w + (count - 1) * gap;
  const x = (FIELD.width - total) / 2 + index * (w + gap);
  return { x, y, w, h };
}

if (shot) {
  const run = stageShot(shot, seed);
  let painted = 0;
  window.__shotState = {
    screen: run.screen, hp: run.hp, maxHp: run.maxHp, scrap: run.scrap,
    deck: run.deck.length, hand: run.hand.length, energy: run.energy,
    drawPile: run.drawPile.length, discardPile: run.discardPile.length,
    exhaustPile: run.exhaustPile.length, roomsCleared: run.roomsCleared,
    kills: run.kills, enemies: run.enemies.map((e) => ({ name: e.name, hp: e.hp, intent: e.intent })),
    currentNode: run.currentNode ? run.currentNode.kind : null,
  };
  (function paint() {
    renderer.draw(run);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  })();
} else {
  runGame();
}

function runGame() {
  const input = createInput(canvas);
  let run = createRun(seed);
  void createRandom;

  function restart() {
    run = createRun(Math.floor(Math.random() * 4294967296));
    announce('Starforge Salvage. Press Space or click to begin.');
  }

  function cycleTarget() {
    const alive = run.enemies.map((e, i) => (e.alive ? i : -1)).filter((i) => i >= 0);
    if (alive.length === 0) return;
    const pos = alive.indexOf(run.targetIndex);
    run.targetIndex = alive[(pos + 1) % alive.length];
  }

  function playSelected() {
    if (run.selectedUid === null) return;
    const before = run.enemies.filter((e) => e.alive).length;
    if (playCard(run, run.selectedUid, run.targetIndex)) {
      bleep(run.enemies.filter((e) => e.alive).length < before ? 'hit' : 'play');
      if (run.screen === 'victory') { bleep('win'); announce('Victory. The salvage route is yours.'); }
      else if (run.screen === 'defeat') announce('Defeat. Hull breached.');
    }
  }

  function handleClick(x, y) {
    if (run.screen === 'title') { startRun(run); bleep('play'); announce('Choose a room on the star map.'); return; }
    if (run.screen === 'victory' || run.screen === 'defeat') { restart(); return; }
    if (run.screen === 'map') {
      const floorCount = run.starMap.floors.map((f) => f.length);
      for (const node of availableNodes(run.starMap)) {
        if (inRect(x, y, mapNodeRect(node, floorCount))) {
          if (enterNode(run, node.id)) { bleep('play'); announce(`${node.kind} room.`); }
          return;
        }
      }
      return;
    }
    if (run.screen === 'combat') {
      const endBtn = { x: 1064, y: 316, w: 192, h: 52 };
      if (inRect(x, y, endBtn)) { if (endTurn(run)) bleep('play'); return; }
      for (let i = 0; i < run.enemies.length; i += 1) {
        if (inRect(x, y, enemyRect(i, run.enemies.length))) {
          run.targetIndex = i;
          if (run.selectedUid !== null) playSelected();
          return;
        }
      }
      for (let i = 0; i < run.hand.length; i += 1) {
        const r = cardRect(i, run.hand.length);
        if (inRect(x, y, { x: r.x, y: r.y - 18, w: r.w, h: r.h + 18 })) {
          const card = run.hand[i];
          run.selectedUid = run.selectedUid === card.uid ? null : card.uid;
          bleep('play');
          return;
        }
      }
      return;
    }
    if (run.screen === 'reward') {
      for (let i = 0; i < run.rewardCards.length; i += 1) {
        if (inRect(x, y, choiceRect(i, run.rewardCards.length, 200, 260, 190))) {
          chooseReward(run, run.rewardCards[i].uid); bleep('play'); return;
        }
      }
      if (inRect(x, y, { x: 565, y: 490, w: 150, h: 46 })) { chooseReward(run, null); return; }
      return;
    }
    if (run.screen === 'rest') {
      if (inRect(x, y, { x: 330, y: 230, w: 250, h: 150 })) { restChoice(run, 'heal'); return; }
      if (inRect(x, y, { x: 700, y: 230, w: 250, h: 150 })) { restChoice(run, 'max'); return; }
      return;
    }
    if (run.screen === 'shop') {
      for (let i = 0; i < run.shopItems.length; i += 1) {
        if (inRect(x, y, choiceRect(i, run.shopItems.length, 240, 240, 190))) { buyShopItem(run, i); return; }
      }
      if (inRect(x, y, { x: 565, y: 470, w: 150, h: 46 })) { run.screen = 'map'; return; }
    }
  }

  function frame() {
    requestAnimationFrame(frame);
    const actions = input.takeActions();
    const digit = input.digitPressed();
    if (input.keys.has('KeyR') && (run.screen === 'victory' || run.screen === 'defeat')) {
      input.keys.delete('KeyR');
      restart();
    }
    if (digit >= 1 && digit <= run.hand.length && run.screen === 'combat') {
      const card = run.hand[digit - 1];
      run.selectedUid = run.selectedUid === card.uid ? null : card.uid;
    }
    if (actions & ACTION_CYCLE) cycleTarget();
    if (actions & ACTION_END_TURN && run.screen === 'combat') { endTurn(run); bleep('play'); }
    if (actions & ACTION_CONFIRM) {
      if (run.screen === 'title') { startRun(run); }
      else if (run.screen === 'victory' || run.screen === 'defeat') { restart(); }
      else if (run.screen === 'combat' && run.selectedUid !== null) playSelected();
    }
    for (const click of input.takeClicks()) handleClick(click.x, click.y);
    for (const f of run.floats) f.age += 1;
    run.floats = run.floats.filter((f) => f.age < 90);
    for (const e of run.enemies) if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - 0.05);
    renderer.draw(run);
  }

  announce('Starforge Salvage. Press Space or click to begin.');
  requestAnimationFrame(frame);
}
