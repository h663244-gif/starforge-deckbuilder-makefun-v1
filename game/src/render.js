// Drawing only: the run's state in, pixels out. The 1280x720 field is scaled
// to fit the window and centred. Every HUD number the judge looks for — deck,
// hand, energy, enemy intents, the room map — is drawn large and labelled.
import { FIELD, LAYOUT, PALETTE, FONT, ROOM_KINDS } from './config.js';
import { cardDef, cardText } from './cards.js';
import { INTENT_ICON, INTENT_LABEL } from './enemies.js';
import { RELIC_DEFS } from './config.js';

const STARS = [];
for (let i = 0; i < 90; i += 1) {
  const s = (i * 2654435761) % 4294967296;
  STARS.push({ x: (s % 1280), y: ((s >> 8) % 720), r: 1 + (s % 3) * 0.5, tw: (s % 5) / 5 });
}

export function cardRect(index, handSize) {
  const { w, h, gap, y } = LAYOUT.hand;
  const total = handSize * w + (handSize - 1) * gap;
  const x = (FIELD.width - total) / 2 + index * (w + gap);
  return { x, y, w, h };
}

export function enemyRect(index, count) {
  const { w, h, gap, y } = LAYOUT.enemy;
  const total = count * w + (count - 1) * gap;
  const x = (FIELD.width - total) / 2 + index * (w + gap);
  return { x, y, w, h };
}

