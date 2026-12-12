// Combat engine. Pure rules, no drawing: every consequence is reported
// through battle.events so render.js can turn it into numbers, sparks
// and sound. The player plans against telegraphed intents; statuses
// (Strength, Vulnerable, Weak, Star-rot poison, Thorns) make cards combine.

import { cardDef, needsTarget } from './cards.js';
import { ENEMIES } from './enemies.js';
import { hasRelic } from './state.js';

export function createBattle(run, packIds, kind) {
  const rng = run.rng;
  const enemies = packIds.map((id) => {
    const def = ENEMIES[id];
    const hp = rng.int(def.hp[0], def.hp[1]) + (kind === 'battle' ? Math.floor(run.floor * 0.8) : 0);
    return {
      id, def, name: def.name, hp, maxHp: hp, block: 0,
      status: { str: 0, vuln: 0, weak: 0, poison: 0, thorns: 0 },
      moveIndex: rng.int(0, def.moves.length - 1),
      intent: null, alive: true, flash: 0, lunge: 0,
    };
  });
  const battle = {
    kind, enemies,
    drawPile: rng.shuffle(run.deck.map((c) => ({ ...c }))),
    hand: [], discardPile: [], exhaustPile: [],
    energy: 0, maxEnergy: 3,
    turn: 0, phase: 'player', enemyQueue: [],
    powers: { str: 0, draw: 0, blockEachTurn: 0, energyEachTurn: 0, thorns: 0, healEachTurn: 0 },
    playerBlock: 0, playerStatus: { vuln: 0, weak: 0, poison: 0 },
    events: [], log: [],
  };
  if (hasRelic(run, 'meteor_shard')) battle.powers.str += 1;
  for (const e of enemies) chooseIntent(battle, run, e);
  startPlayerTurn(battle, run, true);
  return battle;
}

function emit(battle, event) { battle.events.push(event); }
export function drainEvents(battle) {
  const out = battle.events;
  battle.events = [];
  return out;
}

function chooseIntent(battle, run, enemy) {
  enemy.intent = enemy.def.moves[enemy.moveIndex % enemy.def.moves.length];
}

function advanceIntent(battle, run, enemy) {
  const moves = enemy.def.moves;
  // Mostly cycle in order, sometimes skip ahead — readable, not clockwork.
  enemy.moveIndex = (enemy.moveIndex + (run.rng.chance(0.25) ? 2 : 1)) % moves.length;
  chooseIntent(battle, run, enemy);
}

// What the intent badge should promise: damage after Strength and Weak.
export function intentDamage(enemy) {
  const m = enemy.intent;
  if (!m || !m.dmg) return 0;
  let dmg = m.dmg + enemy.status.str;
  if (enemy.status.weak > 0) dmg = Math.floor(dmg * 0.75);
  return Math.max(0, dmg);
}

export function startPlayerTurn(battle, run, first = false) {
  battle.turn++;
  run.turnsTaken++;
  battle.phase = 'player';
  // Star-rot bites before anything else.
  if (battle.playerStatus.poison > 0) {
    hurtPlayer(battle, run, battle.playerStatus.poison, true);
    battle.playerStatus.poison--;
    if (battle.phase === 'lost') return;
  }
  const keep = hasRelic(run, 'iron_bookmark') ? Math.floor(battle.playerBlock / 2) : 0;
  battle.playerBlock = keep + battle.powers.blockEachTurn;
  battle.energy = battle.maxEnergy + battle.powers.energyEachTurn;
  if (first && hasRelic(run, 'brass_astrolabe')) battle.energy += 2;
  if (hasRelic(run, 'pocket_orrery') && battle.turn % 3 === 0) battle.energy += 1;
  if (battle.powers.healEachTurn) healPlayer(battle, run, battle.powers.healEachTurn);
  let draw = 5 + battle.powers.draw;
  if (first && hasRelic(run, 'velvet_chart')) draw += 2;
  drawCards(battle, run, draw);
  emit(battle, { type: 'turn', turn: battle.turn });
}

export function drawCards(battle, run, count) {
  for (let i = 0; i < count; i++) {
    if (battle.hand.length >= 10) return;
    if (!battle.drawPile.length) {
      if (!battle.discardPile.length) return;
      battle.drawPile = run.rng.shuffle(battle.discardPile);
      battle.discardPile = [];
      emit(battle, { type: 'reshuffle' });
    }
    battle.hand.push(battle.drawPile.pop());
    emit(battle, { type: 'draw' });
  }
}

export function canPlay(battle, handIndex) {
  if (battle.phase !== 'player') return false;
  const entry = battle.hand[handIndex];
  return entry && cardDef(entry).cost <= battle.energy;
}

