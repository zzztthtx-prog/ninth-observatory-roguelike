// Battle rendering: the hall, the cartographer, the keepers with their
// telegraphed intents, the fanned hand, energy orbs and piles — plus the
// floating numbers and sparks that make a hit land.

import {
  PALETTE, rr, glow, drawObservatory, drawPlayer, drawEnemy, drawCard,
  drawIcon, star4,
} from './art.js';
import { W, H, addButton, isHover, drawButton, drawHud, bodyText } from './screens.js';
import { cardDef, needsTarget } from './cards.js';
import { intentDamage } from './battle.js';

export const GROUND_Y = 536;
const ART_HEIGHT = {
  imp: 200, moth: 205, sentinel: 242, jelly: 200, revenant: 245,
  oracle: 218, warden: 238, chimera: 258, sentry: 165, astronomer: 352,
};

export function enemyScale(enemy, count) {
  const base = enemy.def.boss ? 0.8 : 0.98;
  return enemy.def.scale * base * (count >= 3 ? 0.9 : 1);
}

export function enemyPos(index, count) {
  const layouts = {
    1: [852],
    2: [706, 968],
    3: [612, 812, 1012],
  };
  return { x: layouts[count][index], y: GROUND_Y };
}

export function playerPos() { return { x: 232, y: GROUND_Y }; }

// Where each hand card sits: a gentle fan along the bottom edge.
export function handLayout(count) {
  const cardW = count > 7 ? 128 : 146;
  const cardH = cardW * 1.36;
  const spread = Math.min(114, 860 / Math.max(1, count));
  return Array.from({ length: count }, (_, i) => {
    const offset = i - (count - 1) / 2;
    return {
      x: W / 2 + offset * spread,
      y: H - cardH / 2 + 18 + Math.abs(offset) * 7,
      w: cardW, h: cardH,
      angle: offset * 0.045,
    };
  });
}

export function drawBattle(ctx, game, t) {
  const battle = game.battle;
  const run = game.run;
  ctx.save();
  if (game.shakeUntil > t) {
    const amp = 7 * (game.shakeUntil - t) / 320;
    ctx.translate((Math.random() - 0.5) * amp, (Math.random() - 0.5) * amp);
  }
  drawObservatory(ctx, W, H, t, 7 + run.floor * 3);

  drawPlayerSide(ctx, game, t);
  battle.enemies.forEach((enemy, i) => drawEnemySide(ctx, game, enemy, i, t));
  drawParticles(ctx, game, t);
  ctx.restore();

  drawBattleHud(ctx, game, t);
  drawHand(ctx, game, t);
  drawFloaters(ctx, game, t);
  if (game.banner && game.banner.until > t) drawBanner(ctx, game, t);
  drawHud(ctx, game, t);
}

function drawPlayerSide(ctx, game, t) {
  const battle = game.battle;
  const { x, y } = playerPos();
  const lunge = game.playerLungeUntil > t ? Math.sin((game.playerLungeUntil - t) / 300 * Math.PI) * 34 : 0;
  drawPlayer(ctx, x + lunge, y, 1.12, t, game.playerFlash);
  game.playerFlash = Math.max(0, game.playerFlash - 0.045);
  // Name, health bar, block and statuses under the cartographer.
  bodyText(ctx, 'The Cartographer', x, y + 26, 17, PALETTE.text);
  drawHealthBar(ctx, x - 86, y + 40, 172, game.run.hp, game.run.maxHp, PALETTE.teal);
  if (battle.playerBlock > 0) {
    drawIcon(ctx, 'shield', x - 108, y + 47, 30, '#b8f4ff');
    bodyText(ctx, String(battle.playerBlock), x - 108, y + 48, 15, '#0b2a26');
  }
  const chips = statusChips(battle.playerStatus, battle.powers);
  drawChips(ctx, chips, x, y + 68);
}

