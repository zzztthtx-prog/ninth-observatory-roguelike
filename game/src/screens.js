// Screen rendering: title, the star-chart map, rewards, shop, rest,
// events, the deck overlay and the end of the run. Drawing registers
// click regions into game.buttons; main.js owns what a click means.

import {
  PALETTE, rr, glow, starfield, drawChartBackdrop, drawObservatory,
  drawPlayer, drawEnemy, drawCard, drawIcon, fitText, wrapText, star4,
} from './art.js';
import { NODE_KINDS, FLOORS, reachableNodes } from './state.js';
import { RELICS } from './relics.js';
import { cardDef } from './cards.js';

export const W = 1280;
export const H = 800;

export function addButton(game, x, y, w, h, action, data) {
  game.buttons.push({ x, y, w, h, action, data });
}

export function isHover(game, x, y, w, h) {
  const m = game.mouse;
  return m.x >= x && m.x <= x + w && m.y >= y && m.y <= y + h;
}

export function panel(ctx, x, y, w, h, opts = {}) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.55)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 8;
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, 'rgba(35,42,77,.96)');
  g.addColorStop(1, 'rgba(20,24,54,.96)');
  ctx.fillStyle = g;
  rr(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = opts.border || 'rgba(212,175,105,.65)';
  ctx.lineWidth = 1.8;
  rr(ctx, x, y, w, h, 16);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(212,175,105,.22)';
  ctx.lineWidth = 1;
  rr(ctx, x + 6, y + 6, w - 12, h - 12, 12);
  ctx.stroke();
}