// Play a card. targetIndex is required for single-target attacks when
// more than one enemy stands; returns false if the play is illegal.
export function playCard(battle, run, handIndex, targetIndex) {
  const entry = battle.hand[handIndex];
  if (!entry || battle.phase !== 'player') return false;
  const def = cardDef(entry);
  if (def.cost > battle.energy) { emit(battle, { type: 'denied' }); return false; }
  const living = battle.enemies.map((e, i) => (e.alive ? i : -1)).filter((i) => i >= 0);
  if (needsTarget(def)) {
    if (targetIndex === undefined || !battle.enemies[targetIndex]?.alive) {
      if (living.length === 1) targetIndex = living[0];
      else return false;
    }
  }
  battle.energy -= def.cost;
  battle.hand.splice(handIndex, 1);
  run.cardsPlayed++;
  emit(battle, { type: 'play', card: entry, target: targetIndex });

  const targets = def.all ? living
    : needsTarget(def) ? [targetIndex]
    : (def.vuln || def.weak || def.poison) && living.length ? [targetIndex ?? living[0]] : [];

  if (def.dmgFromBlock || def.dmg) {
    const base = def.dmgFromBlock ? battle.playerBlock + (def.dmgBonus || 0) : def.dmg;
    const hits = def.hits || 1;
    for (let h = 0; h < hits; h++) {
      const aliveNow = battle.enemies.map((e, i) => (e.alive ? i : -1)).filter((i) => i >= 0);
      if (!aliveNow.length) break;
      const struck = def.random ? [run.rng.pick(aliveNow)]
        : def.all ? aliveNow : [targetIndex];
      for (const i of struck) {
        if (battle.enemies[i].alive) strikeEnemy(battle, run, i, base, def.pierce);
      }
    }
  }
  for (const i of targets) {
    const e = battle.enemies[i];
    if (!e.alive) continue;
    if (def.vuln) { e.status.vuln += def.vuln; emit(battle, { type: 'status', who: i, label: 'Vulnerable' }); }
    if (def.weak) { e.status.weak += def.weak; emit(battle, { type: 'status', who: i, label: 'Weak' }); }
    if (def.poison) { e.status.poison += def.poison; emit(battle, { type: 'status', who: i, label: 'Star-rot' }); }
  }
  if (def.block) { battle.playerBlock += def.block; emit(battle, { type: 'block', who: 'player', amount: def.block }); }
  if (def.thorns) battle.powers.thorns += def.thorns;
  if (def.power) {
    for (const [k, v] of Object.entries(def.power)) battle.powers[k] += v;
    emit(battle, { type: 'power', card: entry });
  }
  if (def.energy) battle.energy += def.energy;
  if (def.heal) healPlayer(battle, run, def.heal);
  if (def.loseHp) hurtPlayer(battle, run, def.loseHp, true);
  if (def.selfVuln) battle.playerStatus.vuln += def.selfVuln;
  if (def.draw) drawCards(battle, run, def.draw);

  if (def.type === 'power') { /* instruments stay lit, card leaves play */ }
  else if (def.exhaust) battle.exhaustPile.push(entry);
  else battle.discardPile.push(entry);

  checkVictory(battle, run);
  return true;
}

function strikeEnemy(battle, run, index, base, pierce) {
  const e = battle.enemies[index];
  let dmg = base + battle.powers.str;
  if (battle.playerStatus.weak > 0) dmg = Math.floor(dmg * 0.75);
  if (e.status.vuln > 0) dmg = Math.floor(dmg * (hasRelic(run, 'eclipse_lens') ? 1.75 : 1.5));
  dmg = Math.max(0, dmg);
  let blocked = 0;
  if (!pierce && e.block > 0) {
    blocked = Math.min(e.block, dmg);
    e.block -= blocked;
    dmg -= blocked;
  }
  e.hp -= dmg;
  e.flash = 1;
  emit(battle, { type: 'damage', who: index, amount: dmg, blocked });
  if (e.status.thorns > 0 && dmg + blocked > 0) {
    hurtPlayer(battle, run, e.status.thorns);
  }
  if (e.hp <= 0 && e.alive) {
    e.alive = false; e.hp = 0;
    run.kills++;
    emit(battle, { type: 'die', who: index });
  }
}

export function healPlayer(battle, run, amount) {
  const healed = Math.min(run.maxHp - run.hp, amount);
  run.hp += healed;
  if (healed > 0) emit(battle, { type: 'heal', who: 'player', amount: healed });
}