function drawEnemySide(ctx, game, enemy, index, t) {
  const battle = game.battle;
  const count = battle.enemies.length;
  const { x, y } = enemyPos(index, count);
  const scale = enemyScale(enemy, count);
  if (!enemy.alive) {
    // A fading constellation where the keeper stood.
    ctx.save();
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = PALETTE.brassBright;
    star4(ctx, x, y - 60, 13);
    ctx.restore();
    return;
  }
  const lunge = enemy.lunge > 0 ? Math.sin(enemy.lunge * Math.PI) * -42 : 0;
  enemy.lunge = Math.max(0, enemy.lunge - 0.035);
  drawEnemy(ctx, enemy.def.art, x + lunge, y, scale, t, enemy.flash, index * 1.7);
  enemy.flash = Math.max(0, enemy.flash - 0.045);

  const headY = y - ART_HEIGHT[enemy.def.art] * scale;
  drawIntent(ctx, game, enemy, x, headY - 34, t);
  bodyText(ctx, enemy.name, x, y + 26, 16.5,
    enemy.def.boss ? '#ff9db0' : enemy.def.elite ? PALETTE.brassBright : PALETTE.text);
  const barW = enemy.def.boss ? 230 : 168;
  drawHealthBar(ctx, x - barW / 2, y + 40, barW, enemy.hp, enemy.maxHp,
    enemy.def.boss ? PALETTE.rose : '#ff8a5c');
  if (enemy.block > 0) {
    drawIcon(ctx, 'shield', x - barW / 2 - 22, y + 47, 30, '#b8f4ff');
    bodyText(ctx, String(enemy.block), x - barW / 2 - 22, y + 48, 15, '#0b2a26');
  }
  drawChips(ctx, statusChips(enemy.status, null), x, y + 68);

  // Click region for targeting, with a reticle while aiming.
  const w = 190 * scale + 40, h = ART_HEIGHT[enemy.def.art] * scale;
  if (game.aiming !== null && game.battle.phase === 'player') {
    const hover = isHover(game, x - w / 2, y - h, w, h + 30);
    if (hover) {
      ctx.save();
      ctx.strokeStyle = PALETTE.rose;
      ctx.lineWidth = 3;
      const r = 46 + Math.sin(t * 0.01) * 4;
      ctx.beginPath(); ctx.arc(x, y - h * 0.52, r, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x - r - 14, y - h * 0.52); ctx.lineTo(x - r + 12, y - h * 0.52);
      ctx.moveTo(x + r - 12, y - h * 0.52); ctx.lineTo(x + r + 14, y - h * 0.52);
      ctx.moveTo(x, y - h * 0.52 - r - 14); ctx.lineTo(x, y - h * 0.52 - r + 12);
      ctx.moveTo(x, y - h * 0.52 + r - 12); ctx.lineTo(x, y - h * 0.52 + r + 14);
      ctx.stroke();
      ctx.restore();
    }
    addButton(game, x - w / 2, y - h, w, h + 30, 'targetEnemy', index);
  }
}

// The intent badge: what this keeper will do when you end your turn.
function drawIntent(ctx, game, enemy, x, y, t) {
  const move = enemy.intent;
  if (!move) return;
  const dmg = intentDamage(enemy);
  let icon = 'star', color = PALETTE.dim, label = move.label;
  if (move.dmg) {
    icon = 'sword';
    color = dmg >= 15 ? '#ff4757' : PALETTE.rose;
    label = move.hits > 1 ? `${dmg} × ${move.hits}` : String(dmg);
    if (move.weak || move.vuln || move.poison) label += ' +';
  } else if (move.kind === 'block') { icon = 'shield'; color = '#b8f4ff'; label = String(move.block); }
  else if (move.kind === 'buff') { icon = 'buff'; color = PALETTE.brassBright; label = 'Buff'; }
  else if (move.kind === 'debuff') { icon = 'debuff'; color = '#c9b8ff'; label = 'Debuff'; }

  ctx.save();
  const bob = Math.sin(t * 0.004 + x) * 2.5;
  ctx.translate(x, y + bob);
  glow(ctx, 0, 0, 52, color, 0.35);
  const w = 44 + label.length * 11;
  ctx.fillStyle = 'rgba(13,16,38,.92)';
  rr(ctx, -w / 2, -21, w, 42, 21);
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.stroke();
  drawIcon(ctx, icon, -w / 2 + 24, 0, 25, color);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '800 20px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, -w / 2 + 42, 1);
  ctx.restore();
  if (isHover(game, x - 60, y - 24, 120, 48)) {
    game.tooltip = {
      title: `${enemy.name} — ${move.label}`,
      body: intentText(enemy),
      x, y: y + 34,
    };
  }
}

