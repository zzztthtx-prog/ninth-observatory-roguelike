// The Ninth Observatory — boot, input and the run's flow.
// Screens: title → chart map → battle / shop / rest / event → reward →
// map … → the dome. Rendering lives in screens.js and battle-view.js;
// rules live in battle.js, cards.js, enemies.js and state.js.

import { newRun, gainRelic, hasRelic, EVENTS } from './state.js';
import { cardDef, cardName, needsTarget, rollRewardCards, CARDS } from './cards.js';
import { rollPack, rollElite, bossPack } from './enemies.js';
import { rollRelic, RELICS } from './relics.js';
import {
  createBattle, playCard, endTurn, stepEnemy, drainEvents, battleGold, canPlay,
} from './battle.js';
import {
  W, H, drawTitle, drawMap, drawReward, drawShop, drawRest, drawEvent,
  drawDeckOverlay, drawEnd, drawTooltip,
} from './screens.js';
import { drawBattle, enemyPos, playerPos, burst } from './battle-view.js';
import { unlockAudio, toggleMute, isMuted, sfx, ambientTick } from './audio.js';
import { setupShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);

const game = {
  screen: 'title',
  seed: Number(params.get('seed')) || Math.floor(Math.random() * 900000 + 100000),
  run: null, battle: null, reward: null, shop: null, event: null,
  mouse: { x: W / 2, y: H / 2 },
  buttons: [], tooltip: null,
  aiming: null, hoverCard: -1,
  overlay: null, picker: null, peekMap: false, showHelp: false,
  floaters: [], particles: [], log: [],
  banner: null, shakeUntil: 0,
  playerFlash: 0, playerLungeUntil: 0,
  enemyTimer: 0, pendingEnd: null,
  muted: false,
};

function setScreen(screen, announcement) {
  game.screen = screen;
  game.aiming = null;
  if (announcement) statusEl.textContent = announcement;
}

// ---- run flow ---------------------------------------------------------------

function startRun(seed = game.seed) {
  game.seed = seed;
  game.run = newRun(seed);
  game.battle = null;
  game.log = [];
  game.overlay = null;
  game.picker = null;
  setScreen('map', 'The star chart. Choose your first room.');
  sfx.bell();
}

function enterNode(id) {
  const run = game.run;
  const node = run.map.nodes.get(id);
  if (!node) return;
  run.at = id;
  run.visited.add(id);
  run.floor = node.floor;
  game.peekMap = false;
  if (node.kind === 'battle' || node.kind === 'elite' || node.kind === 'boss') {
    const pack = node.kind === 'boss' ? bossPack()
      : node.kind === 'elite' ? rollElite(run.rng)
      : rollPack(run.rng, node.floor);
    beginBattle(pack, node.kind);
  } else if (node.kind === 'shop') {
    game.shop = makeShop();
    setScreen('shop', 'The Brass Emporium.');
    sfx.coin();
  } else if (node.kind === 'rest') {
    setScreen('rest', 'A quiet landing. Rest or study.');
  } else if (node.kind === 'event') {
    game.event = { def: run.rng.pick(EVENTS), result: null };
    setScreen('event', game.event.def.title);
    sfx.bell();
  }
}

function beginBattle(pack, kind) {
  game.battle = createBattle(game.run, pack, kind);
  game.log = [kind === 'boss' ? 'The Ninth Astronomer turns from his telescope.'
    : kind === 'elite' ? 'An elite keeper bars the stairs.'
    : 'Keepers stir in the dark.'];
  game.floaters = [];
  game.pendingEnd = null;
  setScreen('battle', `Battle. ${game.battle.enemies.map((e) => e.name).join(', ')}.`);
  if (kind === 'boss') {
    game.banner = { text: 'THE NINTH ASTRONOMER', until: performance.now() + 1900, from: performance.now(), color: '#ff9db0' };
    sfx.bell();
  }
  processEvents();
}