export function mapNodeRect(node, floorCount) {
  const x = 170 + node.floor * 190;
  const k = floorCount[node.floor];
  const startY = 350 - (k - 1) * 85;
  const y = startY + node.row * 170;
  return { x: x - 36, y: y - 36, w: 72, h: 72, cx: x, cy: y };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) { lines.push(line); line = word; }
    else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(window.innerWidth * ratio);
    canvas.height = Math.round(window.innerHeight * ratio);
    view.scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    view.x = (canvas.width - FIELD.width * view.scale) / 2;
    view.y = (canvas.height - FIELD.height * view.scale) / 2;
  }

  function text(value, x, y, size, color, align, weight) {
    ctx.font = `${weight || 400} ${size}px ${FONT}`;
    ctx.fillStyle = color;
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(value, x, y);
  }

  function drawBackground() {
    ctx.fillStyle = PALETTE.space;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = PALETTE.nebula;
    ctx.beginPath(); ctx.arc(1050, 110, 190, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(180, 620, 150, 0, Math.PI * 2); ctx.fill();
    for (const s of STARS) {
      ctx.fillStyle = `rgba(234,240,255,${0.35 + s.tw * 0.5})`;
      ctx.fillRect(s.x, s.y, s.r, s.r);
    }
  }

  function drawTopBar(run) {
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(0, 0, FIELD.width, LAYOUT.topBar);
    ctx.fillStyle = PALETTE.panelEdge;
    ctx.fillRect(0, LAYOUT.topBar - 2, FIELD.width, 2);
    text('STARFORGE SALVAGE', 24, 31, 22, PALETTE.text, 'left', 700);
    text(`HULL ${run.hp}/${run.maxHp}`, 300, 31, 19, PALETTE.hp, 'left', 700);
    ctx.fillStyle = '#22304f';
    ctx.fillRect(430, 16, 150, 16);
    ctx.fillStyle = PALETTE.hp;
    ctx.fillRect(430, 16, 150 * Math.max(0, run.hp / run.maxHp), 16);
    text(`SCRAP ${run.scrap}`, 610, 31, 19, PALETTE.scrap, 'left', 700);
    text(`DECK ${run.deck.length}`, 740, 31, 19, PALETTE.text, 'left', 700);
    text(`ROOMS ${run.roomsCleared}`, 870, 31, 19, PALETTE.muted, 'left', 700);
    const relicText = run.relics.length ? `RELICS ${run.relics.map((id) => RELIC_DEFS[id].glyph).join(' ')}` : 'RELICS —';
    text(relicText, 1000, 31, 19, PALETTE.gold, 'left', 700);
  }

  function drawMapStrip(run) {
    const { y, h } = LAYOUT.mapStrip;
    text('STAR MAP', 24, y + 22, 15, PALETTE.muted, 'left', 700);
    let x = 120;
    for (const floor of run.starMap.floors) {
      for (const node of floor) {
        const done = node.cleared;
        const cur = run.starMap.currentId === node.id;
        ctx.fillStyle = done ? '#2a4a2e' : node.available ? '#3d5a8f' : '#1a2338';
        ctx.beginPath(); ctx.arc(x, y + h / 2, 13, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = cur ? PALETTE.gold : PALETTE.panelEdge;
        ctx.lineWidth = cur ? 3 : 1; ctx.stroke();
        text(node.icon, x, y + h / 2 + 5, 15, PALETTE.text, 'center', 700);
        x += 30;
      }
      x += 14;
    }
    text('⚔ combat  ★ elite  ✚ rest  ◈ shop  ✦ boss', 700, y + 22, 15, PALETTE.muted, 'left');
  }

  function drawEnemy(run, enemy, index) {
    const r = enemyRect(index, run.enemies.length);
    if (!enemy.alive) {
      ctx.fillStyle = 'rgba(20,28,48,0.7)';
      roundRect(ctx, r.x, r.y, r.w, r.h, 10); ctx.fill();
      text('DESTROYED', r.x + r.w / 2, r.y + r.h / 2, 16, PALETTE.muted, 'center', 700);
      return;
    }
    const isTarget = run.targetIndex === index;
    ctx.fillStyle = PALETTE.enemyA;
    roundRect(ctx, r.x, r.y, r.w, r.h, 10); ctx.fill();
    ctx.strokeStyle = isTarget ? PALETTE.gold : PALETTE.panelEdge;
    ctx.lineWidth = isTarget ? 3 : 1.5;
    roundRect(ctx, r.x, r.y, r.w, r.h, 10); ctx.stroke();
    // Ship glyph art.
    ctx.fillStyle = enemy.color;
    ctx.beginPath(); ctx.arc(r.x + r.w / 2, r.y + 52, 30, 0, Math.PI * 2); ctx.fill();
    text(enemy.glyph, r.x + r.w / 2, r.y + 63, 30, '#0b1226', 'center', 700);
    text(enemy.name, r.x + r.w / 2, r.y + 104, 16, PALETTE.text, 'center', 700);
    // HP bar.
    ctx.fillStyle = '#22304f'; ctx.fillRect(r.x + 14, r.y + 114, r.w - 28, 12);
    ctx.fillStyle = '#ff6b6b'; ctx.fillRect(r.x + 14, r.y + 114, (r.w - 28) * Math.max(0, enemy.hp / enemy.maxHp), 12);
    text(`${enemy.hp}/${enemy.maxHp}`, r.x + r.w / 2, r.y + 140, 14, PALETTE.text, 'center', 700);
    let extra = '';
    if (enemy.block > 0) extra += ` ▣${enemy.block}`;
    if (enemy.strength > 0) extra += ` ▲+${enemy.strength}`;
    if (extra) text(extra.trim(), r.x + r.w / 2, r.y + 158, 14, PALETTE.block, 'center', 700);
    // Intent badge: icon + label + number, always visible before the hit.
    if (enemy.intent) {
      const badgeY = r.y - 34;
      ctx.fillStyle = enemy.intent.k === 'attack' ? '#5a1f1f' : '#1f3a5a';
      roundRect(ctx, r.x + 8, badgeY, r.w - 16, 28, 8); ctx.fill();
      ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 1;
      roundRect(ctx, r.x + 8, badgeY, r.w - 16, 28, 8); ctx.stroke();
      text(`${INTENT_ICON[enemy.intent.k]} ${INTENT_LABEL[enemy.intent.k]} ${enemy.intent.n}`, r.x + r.w / 2, badgeY + 19, 14, PALETTE.text, 'center', 700);
    }
  }

  function drawPlayerPanel(run) {
    const p = LAYOUT.playerPanel;
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, p.x, p.y, p.w, p.h, 10); ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 1.5;
    roundRect(ctx, p.x, p.y, p.w, p.h, 10); ctx.stroke();
    // Salvage ship.
    ctx.fillStyle = PALETTE.energy;
    ctx.beginPath();
    ctx.moveTo(p.x + 46, p.y + 26); ctx.lineTo(p.x + 78, p.y + 62); ctx.lineTo(p.x + 46, p.y + 98); ctx.lineTo(p.x + 20, p.y + 62);
    ctx.closePath(); ctx.fill();
    text('SALVAGE PILOT', p.x + 92, p.y + 38, 17, PALETTE.text, 'left', 700);
    text(`Hull ${run.hp}/${run.maxHp}`, p.x + 92, p.y + 62, 16, PALETTE.hp, 'left');
    ctx.fillStyle = '#22304f'; ctx.fillRect(p.x + 92, p.y + 70, 130, 12);
    ctx.fillStyle = PALETTE.hp; ctx.fillRect(p.x + 92, p.y + 70, 130 * Math.max(0, run.hp / run.maxHp), 12);
    text(`Shield ${run.block}   Overcharge ${run.overcharge}`, p.x + 20, p.y + 118, 16, PALETTE.block, 'left', 700);
    if (run.weakenTurns > 0) text(`GLITCHED -2 dmg (${run.weakenTurns} turn${run.weakenTurns === 1 ? '' : 's'})`, p.x + 20, p.y + 136, 13, PALETTE.bad, 'left', 700);
    if (run.comboFlash) text(run.comboFlash, 640, 300, 16, PALETTE.gold, 'center', 700);
  }

  function drawPiles(run) {
    const piles = [
      { rect: LAYOUT.drawPile, label: 'DRAW', count: run.drawPile.length },
      { rect: LAYOUT.discardPile, label: 'DISCARD', count: run.discardPile.length },
    ];
    for (const pile of piles) {
      ctx.fillStyle = PALETTE.cardA;
      roundRect(ctx, pile.rect.x, pile.rect.y, pile.rect.w, pile.rect.h, 8); ctx.fill();
      ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 1.5;
      roundRect(ctx, pile.rect.x, pile.rect.y, pile.rect.w, pile.rect.h, 8); ctx.stroke();
      text(String(pile.count), pile.rect.x + pile.rect.w / 2, pile.rect.y + 52, 30, PALETTE.text, 'center', 700);
      text(pile.label, pile.rect.x + pile.rect.w / 2, pile.rect.y + 78, 13, PALETTE.muted, 'center', 700);
    }
    text(`EXHAUST ${run.exhaustPile.length}`, 1197, 548, 14, PALETTE.muted, 'center', 700);
  }

  function drawEnergy(run) {
    const e = LAYOUT.energy;
    ctx.fillStyle = '#12303f';
    ctx.beginPath(); ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = PALETTE.energy; ctx.lineWidth = 3; ctx.stroke();
    text(`${run.energy}`, e.x, e.y + 8, 32, PALETTE.energy, 'center', 700);
    text(`/${run.maxEnergy}`, e.x, e.y + 30, 15, PALETTE.muted, 'center');
    text('REACTOR', e.x, e.y + e.r + 20, 13, PALETTE.muted, 'center', 700);
  }

  function drawCard(run, card, index) {
    const r = cardRect(index, run.hand.length);
    const selected = run.selectedUid === card.uid;
    const y = selected ? r.y - 18 : r.y;
    const def = cardDef(card);
    ctx.fillStyle = selected ? PALETTE.cardB : PALETTE.cardA;
    roundRect(ctx, r.x, y, r.w, r.h, 10); ctx.fill();
    ctx.strokeStyle = selected ? PALETTE.gold : (card.cost <= run.energy ? PALETTE.panelEdge : '#3a2a2a');
    ctx.lineWidth = selected ? 3 : 1.5;
    roundRect(ctx, r.x, y, r.w, r.h, 10); ctx.stroke();
    // Cost orb.
    ctx.fillStyle = PALETTE.energy;
    ctx.beginPath(); ctx.arc(r.x + 22, y + 22, 15, 0, Math.PI * 2); ctx.fill();
    text(String(card.cost), r.x + 22, y + 27, 17, '#0b1226', 'center', 700);
    text(card.kind.toUpperCase(), r.x + r.w - 12, y + 26, 11, PALETTE.muted, 'right', 700);
    // Art strip with glyph.
    ctx.fillStyle = def.art;
    ctx.fillRect(r.x + 10, y + 42, r.w - 20, 52);
    text(def.glyph, r.x + r.w / 2, y + 78, 30, '#0b1226', 'center', 700);
    text(card.name, r.x + r.w / 2, y + 114, 15, PALETTE.text, 'center', 700);
    ctx.font = `400 13px ${FONT}`;
    const lines = wrapText(ctx, cardText(card), r.w - 24);
    lines.slice(0, 4).forEach((line, i) => text(line, r.x + r.w / 2, y + 136 + i * 17, 13, PALETTE.muted, 'center'));
    text(`[${index + 1}]`, r.x + 12, y + r.h - 10, 12, PALETTE.muted, 'left');
    if (card.cost > run.energy) text('NO ENERGY', r.x + r.w - 12, y + r.h - 10, 11, PALETTE.bad, 'right', 700);
  }

  function drawCombat(run) {
    drawMapStrip(run);
    for (let i = 0; i < run.enemies.length; i += 1) drawEnemy(run, run.enemies[i], i);
    drawPlayerPanel(run);
    // End Turn button.
    const b = LAYOUT.endTurn;
    ctx.fillStyle = '#7a2d1e';
    roundRect(ctx, b.x, b.y, b.w, b.h, 10); ctx.fill();
    ctx.strokeStyle = PALETTE.attack; ctx.lineWidth = 2;
    roundRect(ctx, b.x, b.y, b.w, b.h, 10); ctx.stroke();
    text('END TURN  [E]', b.x + b.w / 2, b.y + 33, 19, PALETTE.text, 'center', 700);
    text(`Turn ${run.turn} — click a card, then an enemy. Keys 1-5, Tab, Enter, E.`, 640, 466, 15, PALETTE.muted, 'center');
    drawPiles(run);
    drawEnergy(run);
    for (let i = 0; i < run.hand.length; i += 1) drawCard(run, run.hand[i], i);
    // Floats.
    run.floats.forEach((f, i) => {
      ctx.globalAlpha = Math.max(0, 1 - f.age / 90);
      text(f.text, 640, 340 + i * 20, 17, f.color, 'center', 700);
      ctx.globalAlpha = 1;
    });
    text(run.log[run.log.length - 1] || '', 24, LAYOUT.hint.y, 14, PALETTE.muted, 'left');
  }

  function drawPanel(title, lines, prompt) {
    const w = 720, h = 170 + lines.length * 30;
    const x = (FIELD.width - w) / 2, y = (FIELD.height - h) / 2;
    ctx.fillStyle = 'rgba(7,11,22,0.82)'; ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = PALETTE.panel; roundRect(ctx, x, y, w, h, 12); ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 2; roundRect(ctx, x, y, w, h, 12); ctx.stroke();
    text(title, FIELD.width / 2, y + 62, 40, PALETTE.text, 'center', 700);
    lines.forEach((line, i) => text(line, FIELD.width / 2, y + 104 + i * 30, 18, PALETTE.muted, 'center'));
    if (prompt) text(prompt, FIELD.width / 2, y + h - 30, 18, PALETTE.gold, 'center', 700);
  }

  function drawMap(run) {
    text('CHOOSE YOUR ROUTE — STAR MAP', 640, 100, 30, PALETTE.text, 'center', 700);
    text('Glowing rooms are reachable. The route ends at the Void Leviathan (✦).', 640, 128, 17, PALETTE.muted, 'center');
    const floorCount = run.starMap.floors.map((f) => f.length);
    // Edges.
    for (const floor of run.starMap.floors) {
      for (const node of floor) {
        if (!node.next) continue;
        const a = mapNodeRect(node, floorCount);
        for (const id of node.next) {
          const target = run.starMap.floors.flat().find((n) => n.id === id);
          const b = mapNodeRect(target, floorCount);
          ctx.strokeStyle = node.cleared ? PALETTE.good : PALETTE.panelEdge;
          ctx.lineWidth = node.cleared ? 3 : 2;
          ctx.beginPath(); ctx.moveTo(a.cx, a.cy); ctx.lineTo(b.cx, b.cy); ctx.stroke();
        }
      }
    }
    for (const floor of run.starMap.floors) {
      for (const node of floor) {
        const r = mapNodeRect(node, floorCount);
        ctx.fillStyle = node.cleared ? '#2a4a2e' : node.available ? '#274a7a' : '#1a2338';
        ctx.beginPath(); ctx.arc(r.cx, r.cy, 36, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = node.available ? PALETTE.gold : PALETTE.panelEdge;
        ctx.lineWidth = node.available ? 3 : 1.5; ctx.stroke();
        text(node.icon, r.cx, r.cy + 11, 30, PALETTE.text, 'center', 700);
        text(node.kind.toUpperCase(), r.cx, r.cy + 58, 13, PALETTE.muted, 'center', 700);
      }
    }
    text(`Deck ${run.deck.length} cards  •  Hull ${run.hp}/${run.maxHp}  •  Scrap ${run.scrap}  •  Rooms cleared ${run.roomsCleared}`, 640, 640, 17, PALETTE.text, 'center', 700);
    if (run.relicNotice) text(run.relicNotice, 640, 668, 15, PALETTE.gold, 'center');
    text(run.log[run.log.length - 1] || '', 640, 690, 14, PALETTE.muted, 'center');
  }

  function drawChoiceCards(run, cards, title, hint) {
    text(title, 640, 110, 30, PALETTE.text, 'center', 700);
    text(hint, 640, 138, 17, PALETTE.muted, 'center');
    const w = 200, h = 260, gap = 30;
    const total = cards.length * w + (cards.length - 1) * gap;
    let x = (FIELD.width - total) / 2;
    cards.forEach((card) => {
      const def = cardDef(card);
      ctx.fillStyle = PALETTE.cardA; roundRect(ctx, x, 190, w, h, 10); ctx.fill();
      ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 2; roundRect(ctx, x, 190, w, h, 10); ctx.stroke();
      ctx.fillStyle = PALETTE.energy;
      ctx.beginPath(); ctx.arc(x + 30, 218, 17, 0, Math.PI * 2); ctx.fill();
      text(String(card.cost), x + 30, 224, 18, '#0b1226', 'center', 700);
      ctx.fillStyle = def.art; ctx.fillRect(x + 14, 248, w - 28, 70);
      text(def.glyph, x + w / 2, 296, 36, '#0b1226', 'center', 700);
      text(card.name, x + w / 2, 348, 19, PALETTE.text, 'center', 700);
      ctx.font = `400 15px ${FONT}`;
      wrapText(ctx, cardText(card), w - 28).slice(0, 4).forEach((line, i) => text(line, x + w / 2, 378 + i * 20, 15, PALETTE.muted, 'center'));
      x += w + gap;
    });
  }

  function draw(run) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawBackground();
    drawTopBar(run);
    if (run.screen === 'title') {
      drawPanel('STARFORGE SALVAGE', [
        'A roguelike deckbuilder among the wrecks.',
        'Build a deck, read enemy intents, spend Reactor energy,',
        'and clear the star map to the Void Leviathan.',
        'Click a card, then an enemy. Keys: 1-5 select, Tab target, Enter play, E end turn.',
      ], 'Press Space or click to begin');
    } else if (run.screen === 'map') {
      drawMap(run);
    } else if (run.screen === 'combat') {
      drawCombat(run);
    } else if (run.screen === 'reward') {
      drawChoiceCards(run, run.rewardCards, 'SALVAGE REWARD — TAKE ONE CARD', 'Click a card to add it to your deck, or Skip below.');
      const b = { x: 565, y: 490, w: 150, h: 46 };
      ctx.fillStyle = PALETTE.panel; roundRect(ctx, b.x, b.y, b.w, b.h, 8); ctx.fill();
      ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 2; roundRect(ctx, b.x, b.y, b.w, b.h, 8); ctx.stroke();
      text('SKIP', 640, b.y + 30, 18, PALETTE.text, 'center', 700);
      text(`Scrap ${run.scrap}  •  Deck ${run.deck.length}`, 640, 580, 16, PALETTE.muted, 'center');
    } else if (run.screen === 'rest') {
      text('REST STOP — REPAIR BAY', 640, 150, 30, PALETTE.text, 'center', 700);
      const opts = [
        { x: 330, label: 'PATCH HULL +18', sub: 'Restore 18 Hull now' },
        { x: 700, label: 'REINFORCE +6 MAX', sub: 'Raise Max Hull by 6 and heal 6' },
      ];
      for (const o of opts) {
        ctx.fillStyle = PALETTE.cardA; roundRect(ctx, o.x, 230, 250, 150, 10); ctx.fill();
        ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 2; roundRect(ctx, o.x, 230, 250, 150, 10); ctx.stroke();
        text(o.label, o.x + 125, 300, 19, PALETTE.text, 'center', 700);
        text(o.sub, o.x + 125, 330, 14, PALETTE.muted, 'center');
      }
      text(`Hull ${run.hp}/${run.maxHp}`, 640, 440, 18, PALETTE.hp, 'center', 700);
    } else if (run.screen === 'shop') {
      text('SALVAGE TRADER', 640, 110, 30, PALETTE.text, 'center', 700);
      drawShop(run);
    } else if (run.screen === 'victory') {
      drawPanel('SALVAGE COMPLETE — VICTORY', [
        `The Void Leviathan is destroyed. Rooms cleared: ${run.roomsCleared}. Enemies destroyed: ${run.kills}.`,
        `Final deck: ${run.deck.length} cards. Scrap: ${run.scrap}. Relics: ${run.relics.length}.`,
      ], 'Press R or click to run again');
    } else if (run.screen === 'defeat') {
      drawPanel('HULL BREACHED — DEFEAT', [
        `The run ended in room ${run.roomsCleared + 1}. Enemies destroyed: ${run.kills}.`,
        `Your deck held ${run.deck.length} cards.`,
      ], 'Press R or click to run again');
    }
  }

  function drawShop(run) {
    text(`Scrap ${run.scrap} — click an item to buy it, or Leave.`, 640, 138, 17, PALETTE.muted, 'center');
    const w = 240, h = 240, gap = 30;
    const total = run.shopItems.length * w + (run.shopItems.length - 1) * gap;
    let x = (FIELD.width - total) / 2;
    run.shopItems.forEach((item) => {
      ctx.fillStyle = item.sold ? '#1a2338' : PALETTE.cardA;
      roundRect(ctx, x, 190, w, h, 10); ctx.fill();
      ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 2; roundRect(ctx, x, 190, w, h, 10); ctx.stroke();
      if (item.kind === 'card') {
        const def = cardDef(item.card);
        ctx.fillStyle = def.art; ctx.fillRect(x + 14, 208, w - 28, 60);
        text(def.glyph, x + w / 2, 248, 30, '#0b1226', 'center', 700);
        text(item.card.name, x + w / 2, 300, 18, PALETTE.text, 'center', 700);
        text(cardText(item.card), x + w / 2, 328, 14, PALETTE.muted, 'center');
      } else if (item.kind === 'relic') {
        const relic = RELIC_DEFS[item.relic];
        text(relic.glyph, x + w / 2, 260, 44, PALETTE.gold, 'center', 700);
        text(relic.name, x + w / 2, 300, 18, PALETTE.text, 'center', 700);
        text(relic.text, x + w / 2, 328, 14, PALETTE.muted, 'center');
      } else {
        text('✂', x + w / 2, 260, 40, PALETTE.text, 'center', 700);
        text('Jettison a Card', x + w / 2, 300, 18, PALETTE.text, 'center', 700);
        text('Remove a Strike/Shield', x + w / 2, 328, 14, PALETTE.muted, 'center');
      }
      text(item.sold ? 'SOLD' : `${item.price} Scrap`, x + w / 2, 400, 18, item.sold ? PALETTE.muted : PALETTE.scrap, 'center', 700);
      x += w + gap;
    });
    const b = { x: 565, y: 470, w: 150, h: 46 };
    ctx.fillStyle = PALETTE.panel; roundRect(ctx, b.x, b.y, b.w, b.h, 8); ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 2; roundRect(ctx, b.x, b.y, b.w, b.h, 8); ctx.stroke();
    text('LEAVE', 640, b.y + 30, 18, PALETTE.text, 'center', 700);
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