function intentText(enemy) {
  const m = enemy.intent;
  const parts = [];
  if (m.dmg) parts.push(`Attacks for ${intentDamage(enemy)}${m.hits > 1 ? ` damage ${m.hits} times` : ' damage'}.`);
  if (m.block) parts.push(`Gains ${m.block} Block.`);
  if (m.str) parts.push(`Gains ${m.str} Strength.`);
  if (m.thorns) parts.push(`Gains ${m.thorns} Thorns.`);
  if (m.heal) parts.push(`Heals ${m.heal} HP.`);
  if (m.weak) parts.push(`Applies ${m.weak} Weak to you.`);
  if (m.vuln) parts.push(`Applies ${m.vuln} Vulnerable to you.`);
  if (m.poison) parts.push(`Applies ${m.poison} Star-rot to you.`);
  return parts.join(' ');
}

function drawHealthBar(ctx, x, y, w, hp, maxHp, color) {
  ctx.save();
  ctx.fillStyle = 'rgba(8,10,24,.85)';
  rr(ctx, x - 2, y - 2, w + 4, 19, 9);
  ctx.fill();
  ctx.strokeStyle = 'rgba(212,175,105,.55)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  const frac = Math.max(0, hp / maxHp);
  if (frac > 0) {
    const g = ctx.createLinearGradient(x, y, x, y + 15);
    g.addColorStop(0, color);
    g.addColorStop(1, shade(color));
    ctx.fillStyle = g;
    rr(ctx, x, y, Math.max(14, w * frac), 15, 7);
    ctx.fill();
  }
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 13.5px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0,0,0,.8)';
  ctx.shadowBlur = 4;
  ctx.fillText(`${hp} / ${maxHp}`, x + w / 2, y + 8);
  ctx.restore();
}

function shade(hex) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.floor(((n >> 16) & 255) * 0.62);
  const g = Math.floor(((n >> 8) & 255) * 0.62);
  const b = Math.floor((n & 255) * 0.62);
  return `rgb(${r},${g},${b})`;
}

// Status chips: Strength, Vulnerable, Weak, Star-rot, Thorns, powers.
function statusChips(status, powers) {
  const chips = [];
  const str = (status.str || 0) + (powers ? powers.str : 0);
  if (str) chips.push([`Strength ${str}`, PALETTE.brassBright]);
  if (status.vuln) chips.push([`Vulnerable ${status.vuln}`, '#ff9db0']);
  if (status.weak) chips.push([`Weak ${status.weak}`, '#c9b8ff']);
  if (status.poison) chips.push([`Star-rot ${status.poison}`, '#9be15d']);
  const thorns = (status.thorns || 0) + (powers ? powers.thorns : 0);
  if (thorns) chips.push([`Thorns ${thorns}`, '#b8f4ff']);
  if (powers) {
    if (powers.draw) chips.push([`Draw +${powers.draw}`, PALETTE.teal]);
    if (powers.blockEachTurn) chips.push([`Block ${powers.blockEachTurn}/turn`, '#b8f4ff']);
    if (powers.energyEachTurn) chips.push([`Energy +${powers.energyEachTurn}/turn`, PALETTE.teal]);
    if (powers.healEachTurn) chips.push([`Heal ${powers.healEachTurn}/turn`, '#9be15d']);
  }
  return chips;
}

function drawChips(ctx, chips, cx, y) {
  if (!chips.length) return;
  ctx.save();
  ctx.font = '700 13px Georgia, serif';
  const widths = chips.map(([label]) => ctx.measureText(label).width + 20);
  const total = widths.reduce((a, b) => a + b + 6, -6);
  let x = cx - total / 2;
  chips.forEach(([label, color], i) => {
    ctx.fillStyle = 'rgba(13,16,38,.88)';
    rr(ctx, x, y - 12, widths[i], 24, 12);
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.3;
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x + widths[i] / 2, y + 0.5);
    x += widths[i] + 6;
  });
  ctx.restore();
}

