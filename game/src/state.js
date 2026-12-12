// Run state and the star chart: a branching map of rooms that climbs
// nine floors to the Astronomer's dome. Pure data — rendering lives in
// render.js, combat in battle.js.

import { makeRng } from './rng.js';
import { STARTER_DECK } from './cards.js';

export const FLOORS = 9; // rows 0..7 of rooms, row 8 is the boss dome

export const NODE_KINDS = {
  battle: { label: 'Battle', glyph: 'sword' },
  elite:  { label: 'Elite', glyph: 'skull' },
  rest:   { label: 'Rest', glyph: 'moon' },
  shop:   { label: 'Shop', glyph: 'coin' },
  event:  { label: 'Event', glyph: 'star' },
  boss:   { label: 'The Ninth Astronomer', glyph: 'eye' },
};

export function newRun(seed) {
  const rng = makeRng(seed);
  const run = {
    seed,
    rng,
    hp: 80, maxHp: 80, gold: 99,
    deck: STARTER_DECK.map((id) => ({ id, up: false })),
    relics: [],
    map: generateMap(rng),
    at: null,          // node id the player stands on
    visited: new Set(),
    floor: 0,
    kills: 0, elitesSlain: 0, cardsPlayed: 0, turnsTaken: 0,
    startedAt: Date.now(),
  };
  return run;
}

export function hasRelic(run, id) { return run.relics.includes(id); }

export function gainRelic(run, id) {
  if (!id || run.relics.includes(id)) return;
  run.relics.push(id);
  if (id === 'starfruit') { run.maxHp += 12; run.hp = Math.min(run.maxHp, run.hp + 12); }
}

// Lay out the chart: each floor holds 3-4 rooms in staggered columns,
// wired to the floor above so several distinct roads reach the dome.
function generateMap(rng) {
  const rows = [];
  for (let floor = 0; floor < FLOORS - 1; floor++) {
    const count = floor === 0 ? 3 : rng.int(3, 4);
    const row = [];
    for (let i = 0; i < count; i++) {
      row.push({
        id: `${floor}-${i}`, floor, col: i,
        kind: pickKind(rng, floor),
        next: [], x: 0, y: 0, // x/y filled by layoutMap
      });
    }
    rows.push(row);
  }
  // The floor below the dome always offers a breather.
  rows[FLOORS - 2][rng.int(0, rows[FLOORS - 2].length - 1)].kind = 'rest';
  rows.push([{ id: 'boss', floor: FLOORS - 1, col: 0, kind: 'boss', next: [], x: 0, y: 0 }]);

  for (let floor = 0; floor < rows.length - 1; floor++) {
    const here = rows[floor];
    const above = rows[floor + 1];
    for (const node of here) {
      const targets = new Set();
      const nearest = nearestColumns(node, here.length, above.length);
      targets.add(nearest[0]);
      if (nearest[1] !== undefined && rng.chance(0.55)) targets.add(nearest[1]);
      node.next = [...targets].map((i) => above[i].id);
    }
    // No orphan rooms: anything unreachable from below gets a road in.
    for (const up of above) {
      if (!here.some((n) => n.next.includes(up.id))) {
        const donor = here.reduce((best, n) =>
          Math.abs(columnOf(n, here.length) - columnOf(up, above.length)) <
          Math.abs(columnOf(best, here.length) - columnOf(up, above.length)) ? n : best);
        donor.next.push(up.id);
      }
    }
  }
  const nodes = new Map();
  for (const row of rows) for (const node of row) nodes.set(node.id, node);
  return { rows, nodes };
}

function columnOf(node, rowLength) {
  return rowLength === 1 ? 0.5 : node.col / (rowLength - 1);
}

function nearestColumns(node, hereLength, aboveLength) {
  const mine = columnOf(node, hereLength);
  return Array.from({ length: aboveLength }, (_, i) => i)
    .sort((a, b) => Math.abs(columnOf({ col: a }, aboveLength) - mine) -
                    Math.abs(columnOf({ col: b }, aboveLength) - mine));
}