function makeShop() {
  const run = game.run;
  const offers = rollRewardCards(run.rng, run.floor + 2, 4).map((entry) => {
    const base = { common: 48, uncommon: 78, rare: 145 }[CARDS[entry.id].rarity];
    return { entry, price: base + run.rng.int(-7, 12), sold: false };
  });
  return {
    cards: offers,
    relic: rollRelic(run.rng, run.relics),
    relicPrice: 155,
    removePrice: 75, removed: false, ate: false,
  };
}

function leaveRoom() {
  game.event = null;
  game.shop = null;
  setScreen('map', 'Back to the star chart.');
}

// ---- battle glue --------------------------------------------------------------

function floater(x, y, text, color, size = 30) {
  game.floaters.push({ x, y, text, color, size, t0: performance.now() });
}

function processEvents() {
  if (!game.battle) return;
  const battle = game.battle;
  for (const ev of drainEvents(battle)) {
    const at = ev.who === 'player' ? playerPos()
      : typeof ev.who === 'number' ? enemyPos(ev.who, battle.enemies.length)
      : null;
    switch (ev.type) {
      case 'play': {
        sfx.card();
        game.playerLungeUntil = performance.now() + 300;
        game.log.push(`You play ${cardName(ev.card)}.`);
        break;
      }
      case 'damage': {
        if (!at) break;
        const y = at.y - 190;
        if (ev.amount > 0) {
          floater(at.x + (Math.random() * 36 - 18), y, `-${ev.amount}`,
            ev.poison ? '#9be15d' : ev.who === 'player' ? '#ff8a9a' : '#ffd76e',
            ev.amount >= 14 ? 40 : 30);
          burst(game, at.x, at.y - 110,
            ev.poison ? '#9be15d' : '#ffb347', ev.amount >= 14 ? 26 : 15);
          if (ev.who === 'player') {
            game.playerFlash = 1;
            game.shakeUntil = performance.now() + 320;
            sfx.hurt();
          } else sfx.hit(ev.amount >= 14);
        } else if (ev.blocked > 0) {
          floater(at.x, y, 'Blocked', '#b8f4ff', 22);
          sfx.block();
        }
        break;
      }
      case 'block':
        if (at) floater(at.x, at.y - 215, `Block +${ev.amount}`, '#b8f4ff', 23);
        sfx.block();
        break;
      case 'heal':
        if (at) floater(at.x, at.y - 205, `+${ev.amount} HP`, '#9be15d', 25);
        break;
      case 'status':
        if (at) floater(at.x, at.y - 238, ev.label, '#c9b8ff', 21);
        break;
      case 'die':
        if (at) {
          burst(game, at.x, at.y - 110, '#f2d492', 34, 260);
          floater(at.x, at.y - 190, 'Slain', '#f2d492', 28);
        }
        sfx.die();
        break;
      case 'power': sfx.power(); break;
      case 'draw': sfx.draw(); break;
      case 'denied':
        floater(W / 2, 470, 'Not enough Energy', '#ff9db0', 24);
        break;
      case 'enemyAct':
        game.log.push(`${battle.enemies[ev.who].name}: ${ev.label}.`);
        break;
      case 'veil':
        game.banner = { text: "THE WIDOW'S VEIL HOLDS", until: performance.now() + 1700, from: performance.now(), color: '#c9b8ff' };
        sfx.bell();
        break;
      case 'victory':
        game.pendingEnd = { won: true, at: performance.now() + 1050 };
        break;
      case 'defeat':
        game.pendingEnd = { won: false, at: performance.now() + 1300 };
        break;
      default: break;
    }
  }
  if (game.log.length > 30) game.log = game.log.slice(-30);
}