export function drawButton(ctx, game, x, y, w, h, label, action, data, opts = {}) {
  const hover = isHover(game, x, y, w, h) && !opts.disabled;
  ctx.save();
  if (hover) glow(ctx, x + w / 2, y + h / 2, w * 0.62, 'rgba(79,216,196,.5)', 0.4);
  const g = ctx.createLinearGradient(x, y, x, y + h);
  if (opts.primary) {
    g.addColorStop(0, hover ? '#f2d492' : '#d4af69');
    g.addColorStop(1, hover ? '#d4af69' : '#a37f3e');
  } else {
    g.addColorStop(0, hover ? '#39426e' : '#2a3157');
    g.addColorStop(1, hover ? '#2a3157' : '#1d2347');
  }
  ctx.fillStyle = g;
  rr(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = opts.primary ? '#f7e3ae' : 'rgba(212,175,105,.7)';
  ctx.lineWidth = hover ? 2.4 : 1.6;
  rr(ctx, x, y, w, h, 12);
  ctx.stroke();
  ctx.fillStyle = opts.disabled ? '#7d84ab'
    : opts.primary ? '#2c2110' : PALETTE.text;
  ctx.font = `700 ${opts.fontSize || 19}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  fitText(ctx, label, w - 26);
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
  ctx.restore();
  if (!opts.disabled) addButton(game, x, y, w, h, action, data);
  return hover;
}

export function heading(ctx, text, x, y, size = 40, color = PALETTE.brassBright) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 ${size}px Georgia, 'Times New Roman', serif`;
  ctx.shadowColor = 'rgba(0,0,0,.6)';
  ctx.shadowBlur = 10;
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.restore();
}

export function bodyText(ctx, text, x, y, size = 18, color = PALETTE.dim, align = 'center') {
  ctx.save();
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.font = `${size}px Georgia, serif`;
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.restore();
}

// The run's vital signs, always along the top: health, gold, floor,
// relics, deck and sound. Clicking the deck opens the deck overlay.
export function drawHud(ctx, game, t) {
  const run = game.run;
  ctx.save();
  const bar = ctx.createLinearGradient(0, 0, 0, 58);
  bar.addColorStop(0, 'rgba(13,16,38,.94)');
  bar.addColorStop(1, 'rgba(13,16,38,.82)');
  ctx.fillStyle = bar;
  ctx.fillRect(0, 0, W, 58);
  ctx.strokeStyle = 'rgba(212,175,105,.5)';
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(0, 58); ctx.lineTo(W, 58); ctx.stroke();

  // Health.
  drawIcon(ctx, 'heart', 36, 29, 26, PALETTE.rose);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '700 21px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${run.hp} / ${run.maxHp}`, 56, 30);
  const hpFrac = Math.max(0, run.hp / run.maxHp);
  ctx.fillStyle = 'rgba(255,107,129,.22)';
  rr(ctx, 56, 44, 128, 6, 3); ctx.fill();
  ctx.fillStyle = hpFrac > 0.3 ? PALETTE.rose : '#ff4757';
  if (hpFrac > 0) { rr(ctx, 56, 44, 128 * hpFrac, 6, 3); ctx.fill(); }

  // Gold.
  drawIcon(ctx, 'coin', 232, 29, 26, PALETTE.brassBright);
  ctx.fillStyle = PALETTE.brassBright;
  ctx.fillText(String(run.gold), 252, 30);

  // Floor.
  bodyText(ctx, run.at === 'boss' ? 'The Dome' : `Floor ${Math.min(run.floor + 1, FLOORS)} of ${FLOORS}`,
    420, 30, 18, PALETTE.dim);

  // Relics with hover names.
  let rx = 540;
  for (const id of run.relics) {
    const relic = RELICS[id];
    const hover = isHover(game, rx - 17, 12, 34, 34);
    ctx.fillStyle = hover ? 'rgba(79,216,196,.22)' : 'rgba(35,42,77,.9)';
    ctx.beginPath(); ctx.arc(rx, 29, 17, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(212,175,105,.75)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    drawIcon(ctx, relic.icon, rx, 29, 21, PALETTE.brassBright);
    if (hover) game.tooltip = { title: relic.name, body: relic.text, x: rx, y: 66 };
    rx += 42;
  }

  // Deck, map and sound buttons on the right.
  const deckLabel = `Deck ${run.deck.length}`;
  drawButton(ctx, game, W - 330, 10, 118, 38, deckLabel, 'openDeck', null, { fontSize: 16 });
  drawButton(ctx, game, W - 198, 10, 96, 38, 'Chart', 'openMap', null, { fontSize: 16 });
  drawButton(ctx, game, W - 88, 10, 64, 38, game.muted ? 'Muted' : 'Sound', 'toggleMute', null, { fontSize: 14 });
  ctx.restore();
}

export function drawTooltip(ctx, game) {
  const tip = game.tooltip;
  if (!tip) return;
  ctx.save();
  ctx.font = '700 16px Georgia, serif';
  const titleW = ctx.measureText(tip.title).width;
  ctx.font = '15px Georgia, serif';
  const w = Math.min(330, Math.max(titleW, 190) + 30);
  const x = Math.max(12, Math.min(W - w - 12, tip.x - w / 2));
  const y = tip.y;
  panel(ctx, x, y, w, 86);
  ctx.fillStyle = PALETTE.brassBright;
  ctx.font = '700 16px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(tip.title, x + 16, y + 22);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '15px Georgia, serif';
  ctx.textAlign = 'left';
  wrapText(ctx, tip.body, x + 16, y + 46, w - 32, 19, 2);
  // wrapText centres; redraw left-aligned lines instead.
  ctx.restore();
}

export function drawTitle(ctx, game, t) {
  drawObservatory(ctx, W, H, t, 7);
  // The cartographer and a keeper face off beneath the moon.
  drawPlayer(ctx, 300, 618, 1.18, t);
  drawEnemy(ctx, 'astronomer', 972, 622, 0.92, t, 0, 1.4);
  drawEnemy(ctx, 'moth', 752, 468, 0.55, t, 0, 0.6);

  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = '600 19px Georgia, serif';
  ctx.fillStyle = PALETTE.teal;
  ctx.fillText('A  R O G U E L I K E   D E C K B U I L D E R', W / 2, 118);
  ctx.font = '700 84px Georgia, serif';
  ctx.shadowColor = 'rgba(0,0,0,.75)';
  ctx.shadowBlur = 22;
  const titleGrad = ctx.createLinearGradient(0, 140, 0, 230);
  titleGrad.addColorStop(0, '#fdf3d0');
  titleGrad.addColorStop(0.6, '#f2d492');
  titleGrad.addColorStop(1, '#c79b4e');
  ctx.fillStyle = titleGrad;
  ctx.fillText('The Ninth Observatory', W / 2, 196);
  ctx.shadowBlur = 0;
  // Ornamental rule with a star.
  ctx.strokeStyle = 'rgba(212,175,105,.8)';
  ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.moveTo(W / 2 - 300, 238); ctx.lineTo(W / 2 - 26, 238); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(W / 2 + 26, 238); ctx.lineTo(W / 2 + 300, 238); ctx.stroke();
  ctx.fillStyle = PALETTE.brassBright;
  star4(ctx, W / 2, 238, 11);
  ctx.font = 'italic 21px Georgia, serif';
  ctx.fillStyle = '#cfd4f5';
  ctx.fillText('Eight stars have gone out. Climb the chart, build your deck,', W / 2, 278);
  ctx.fillText('and relight the ninth — or join the keepers who guard it.', W / 2, 306);
  ctx.restore();

  drawButton(ctx, game, W / 2 - 170, 356, 340, 62, 'Begin the Climb', 'startRun', null,
    { primary: true, fontSize: 24 });
  drawButton(ctx, game, W / 2 - 170, 434, 340, 50, 'How to Play', 'howTo', null, { fontSize: 19 });
  bodyText(ctx, `Seed ${game.seed} · Mouse or keys 1–9 to play cards · E ends turn · D views deck`,
    W / 2, 752, 16, 'rgba(167,173,214,.85)');

  if (game.showHelp) drawHelp(ctx, game);
}

function drawHelp(ctx, game) {
  ctx.fillStyle = 'rgba(5,6,16,.72)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2 - 400, 130, 800, 540);
  heading(ctx, 'How to Play', W / 2, 182, 36);
  const lines = [
    ['The climb', 'Choose a road up the star chart. Battles, elites, shops,'],
    ['', 'rest sites and strange events all lead to the dome.'],
    ['Combat', 'Each turn you draw 5 cards and gain 3 Energy. Click a card'],
    ['', 'to play it; attacks then ask you to click their target.'],
    ['Intents', 'The badge above each keeper shows what it will do next —'],
    ['', 'a sword is damage, a shield is Block, chevrons are buffs.'],
    ['Statuses', 'Vulnerable takes +50% damage. Weak deals −25%.'],
    ['', 'Star-rot poisons at the start of the victim\'s turn.'],
    ['Build', 'Win cards after fights, buy and remove them in shops,'],
    ['', 'upgrade at rest sites, and collect brass relics from elites.'],
    ['Keys', '1–9 select a card · E or Space ends turn · D deck · Esc cancels'],
  ];
  ctx.save();
  ctx.textBaseline = 'middle';
  lines.forEach(([label, text], i) => {
    const y = 238 + i * 33;
    ctx.textAlign = 'right';
    ctx.font = '700 18px Georgia, serif';
    ctx.fillStyle = PALETTE.brassBright;
    ctx.fillText(label, W / 2 - 196, y);
    ctx.textAlign = 'left';
    ctx.font = '18px Georgia, serif';
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(text, W / 2 - 172, y);
  });
  ctx.restore();
  drawButton(ctx, game, W / 2 - 110, 592, 220, 50, 'Close', 'closeHelp', null, { primary: true });
}

// ---- the star chart -------------------------------------------------------

export function layoutMap(run) {
  const top = 178, bottom = 716;
  for (const row of run.map.rows) {
    for (const node of row) {
      const frac = row.length === 1 ? 0.5 : node.col / (row.length - 1);
      node.x = 300 + frac * (W - 600) + ((node.floor * 37 + node.col * 53) % 41) - 20;
      node.y = bottom - (node.floor / (FLOORS - 1)) * (bottom - top);
    }
  }
}

export function drawMap(ctx, game, t) {
  const run = game.run;
  drawChartBackdrop(ctx, W, H, t);
  layoutMap(run);
  const reachable = game.peekMap ? new Set()
    : new Set(reachableNodes(run).map((n) => n.id));

  heading(ctx, 'The Star Chart', W / 2, 92, 38);
  bodyText(ctx, run.at ? 'Choose the next room on your road to the dome.'
    : 'Every road ends at the dome. Choose where yours begins.', W / 2, 124, 17);

  // Roads first, under the rooms.
  for (const row of run.map.rows) {
    for (const node of row) {
      for (const nextId of node.next) {
        const next = run.map.nodes.get(nextId);
        const travelled = run.visited.has(node.id) && run.visited.has(nextId);
        const open = run.at === node.id || (!run.at && node.floor === 0);
        ctx.save();
        ctx.strokeStyle = travelled ? 'rgba(242,212,146,.95)'
          : open && reachable.has(nextId) ? 'rgba(79,216,196,.75)'
          : 'rgba(140,150,200,.30)';
        ctx.lineWidth = travelled ? 3.4 : 2.2;
        ctx.setLineDash(travelled || open ? [] : [5, 7]);
        ctx.beginPath();
        ctx.moveTo(node.x, node.y);
        ctx.quadraticCurveTo((node.x + next.x) / 2, (node.y + next.y) / 2 - 14, next.x, next.y);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  for (const row of run.map.rows) {
    for (const node of row) {
      const isHere = run.at === node.id;
      const isOpen = reachable.has(node.id);
      const visited = run.visited.has(node.id);
      const boss = node.kind === 'boss';
      const r = boss ? 40 : 27;
      const hover = isOpen && isHover(game, node.x - r, node.y - r, r * 2, r * 2);
      const pulse = isOpen ? 1 + Math.sin(t * 0.005 + node.col) * 0.07 : 1;
      if (isOpen || isHere || boss) {
        glow(ctx, node.x, node.y, r * 2.5,
          boss ? 'rgba(255,107,129,.85)' : isHere ? 'rgba(242,212,146,.9)' : 'rgba(79,216,196,.85)',
          hover ? 0.75 : 0.45);
      }
      ctx.save();
      ctx.translate(node.x, node.y);
      ctx.scale(pulse, pulse);
      const disc = ctx.createRadialGradient(-r * 0.3, -r * 0.35, 3, 0, 0, r);
      disc.addColorStop(0, visited ? '#4a5288' : '#39426e');
      disc.addColorStop(1, visited ? '#232a4d' : '#171c3a');
      ctx.fillStyle = disc;
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = boss ? PALETTE.rose
        : isHere ? PALETTE.brassBright
        : isOpen ? PALETTE.teal : 'rgba(150,160,210,.55)';
      ctx.lineWidth = isOpen || isHere ? 3 : 2;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(212,175,105,.35)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(0, 0, r - 5, 0, Math.PI * 2); ctx.stroke();
      const glyphColor = node.kind === 'elite' || boss ? '#ff9db0'
        : node.kind === 'rest' ? '#b8f4ff'
        : node.kind === 'shop' ? PALETTE.brassBright
        : node.kind === 'event' ? '#c9b8ff' : '#e9dfc8';
      drawIcon(ctx, NODE_KINDS[node.kind].glyph, 0, 0, boss ? 44 : 30, glyphColor);
      ctx.restore();
      if (hover || boss || isHere) {
        bodyText(ctx, boss ? 'THE NINTH ASTRONOMER' : NODE_KINDS[node.kind].label,
          node.x, isHere && !boss ? node.y - r - 15 : node.y + r + 17,
          boss ? 16 : 15, boss ? '#ff9db0' : PALETTE.text);
      }
      if (isOpen) addButton(game, node.x - r, node.y - r, r * 2, r * 2, 'enterNode', node.id);
    }
  }

  // Legend along the left edge.
  const legend = [
    ['battle', 'Battle'], ['elite', 'Elite — relic'], ['rest', 'Rest / upgrade'],
    ['shop', 'Shop'], ['event', 'Event'], ['boss', 'The Astronomer'],
  ];
  panel(ctx, 34, 196, 196, 252);
  bodyText(ctx, 'Legend', 132, 224, 17, PALETTE.brassBright);
  legend.forEach(([kind, label], i) => {
    const y = 258 + i * 32;
    drawIcon(ctx, NODE_KINDS[kind].glyph, 66, y, 22, '#e9dfc8');
    bodyText(ctx, label, 88, y, 15.5, PALETTE.text, 'left');
  });

  drawHud(ctx, game, t);
}

// ---- rewards --------------------------------------------------------------

export function drawReward(ctx, game, t) {
  const reward = game.reward;
  drawObservatory(ctx, W, H, t, 13);
  ctx.fillStyle = 'rgba(6,8,20,.45)';
  ctx.fillRect(0, 0, W, H);
  heading(ctx, reward.title, W / 2, 118, 44);
  bodyText(ctx, reward.subtitle, W / 2, 160, 19, '#cfd4f5');

  let y = 196;
  if (reward.gold > 0) {
    drawIcon(ctx, 'coin', W / 2 - 74, y + 14, 30, PALETTE.brassBright);
    bodyText(ctx, `+${reward.gold} gold`, W / 2 + 16, y + 15, 24, PALETTE.brassBright);
    y += 52;
  }
  if (reward.relic) {
    const relic = RELICS[reward.relic];
    panel(ctx, W / 2 - 280, y, 560, 76);
    ctx.fillStyle = 'rgba(79,216,196,.18)';
    ctx.beginPath(); ctx.arc(W / 2 - 228, y + 38, 26, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = 1.8; ctx.stroke();
    drawIcon(ctx, relic.icon, W / 2 - 228, y + 38, 32, PALETTE.brassBright);
    bodyText(ctx, `Relic — ${relic.name}`, W / 2 - 186, y + 24, 20, PALETTE.brassBright, 'left');
    bodyText(ctx, relic.text, W / 2 - 186, y + 52, 16, PALETTE.text, 'left');
    y += 96;
  }

  if (reward.cards.length) {
    bodyText(ctx, 'Choose a card to add to your deck', W / 2, y + 8, 19, PALETTE.text);
    const cardW = 196, cardH = 274;
    const totalW = reward.cards.length * (cardW + 42) - 42;
    reward.cards.forEach((entry, i) => {
      const cx = W / 2 - totalW / 2 + cardW / 2 + i * (cardW + 42);
      const cy = y + 46 + cardH / 2;
      const hover = isHover(game, cx - cardW / 2, cy - cardH / 2, cardW, cardH);
      drawCard(ctx, entry, cx, cy, cardW, cardH,
        { glow: hover, lift: hover ? 12 : 0, angle: (i - 1) * 0.02 });
      addButton(game, cx - cardW / 2, cy - cardH / 2, cardW, cardH, 'takeCard', i);
    });
    drawButton(ctx, game, W / 2 - 130, y + 46 + cardH + 26, 260, 50,
      'Skip — take none', 'skipReward', null);
  } else {
    drawButton(ctx, game, W / 2 - 130, y + 60, 260, 56, 'Onward', 'skipReward', null,
      { primary: true, fontSize: 21 });
  }
  drawHud(ctx, game, t);
}

// ---- shop -----------------------------------------------------------------

export function drawShop(ctx, game, t) {
  const shop = game.shop;
  drawObservatory(ctx, W, H, t, 21);
  ctx.fillStyle = 'rgba(6,8,20,.55)';
  ctx.fillRect(0, 0, W, H);
  heading(ctx, 'The Brass Emporium', W / 2, 104, 42);
  bodyText(ctx, '"Everything here was lost by someone braver. Mind the prices."',
    W / 2, 142, 18, '#cfd4f5');

  const cardW = 172, cardH = 240;
  shop.cards.forEach((offer, i) => {
    const cx = 331 + i * (cardW + 34);
    const cy = 330;
    if (offer.sold) {
      bodyText(ctx, 'SOLD', cx, cy, 26, 'rgba(167,173,214,.6)');
      return;
    }
    const afford = game.run.gold >= offer.price;
    const hover = afford && isHover(game, cx - cardW / 2, cy - cardH / 2, cardW, cardH);
    drawCard(ctx, offer.entry, cx, cy, cardW, cardH,
      { glow: hover, lift: hover ? 10 : 0, dim: !afford });
    drawIcon(ctx, 'coin', cx - 34, cy + cardH / 2 + 26, 24,
      afford ? PALETTE.brassBright : '#7d84ab');
    bodyText(ctx, String(offer.price), cx + 8, cy + cardH / 2 + 27, 22,
      afford ? PALETTE.brassBright : '#7d84ab');
    if (afford) addButton(game, cx - cardW / 2, cy - cardH / 2, cardW, cardH + 44, 'buyCard', i);
  });

  // Services row: relic, card removal, a hot meal.
  const services = [
    { key: 'relic', label: shop.relic ? `Relic: ${RELICS[shop.relic].name}` : 'Relic — sold',
      price: shop.relicPrice, done: !shop.relic,
      hint: shop.relic ? RELICS[shop.relic].text : '' },
    { key: 'remove', label: 'Remove a card', price: shop.removePrice, done: shop.removed,
      hint: 'Thin the deck, sharpen the draw.' },
    { key: 'meal', label: 'Hot meal — heal 18', price: 45, done: shop.ate,
      hint: 'Soup. Somehow, always soup.' },
  ];
  services.forEach((svc, i) => {
    const x = 196 + i * 312, y = 556, w = 288, h = 104;
    panel(ctx, x, y, w, h);
    const afford = !svc.done && game.run.gold >= svc.price;
    bodyText(ctx, svc.label, x + w / 2, y + 26, 18.5,
      svc.done ? '#7d84ab' : PALETTE.brassBright);
    ctx.save();
    ctx.font = '15px Georgia, serif';
    ctx.fillStyle = PALETTE.dim;
    ctx.textAlign = 'center';
    wrapText(ctx, svc.hint, x + w / 2, y + 45, w - 36, 18, 2);
    ctx.restore();
    if (!svc.done) {
      drawIcon(ctx, 'coin', x + w / 2 - 36, y + h - 18, 20,
        afford ? PALETTE.brassBright : '#7d84ab');
      bodyText(ctx, String(svc.price), x + w / 2 + 6, y + h - 17, 19,
        afford ? PALETTE.brassBright : '#7d84ab');
      if (afford) addButton(game, x, y, w, h, 'buyService', svc.key);
    } else {
      bodyText(ctx, '—', x + w / 2, y + h - 18, 18, '#7d84ab');
    }
  });

  drawButton(ctx, game, W / 2 - 130, 696, 260, 52, 'Leave the Shop', 'leaveRoom', null,
    { primary: true, fontSize: 20 });
  drawHud(ctx, game, t);
}

// ---- rest & event -----------------------------------------------------------

export function drawRest(ctx, game, t) {
  drawObservatory(ctx, W, H, t, 31);
  ctx.fillStyle = 'rgba(6,8,20,.4)';
  ctx.fillRect(0, 0, W, H);
  drawPlayer(ctx, 330, 600, 1.25, t);
  glow(ctx, 520, 560, 130, 'rgba(255,150,60,.85)', 0.5);
  // Campfire of fallen starwood.
  ctx.fillStyle = '#4a3220';
  for (const a of [-0.5, 0, 0.5]) {
    ctx.save();
    ctx.translate(520, 592); ctx.rotate(a);
    rr(ctx, -52, -6, 104, 12, 6); ctx.fill();
    ctx.restore();
  }
  for (let i = 0; i < 3; i++) {
    const fh = 54 - i * 13 + Math.sin(t * 0.008 + i * 2) * 6;
    ctx.fillStyle = ['rgba(255,122,60,.85)', 'rgba(255,176,92,.9)', 'rgba(255,230,170,.95)'][i];
    ctx.beginPath();
    ctx.moveTo(520 - 26 + i * 8, 592);
    ctx.quadraticCurveTo(520, 592 - fh * 1.7, 520 + 26 - i * 8, 592);
    ctx.closePath(); ctx.fill();
  }
  heading(ctx, 'A Quiet Landing', W / 2 + 90, 150, 44);
  bodyText(ctx, 'The stairs pause. Somewhere above, the dome turns in its sleep.',
    W / 2 + 90, 194, 19, '#cfd4f5');
  const heal = Math.round(game.run.maxHp * 0.4);
  drawButton(ctx, game, 640, 300, 420, 72, `Rest — heal ${heal} HP`, 'restHeal', null,
    { primary: true, fontSize: 23 });
  drawButton(ctx, game, 640, 392, 420, 72, 'Study — upgrade a card', 'restUpgrade', null,
    { fontSize: 23 });
  bodyText(ctx, `Health ${game.run.hp} / ${game.run.maxHp}`, 850, 512, 18);
  drawHud(ctx, game, t);
}

export function drawEvent(ctx, game, t) {
  const ev = game.event;
  drawObservatory(ctx, W, H, t, 47);
  ctx.fillStyle = 'rgba(6,8,20,.52)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2 - 420, 128, 840, 520);
  drawIcon(ctx, 'star', W / 2, 196, 44, PALETTE.brassBright);
  heading(ctx, ev.def.title, W / 2, 252, 38);
  ctx.save();
  ctx.font = 'italic 20px Georgia, serif';
  ctx.fillStyle = '#dfe3ff';
  ctx.textAlign = 'center';
  wrapText(ctx, ev.def.body, W / 2, 306, 700, 29, 4);
  ctx.restore();
  if (ev.result) {
    ctx.save();
    ctx.font = '19px Georgia, serif';
    ctx.fillStyle = PALETTE.teal;
    ctx.textAlign = 'center';
    wrapText(ctx, ev.result, W / 2, 430, 680, 28, 4);
    ctx.restore();
    drawButton(ctx, game, W / 2 - 130, 548, 260, 54, 'Onward', 'leaveRoom', null,
      { primary: true, fontSize: 21 });
  } else {
    ev.def.choices.forEach((choice, i) => {
      const y = 404 + i * 78;
      const hover = drawButton(ctx, game, W / 2 - 330, y, 660, 64,
        `${choice.label}   ·   ${choice.hint}`, 'eventChoice', i, { fontSize: 19 });
      void hover;
    });
  }
  drawHud(ctx, game, t);
}

// ---- deck overlay & card picker ---------------------------------------------

export function drawDeckOverlay(ctx, game, t) {
  ctx.fillStyle = 'rgba(5,6,16,.82)';
  ctx.fillRect(0, 0, W, H);
  const picking = game.picker;
  heading(ctx, picking ? picking.title : `Your Deck — ${game.run.deck.length} cards`,
    W / 2, 92, 36);
  if (picking) bodyText(ctx, picking.hint, W / 2, 128, 17);
  const deck = game.run.deck;
  const perRow = 7;
  const cardW = 146, cardH = 204;
  const rows = Math.ceil(deck.length / perRow);
  const startY = picking ? 262 : 246;
  const gapY = rows > 2 ? 196 : 222;
  deck.forEach((entry, i) => {
    const col = i % perRow, row = Math.floor(i / perRow);
    const inRow = Math.min(perRow, deck.length - row * perRow);
    const totalW = inRow * (cardW + 18) - 18;
    const cx = W / 2 - totalW / 2 + cardW / 2 + col * (cardW + 18);
    const cy = startY + row * gapY;
    const selectable = !picking || picking.canPick(entry, i);
    const hover = selectable && isHover(game, cx - cardW / 2, cy - cardH / 2, cardW, cardH);
    drawCard(ctx, entry, cx, cy, cardW, cardH,
      { glow: hover, lift: hover ? 8 : 0, dim: !selectable });
    if (picking && selectable) {
      addButton(game, cx - cardW / 2, cy - cardH / 2, cardW, cardH, 'pickCard', i);
    }
  });
  drawButton(ctx, game, W / 2 - 110, H - 72, 220, 50,
    picking ? 'Back' : 'Close (D)', 'closeOverlay', null, { primary: !picking });
  void t;
}

// ---- end of the run ---------------------------------------------------------

export function drawEnd(ctx, game, t, won) {
  drawObservatory(ctx, W, H, t, won ? 3 : 59);
  ctx.fillStyle = won ? 'rgba(20,26,54,.35)' : 'rgba(10,6,18,.62)';
  ctx.fillRect(0, 0, W, H);
  if (won) {
    // The ninth star, relit.
    glow(ctx, W / 2, 210, 230, 'rgba(255,233,184,.95)', 0.8);
    ctx.fillStyle = '#fff8e6';
    star4(ctx, W / 2, 210, 66);
    starfield(ctx, 77, 0, 0, W, 420, 130, t);
    drawPlayer(ctx, W / 2, 640, 1.3, t);
  } else {
    drawEnemy(ctx, 'astronomer', W / 2, 640, 1.05, t, 0, 2.2);
  }
  heading(ctx, won ? 'The Ninth Star Burns Again' : 'The Chart Goes Dark',
    W / 2, won ? 356 : 168, 52, won ? PALETTE.brassBright : '#ff9db0');
  bodyText(ctx, won
    ? 'Dawn comes up the stairs like it never left. The keepers bow, and are only brass and dust.'
    : 'The Astronomer folds your road into his atlas. Somewhere, a new cartographer is born.',
    W / 2, won ? 402 : 214, 19, '#dfe3ff');

  const run = game.run;
  const minutes = Math.max(1, Math.round((Date.now() - run.startedAt) / 60000));
  const stats = [
    ['Floors climbed', `${Math.min(run.floor + 1, FLOORS)} / ${FLOORS}`],
    ['Keepers defeated', String(run.kills)],
    ['Elites slain', String(run.elitesSlain)],
    ['Cards in deck', String(run.deck.length)],
    ['Relics gathered', String(run.relics.length)],
    ['Time', `${minutes} min`],
  ];
  panel(ctx, W / 2 - 300, won ? 448 : 262, 600, 196);
  stats.forEach(([label, value], i) => {
    const col = i % 3, row = Math.floor(i / 3);
    const x = W / 2 - 200 + col * 200;
    const y = (won ? 448 : 262) + 52 + row * 84;
    bodyText(ctx, value, x, y, 30, PALETTE.brassBright);
    bodyText(ctx, label, x, y + 32, 15, PALETTE.dim);
  });
  drawButton(ctx, game, W / 2 - 190, won ? 676 : 500, 380, 60,
    won ? 'Climb Again — New Seed' : 'Try Again — New Seed', 'restart', null,
    { primary: true, fontSize: 22 });
}