// Energy orbs, draw/discard piles, the End Turn bell and the battle log.
function drawBattleHud(ctx, game, t) {
  const battle = game.battle;
  // Turn + phase ribbon under the top bar.
  const phaseText = battle.phase === 'player' ? `Turn ${battle.turn} — your move`
    : battle.phase === 'enemy' ? 'The keepers act…' : '';
  if (phaseText) {
    ctx.save();
    ctx.font = '700 17px Georgia, serif';
    const w = ctx.measureText(phaseText).width + 44;
    ctx.fillStyle = 'rgba(13,16,38,.85)';
    rr(ctx, W / 2 - w / 2, 68, w, 34, 17);
    ctx.fill();
    ctx.strokeStyle = 'rgba(212,175,105,.6)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = battle.phase === 'player' ? PALETTE.teal : '#ff9db0';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(phaseText, W / 2, 86);
    ctx.restore();
  }

  // Energy: a great orb with pips for each point.
  const ex = 92, ey = H - 196;
  glow(ctx, ex, ey, 86, 'rgba(79,216,196,.9)', 0.55);
  const orb = ctx.createRadialGradient(ex - 16, ey - 20, 6, ex, ey, 52);
  orb.addColorStop(0, '#eafffb');
  orb.addColorStop(0.55, '#4fd8c4');
  orb.addColorStop(1, '#17685c');
  ctx.fillStyle = orb;
  ctx.beginPath(); ctx.arc(ex, ey, 50, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(212,175,105,.6)';
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(ex, ey, 58, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#07332c';
  ctx.font = '800 34px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${battle.energy}/${battle.maxEnergy}`, ex, ey - 4);
  ctx.font = '700 13px Georgia, serif';
  ctx.fillText('ENERGY', ex, ey + 24);
  for (let i = 0; i < Math.max(battle.maxEnergy, battle.energy); i++) {
    const a = Math.PI * 0.75 + i * (Math.PI * 0.5 / Math.max(1, battle.maxEnergy - 1 || 1));
    const px = ex + Math.cos(a) * 70, py = ey + Math.sin(a) * 70;
    ctx.fillStyle = i < battle.energy ? '#aef7ea' : 'rgba(120,130,170,.4)';
    star4(ctx, px, py, i < battle.energy ? 8 : 6);
  }

  drawPile(ctx, game, 92, H - 74, battle.drawPile.length, 'Draw', '#39426e');
  drawPile(ctx, game, W - 92, H - 74, battle.discardPile.length, 'Discard', '#4d3a5e');
  if (battle.exhaustPile.length) {
    bodyText(ctx, `Exhausted ${battle.exhaustPile.length}`, W - 92, H - 138, 14, PALETTE.dim);
  }

  // End Turn: a brass bell-button, disabled while keepers act.
  const canEnd = battle.phase === 'player';
  const hover = drawButton(ctx, game, W - 196, 446, 168, 62,
    canEnd ? 'End Turn ⏎' : '···', 'endTurn', null,
    { primary: canEnd, disabled: !canEnd, fontSize: 21 });
  if (canEnd && !hover) {
    glow(ctx, W - 112, 477, 92, 'rgba(242,212,146,.8)', 0.3 + Math.sin(t * 0.004) * 0.12);
  }
  if (game.aiming !== null) {
    bodyText(ctx, 'Click a keeper to strike — Esc or right-click to cancel',
      452, 124, 17, '#ffd9de');
  }

  // Battle log, last three lines.
  ctx.save();
  ctx.font = '15px Georgia, serif';
  ctx.textAlign = 'left';
  game.log.slice(-3).forEach((line, i, arr) => {
    ctx.fillStyle = `rgba(207,212,245,${0.45 + 0.55 * ((i + 1) / arr.length)})`;
    ctx.fillText(line, 28, 96 + i * 22);
  });
  ctx.restore();
}

function drawPile(ctx, game, x, y, count, label, color) {
  ctx.save();
  ctx.translate(x, y);
  for (let i = 2; i >= 0; i--) {
    ctx.save();
    ctx.translate(i * -3, i * -3);
    ctx.rotate(-0.06 + i * 0.03);
    const g = ctx.createLinearGradient(-34, -48, 34, 48);
    g.addColorStop(0, color);
    g.addColorStop(1, '#141836');
    ctx.fillStyle = g;
    rr(ctx, -34, -48, 68, 96, 9);
    ctx.fill();
    ctx.strokeStyle = 'rgba(212,175,105,.8)';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(212,175,105,.35)';
    ctx.lineWidth = 1;
    rr(ctx, -28, -42, 56, 84, 7);
    ctx.stroke();
    if (i === 0) {
      ctx.fillStyle = PALETTE.brassBright;
      star4(ctx, 0, -6, 15);
      ctx.font = '800 21px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(count), 0, 26);
    }
    ctx.restore();
  }
  ctx.restore();
  bodyText(ctx, label, x, y + 62, 14.5, PALETTE.dim);
  void game;
}

// The hand itself, with hover lift and the aiming arrow.
function drawHand(ctx, game, t) {
  const battle = game.battle;
  const layout = handLayout(battle.hand.length);
  let hoverIndex = -1;
  if (battle.phase === 'player') {
    // Topmost card under the cursor wins: test from the right.
    for (let i = battle.hand.length - 1; i >= 0; i--) {
      const c = layout[i];
      if (isHover(game, c.x - c.w / 2, c.y - c.h / 2 - 30, c.w, c.h + 30)) {
        hoverIndex = i;
        break;
      }
    }
  }
  game.hoverCard = hoverIndex;

  battle.hand.forEach((entry, i) => {
    const c = layout[i];
    const def = cardDef(entry);
    const afford = def.cost <= battle.energy && battle.phase === 'player';
    const isHoverCard = i === hoverIndex;
    const isAiming = i === game.aiming;
    const lift = isAiming ? 46 : isHoverCard ? 44 : 0;
    const scale = isHoverCard || isAiming ? 1.1 : 1;
    drawCard(ctx, entry, c.x, c.y - lift, c.w * scale, c.h * scale, {
      angle: isHoverCard || isAiming ? 0 : c.angle,
      glow: isHoverCard || isAiming,
      affordable: afford,
      dim: !afford,
    });
    // Number-key hint.
    if (battle.phase === 'player') {
      ctx.save();
      ctx.fillStyle = 'rgba(13,16,38,.9)';
      ctx.beginPath();
      ctx.arc(c.x - c.w / 2 + 2, c.y - lift + c.h / 2 - 4, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(212,175,105,.7)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = PALETTE.brassBright;
      ctx.font = '700 13px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(i + 1), c.x - c.w / 2 + 2, c.y - lift + c.h / 2 - 3);
      ctx.restore();
    }
    if (battle.phase === 'player') {
      addButton(game, c.x - c.w / 2, c.y - c.h / 2 - 44, c.w, c.h + 44,
        'playCard', i);
    }
  });

  // Aiming arrow from the chosen card to the cursor.
  if (game.aiming !== null && layout[game.aiming]) {
    const c = layout[game.aiming];
    const sx = c.x, sy = c.y - 64 - c.h / 2;
    const mx = game.mouse.x, my = game.mouse.y;
    ctx.save();
    ctx.strokeStyle = 'rgba(255,107,129,.9)';
    ctx.lineWidth = 4;
    ctx.setLineDash([10, 8]);
    ctx.lineDashOffset = -t * 0.03;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo((sx + mx) / 2, Math.min(sy, my) - 130, mx, my);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = PALETTE.rose;
    ctx.beginPath(); ctx.arc(mx, my, 7, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  void needsTarget;
}

// Floating combat numbers and spark bursts.
function drawFloaters(ctx, game, t) {
  game.floaters = game.floaters.filter((f) => t - f.t0 < 1150);
  for (const f of game.floaters) {
    const age = (t - f.t0) / 1150;
    const y = f.y - age * 74;
    ctx.save();
    ctx.globalAlpha = age < 0.7 ? 1 : 1 - (age - 0.7) / 0.3;
    ctx.font = `800 ${f.size || 30}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(0,0,0,.85)';
    ctx.shadowBlur = 6;
    ctx.fillStyle = f.color;
    const pop = 1 + Math.max(0, 0.35 - age * 2.2);
    ctx.translate(f.x, y);
    ctx.scale(pop, pop);
    ctx.fillText(f.text, 0, 0);
    ctx.restore();
  }
}

function drawParticles(ctx, game, t) {
  game.particles = game.particles.filter((p) => t - p.t0 < p.life);
  for (const p of game.particles) {
    const age = (t - p.t0) / 1000;
    const x = p.x + p.vx * age;
    const y = p.y + p.vy * age + 190 * age * age;
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - (t - p.t0) / p.life);
    ctx.fillStyle = p.color;
    star4(ctx, x, y, p.size);
    ctx.restore();
  }
}

export function burst(game, x, y, color, count = 16, speed = 190) {
  const now = performance.now();
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.35 + Math.random() * 0.85);
    game.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 70,
      t0: now, life: 620 + Math.random() * 480,
      color, size: 3 + Math.random() * 5.5,
    });
  }
}

function drawBanner(ctx, game, t) {
  const { text, until, color, from } = game.banner;
  const remain = until - t;
  const alpha = Math.min(1, remain / 350, from ? (t - from) / 220 : 1);
  ctx.save();
  ctx.globalAlpha = Math.max(0, alpha);
  ctx.font = '700 54px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0,0,0,.8)';
  ctx.shadowBlur = 18;
  ctx.fillStyle = color || PALETTE.brassBright;
  ctx.fillText(text, W / 2, 300);
  ctx.restore();
}