function finishBattle(won) {
  const run = game.run;
  const kind = game.battle.kind;
  game.battle = null;
  game.aiming = null;
  if (!won) {
    setScreen('gameover', 'The chart goes dark.');
    sfx.lose();
    return;
  }
  if (kind === 'boss') {
    setScreen('victory', 'The ninth star burns again.');
    sfx.win();
    return;
  }
  if (kind === 'elite') run.elitesSlain++;
  if (hasRelic(run, 'lantern_of_dawn')) {
    run.hp = Math.min(run.maxHp, run.hp + 3);
  }
  const gold = battleGold(run, kind);
  run.gold += gold;
  const relic = kind === 'elite' ? rollRelic(run.rng, run.relics) : null;
  if (relic) gainRelic(run, relic);
  game.reward = {
    title: kind === 'elite' ? 'The Elite Falls' : 'Victory',
    subtitle: kind === 'elite'
      ? 'Brass and starlight spill from the wreckage.'
      : 'The keepers scatter into dust and loose change.',
    gold, relic,
    cards: rollRewardCards(run.rng, run.floor, 3),
    after: 'map',
  };
  setScreen('reward', 'Victory. Choose a card.');
  sfx.coin();
}

function tryPlayCard(index) {
  const battle = game.battle;
  if (!battle || battle.phase !== 'player') return;
  const entry = battle.hand[index];
  if (!entry) return;
  const def = cardDef(entry);
  if (!canPlay(battle, index)) {
    floater(W / 2, 470, 'Not enough Energy', '#ff9db0', 24);
    return;
  }
  const living = battle.enemies.filter((e) => e.alive).length;
  if (needsTarget(def) && living > 1) {
    game.aiming = game.aiming === index ? null : index;
    sfx.hover();
    return;
  }
  game.aiming = null;
  if (playCard(battle, game.run, index, undefined)) processEvents();
}

function tryTarget(index) {
  const battle = game.battle;
  if (game.aiming === null || !battle) return;
  const handIndex = game.aiming;
  game.aiming = null;
  if (playCard(battle, game.run, handIndex, index)) processEvents();
}

function tryEndTurn() {
  const battle = game.battle;
  if (!battle || battle.phase !== 'player' || game.pendingEnd) return;
  game.aiming = null;
  endTurn(battle, game.run);
  processEvents();
  game.enemyTimer = performance.now() + 620;
  sfx.turn();
}

// ---- choices outside battle ---------------------------------------------------

function openPicker(picker) {
  game.picker = picker;
  game.overlay = 'picker';
}

function eventApi() {
  const run = game.run;
  return {
    hurt(n) { run.hp = Math.max(1, run.hp - n); },
    heal(n) { run.hp = Math.min(run.maxHp, run.hp + n); },
    giveRelic() {
      const id = rollRelic(run.rng, run.relics);
      if (id) gainRelic(run, id);
      return id;
    },
    removeRandomCard() {
      if (run.deck.length > 5) run.deck.splice(run.rng.int(0, run.deck.length - 1), 1);
    },
    upgradeRandomCard() {
      const plain = run.deck.filter((c) => !c.up);
      if (plain.length) run.rng.pick(plain).up = true;
    },
    addRareCard() {
      const rares = Object.keys(CARDS).filter((id) => CARDS[id].rarity === 'rare');
      run.deck.push({ id: run.rng.pick(rares), up: false });
    },
  };
}