function pickKind(rng, floor) {
  if (floor === 0) return 'battle';
  const table = [
    ['battle', 46],
    ['event', 16],
    ['rest', floor >= 2 ? 13 : 4],
    ['shop', floor >= 1 ? 11 : 0],
    ['elite', floor >= 2 && floor <= 6 ? 14 : 0],
  ];
  return rng.weighted(table);
}

// Rooms the player may enter next: the first floor at the start,
// afterwards whatever the current room's roads lead to.
export function reachableNodes(run) {
  if (!run.at) return run.map.rows[0];
  const here = run.map.nodes.get(run.at);
  return here.next.map((id) => run.map.nodes.get(id));
}

// ---- events ---------------------------------------------------------------
// Each choice is resolved by main.js against the run; `apply` returns the
// line of story shown afterwards.

export const EVENTS = [
  {
    id: 'weeping_telescope', title: 'The Weeping Telescope',
    body: 'A brass telescope weeps slow tears of starlight onto the floorboards. Through its lens, something looks back.',
    choices: [
      { label: 'Look through it', hint: 'Lose 6 HP, gain a relic',
        apply(run, rng, api) { api.hurt(6); const r = api.giveRelic(); return r ? 'It shows you the hour of your death. You pocket a keepsake and walk on, poorer in blood, richer in brass.' : 'It shows you an empty sky. Nothing more.'; } },
      { label: 'Wipe its lens and leave', hint: 'Heal 8 HP',
        apply(run, rng, api) { api.heal(8); return 'The weeping slows. Somewhere above, a gear turns kindly.'; } },
    ],
  },
  {
    id: 'gambling_ghosts', title: 'The Cartographers\' Ghosts',
    body: 'Three translucent mapmakers argue over a chart of a country that never existed. "Settle it," they beg. "Wager, if you dare."',
    choices: [
      { label: 'Wager 40 gold', hint: '50%: win 110 gold',
        apply(run, rng, api) {
          if (run.gold < 40) return 'You turn out your empty pockets. The ghosts sigh in three-part harmony.';
          run.gold -= 40;
          if (rng.chance(0.5)) { run.gold += 110; return 'Your road was the true one. The ghosts pay in coins cold as moonlight.'; }
          return 'Their country wins. It always existed, apparently. Your gold stays with them.';
        } },
      { label: 'Decline politely', hint: 'Nothing happens',
        apply() { return 'You bow and back away. The argument resumes, eternal and content.'; } },
    ],
  },
  {
    id: 'star_shrine', title: 'Shrine of the Ninth Star',
    body: 'Nine candles, eight lit. The ninth wick is a strip of your own shadow, waiting.',
    choices: [
      { label: 'Light it with a memory', hint: 'Remove a card from your deck',
        apply(run, rng, api) { api.removeRandomCard(); return 'The flame takes the memory cleanly. Your chart feels lighter.'; } },
      { label: 'Light it with blood', hint: 'Lose 8 HP, upgrade a random card',
        apply(run, rng, api) { api.hurt(8); api.upgradeRandomCard(); return 'The ninth candle flares gold. One of your constellations burns brighter now.'; } },
      { label: 'Leave it dark', hint: 'Gain 35 gold',
        apply(run) { run.gold += 35; return 'In the offering bowl, someone left coins for a braver soul. You take them.'; } },
    ],
  },
  {
    id: 'fallen_comet', title: 'A Fallen Comet',
    body: 'It crashed through the roof sometime last century and still smoulders in a crater of cracked tiles, humming a low note.',
    choices: [
      { label: 'Pry out its heart', hint: 'Lose 5 HP, add a rare card',
        apply(run, rng, api) { api.hurt(5); api.addRareCard(); return 'The heart is a constellation folded small. It unfolds into your deck, still warm.'; } },
      { label: 'Warm your hands', hint: 'Heal 10 HP',
        apply(run, rng, api) { api.heal(10); return 'You sit with the comet a while. It hums. You hum back. It helps.'; } },
    ],
  },
];