export function hurtPlayer(battle, run, amount, ignoreBlock = false) {
  let dmg = amount;
  let blocked = 0;
  if (!ignoreBlock && battle.playerBlock > 0) {
    blocked = Math.min(battle.playerBlock, dmg);
    battle.playerBlock -= blocked;
    dmg -= blocked;
  }
  run.hp -= dmg;
  emit(battle, { type: 'damage', who: 'player', amount: dmg, blocked });
  if (run.hp <= 0) {
    if (hasRelic(run, 'widow_veil') && !run.veilSpent) {
      run.veilSpent = true;
      run.hp = 1;
      emit(battle, { type: 'veil' });
    } else {
      run.hp = 0;
      battle.phase = 'lost';
      emit(battle, { type: 'defeat' });
    }
  }
}

function checkVictory(battle, run) {
  if (battle.phase !== 'lost' && battle.enemies.every((e) => !e.alive)) {
    battle.phase = 'won';
    emit(battle, { type: 'victory' });
  }
}

// End the player's turn: unretained cards fall, then each living enemy
// acts on its telegraphed intent, one step at a time so main.js can
// animate them in sequence. stepEnemy returns true while work remains.
export function endTurn(battle, run) {
  if (battle.phase !== 'player') return;
  const kept = [];
  for (const entry of battle.hand) {
    if (cardDef(entry).retain) kept.push(entry);
    else battle.discardPile.push(entry);
  }
  battle.hand = kept;
  battle.phase = 'enemy';
  battle.enemyQueue = battle.enemies.map((e, i) => (e.alive ? i : -1)).filter((i) => i >= 0);
  emit(battle, { type: 'enemyPhase' });
}

export function stepEnemy(battle, run) {
  if (battle.phase !== 'enemy') return false;
  const index = battle.enemyQueue.shift();
  if (index === undefined) {
    // Round over: the player's statuses fade, a fresh hand is dealt.
    if (battle.playerStatus.vuln > 0) battle.playerStatus.vuln--;
    if (battle.playerStatus.weak > 0) battle.playerStatus.weak--;
    startPlayerTurn(battle, run);
    return false;
  }
  const e = battle.enemies[index];
  if (!e.alive) return battle.enemyQueue.length > 0 || true;
  e.block = 0;
  if (e.status.poison > 0) {
    e.hp -= e.status.poison;
    e.flash = 1;
    emit(battle, { type: 'damage', who: index, amount: e.status.poison, blocked: 0, poison: true });
    e.status.poison--;
    if (e.hp <= 0) {
      e.alive = false; e.hp = 0; run.kills++;
      emit(battle, { type: 'die', who: index });
      checkVictory(battle, run);
      return true;
    }
  }
  const move = e.intent;
  e.lunge = 1;
  emit(battle, { type: 'enemyAct', who: index, label: move.label });
  if (move.dmg) {
    const hits = move.hits || 1;
    for (let h = 0; h < hits; h++) {
      let dmg = move.dmg + e.status.str;
      if (e.status.weak > 0) dmg = Math.floor(dmg * 0.75);
      if (battle.playerStatus.vuln > 0) dmg = Math.floor(dmg * 1.5);
      hurtPlayer(battle, run, Math.max(0, dmg));
      if (battle.powers.thorns > 0 && e.alive) {
        e.hp -= battle.powers.thorns;
        emit(battle, { type: 'damage', who: index, amount: battle.powers.thorns, blocked: 0, thorns: true });
        if (e.hp <= 0) { e.alive = false; e.hp = 0; run.kills++; emit(battle, { type: 'die', who: index }); }
      }
      if (battle.phase === 'lost') return false;
    }
  }
  if (move.block) { e.block += move.block; emit(battle, { type: 'block', who: index, amount: move.block }); }
  if (move.str) { e.status.str += move.str; emit(battle, { type: 'status', who: index, label: 'Strength' }); }
  if (move.thorns) e.status.thorns += move.thorns;
  if (move.heal) { e.hp = Math.min(e.maxHp, e.hp + move.heal); emit(battle, { type: 'heal', who: index, amount: move.heal }); }
  if (move.weak) { battle.playerStatus.weak += move.weak; emit(battle, { type: 'status', who: 'player', label: 'Weak' }); }
  if (move.vuln) { battle.playerStatus.vuln += move.vuln; emit(battle, { type: 'status', who: 'player', label: 'Vulnerable' }); }
  if (move.poison) { battle.playerStatus.poison += move.poison; emit(battle, { type: 'status', who: 'player', label: 'Star-rot' }); }
  if (e.status.vuln > 0) e.status.vuln--;
  if (e.status.weak > 0) e.status.weak--;
  advanceIntent(battle, run, e);
  checkVictory(battle, run);
  return true;
}

// Gold for winning, before the Coin of the Ninth takes its cut.
export function battleGold(run, kind) {
  const base = kind === 'boss' ? 120 : kind === 'elite' ? run.rng.int(45, 65) : run.rng.int(18, 32);
  return hasRelic(run, 'coin_of_the_ninth') ? Math.round(base * 1.4) : base;
}