const actions = {
  startRun() { startRun(); },
  restart() { startRun(Math.floor(Math.random() * 900000 + 100000)); },
  howTo() { game.showHelp = true; },
  closeHelp() { game.showHelp = false; },
  enterNode(id) { enterNode(id); },
  playCard(index) { tryPlayCard(index); },
  targetEnemy(index) { tryTarget(index); },
  endTurn() { tryEndTurn(); },
  takeCard(i) {
    const entry = game.reward.cards[i];
    if (entry) {
      game.run.deck.push(entry);
      game.log.push(`${cardName(entry)} joins your deck.`);
    }
    game.reward = null;
    setScreen('map', 'Back to the star chart.');
    sfx.card();
  },
  skipReward() {
    game.reward = null;
    setScreen('map', 'Back to the star chart.');
  },
  buyCard(i) {
    const offer = game.shop.cards[i];
    if (!offer || offer.sold || game.run.gold < offer.price) return;
    game.run.gold -= offer.price;
    offer.sold = true;
    game.run.deck.push(offer.entry);
    sfx.coin();
  },
  buyService(key) {
    const shop = game.shop;
    const run = game.run;
    if (key === 'relic' && shop.relic && run.gold >= shop.relicPrice) {
      run.gold -= shop.relicPrice;
      gainRelic(run, shop.relic);
      floater(W / 2, 500, RELICS[shop.relic].name, '#f2d492', 27);
      shop.relic = null;
      sfx.power();
    } else if (key === 'remove' && !shop.removed && run.gold >= shop.removePrice) {
      openPicker({
        title: 'Remove a Card',
        hint: `The shopkeeper burns it for ${shop.removePrice} gold. Choose wisely.`,
        canPick: () => run.deck.length > 5,
        onPick(index) {
          run.gold -= shop.removePrice;
          shop.removed = true;
          run.deck.splice(index, 1);
          sfx.die();
        },
      });
    } else if (key === 'meal' && !shop.ate && run.gold >= 45) {
      run.gold -= 45;
      shop.ate = true;
      run.hp = Math.min(run.maxHp, run.hp + 18);
      floater(W / 2, 500, '+18 HP', '#9be15d', 27);
      sfx.coin();
    }
  },
  leaveRoom() { leaveRoom(); },
  restHeal() {
    const run = game.run;
    run.hp = Math.min(run.maxHp, run.hp + Math.round(run.maxHp * 0.4));
    sfx.power();
    leaveRoom();
  },
  restUpgrade() {
    openPicker({
      title: 'Study by Firelight',
      hint: 'Choose a card to upgrade for the rest of the climb.',
      canPick: (entry) => !entry.up,
      onPick(index) {
        game.run.deck[index].up = true;
        sfx.power();
        leaveRoom();
      },
    });
  },
  eventChoice(i) {
    const choice = game.event.def.choices[i];
    game.event.result = choice.apply(game.run, game.run.rng, eventApi());
    if (game.run.hp <= 0) game.run.hp = 1;
    sfx.bell();
  },
  openDeck() {
    if (game.run) game.overlay = game.overlay === 'deck' ? null : 'deck';
  },
  openMap() {
    if (!game.run) return;
    if (game.screen === 'map') return;
    game.peekMap = !game.peekMap;
    game.overlay = game.peekMap ? 'map' : null;
  },
  closeOverlay() {
    game.overlay = null;
    game.picker = null;
    game.peekMap = false;
  },
  pickCard(index) {
    const picker = game.picker;
    game.overlay = null;
    game.picker = null;
    if (picker) picker.onPick(index);
  },
  toggleMute() {
    game.muted = toggleMute();
  },
};

// ---- input --------------------------------------------------------------------

function toGameCoords(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) / rect.width * W,
    y: (event.clientY - rect.top) / rect.height * H,
  };
}

canvas.addEventListener('pointermove', (event) => {
  game.mouse = toGameCoords(event);
});

canvas.addEventListener('pointerdown', (event) => {
  unlockAudio();
  game.mouse = toGameCoords(event);
  if (event.button === 2) {
    game.aiming = null;
    return;
  }
  // Buttons registered last frame, topmost (last drawn) first.
  for (let i = game.buttons.length - 1; i >= 0; i--) {
    const b = game.buttons[i];
    const m = game.mouse;
    if (m.x >= b.x && m.x <= b.x + b.w && m.y >= b.y && m.y <= b.y + b.h) {
      const fn = actions[b.action];
      if (fn) fn(b.data);
      return;
    }
  }
  if (game.aiming !== null) game.aiming = null;
});

canvas.addEventListener('contextmenu', (event) => event.preventDefault());

window.addEventListener('keydown', (event) => {
  unlockAudio();
  const key = event.key.toLowerCase();
  if (key === 'escape') {
    if (game.overlay) actions.closeOverlay();
    else if (game.showHelp) game.showHelp = false;
    else game.aiming = null;
    return;
  }
  if (game.screen === 'title' && (key === 'enter' || key === ' ')) {
    if (!game.showHelp) startRun();
    return;
  }
  if ((game.screen === 'victory' || game.screen === 'gameover') && key === 'r') {
    actions.restart();
    return;
  }
  if (!game.run) return;
  if (key === 'd') { actions.openDeck(); return; }
  if (key === 'm') { actions.openMap(); return; }
  if (game.overlay) return;
  if (game.screen !== 'battle') return;
  if (/^[1-9]$/.test(key)) tryPlayCard(Number(key) - 1);
  else if (key === 'e' || key === ' ') {
    event.preventDefault();
    tryEndTurn();
  }
});

function fitCanvas() {
  const scale = Math.min(window.innerWidth / W, window.innerHeight / H);
  canvas.style.width = `${Math.floor(W * scale)}px`;
  canvas.style.height = `${Math.floor(H * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

// ---- frame loop -----------------------------------------------------------------

function update(now) {
  ambientTick(now);
  const battle = game.battle;
  if (battle && battle.phase === 'enemy' && !game.pendingEnd && now >= game.enemyTimer) {
    stepEnemy(battle, game.run);
    processEvents();
    game.enemyTimer = now + 780;
  }
  if (game.pendingEnd && now >= game.pendingEnd.at) {
    const { won } = game.pendingEnd;
    game.pendingEnd = null;
    finishBattle(won);
  }
}

function draw(now) {
  game.buttons = [];
  game.tooltip = null;
  switch (game.screen) {
    case 'title': drawTitle(ctx, game, now); break;
    case 'map': drawMap(ctx, game, now); break;
    case 'battle': drawBattle(ctx, game, now); break;
    case 'reward': drawReward(ctx, game, now); break;
    case 'shop': drawShop(ctx, game, now); break;
    case 'rest': drawRest(ctx, game, now); break;
    case 'event': drawEvent(ctx, game, now); break;
    case 'victory': drawEnd(ctx, game, now, true); break;
    case 'gameover': drawEnd(ctx, game, now, false); break;
    default: drawTitle(ctx, game, now);
  }
  if (game.overlay === 'deck' || game.overlay === 'picker') {
    game.buttons = [];
    drawDeckOverlay(ctx, game, now);
  } else if (game.overlay === 'map') {
    game.buttons = [];
    drawMap(ctx, game, now);
    game.buttons = game.buttons.filter((b) => b.action === 'openDeck' || b.action === 'toggleMute');
  }
  drawTooltip(ctx, game);
  // Floaters also live outside battle (shop, events).
  if (game.screen !== 'battle' && game.floaters.length) {
    game.floaters = game.floaters.filter((f) => now - f.t0 < 1150);
    for (const f of game.floaters) {
      const age = (now - f.t0) / 1150;
      ctx.save();
      ctx.globalAlpha = age < 0.7 ? 1 : 1 - (age - 0.7) / 0.3;
      ctx.font = `800 ${f.size}px Georgia, serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = 'rgba(0,0,0,.85)';
      ctx.shadowBlur = 6;
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y - age * 60);
      ctx.restore();
    }
  }
}

function frame(now) {
  update(now);
  draw(now);
  requestAnimationFrame(frame);
}

// Screenshot scenes and the test hook: a handle for automated playtests
// to read state and drive the same actions a player would.
const shot = params.get('shot');
if (shot) setupShot(game, shot, game.seed);
window.observatory = {
  game,
  startRun, enterNode, tryPlayCard, tryTarget, tryEndTurn,
  summary() {
    const run = game.run;
    const battle = game.battle;
    return {
      screen: game.screen,
      hp: run?.hp, maxHp: run?.maxHp, gold: run?.gold,
      deck: run?.deck.length, floor: run?.floor, at: run?.at,
      hand: battle?.hand.map((c) => cardName(c)),
      energy: battle?.energy, phase: battle?.phase,
      enemies: battle?.enemies.map((e) => ({ name: e.name, hp: e.hp, alive: e.alive })),
      aiming: game.aiming,
    };
  },
};

requestAnimationFrame(frame);
