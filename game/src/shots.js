// Deterministic showcase scenes for screenshots (?shot=battle|map|reward|boss).
// Each builds a real mid-run state through the same code paths as play —
// the same map generator, battle engine and reward rolls — then poses it
// at its most readable moment. Nothing here is reachable in normal play.

import { newRun, gainRelic } from './state.js';
import { createBattle } from './battle.js';
import { enemyPos } from './battle-view.js';

function seasonedRun(seed, floor) {
  const run = newRun(seed);
  run.floor = floor;
  run.hp = 54;
  run.gold = 168;
  const extras = [
    'comet_tail', 'ember_brand', 'gravity_well', 'rite_of_dawn',
    'star_rot', 'guarded_study', 'meteor_call', 'polaris_guard',
  ];
  for (const id of extras.slice(0, 3 + floor)) run.deck.push({ id, up: id === 'ember_brand' });
  gainRelic(run, 'brass_astrolabe');
  gainRelic(run, 'lantern_of_dawn');
  if (floor >= 5) gainRelic(run, 'eclipse_lens');
  return run;
}

function poseBattle(game, pack, kind, handIds, aimAt) {
  game.battle = createBattle(game.run, pack, kind);
  const battle = game.battle;
  battle.hand = handIds.map((id) => ({ id, up: id === 'ember_brand' }));
  battle.energy = 3;
  battle.playerBlock = 9;
  battle.turn = 3;
  game.screen = 'battle';
  game.aiming = aimAt;
  const target = enemyPos(1, battle.enemies.length);
  game.mouse = aimAt === null ? { x: 811, y: 700 } : { x: target.x, y: target.y - 130 };
  const now = performance.now();
  game.floaters.push(
    { x: target.x - 104, y: target.y - 196, text: '-14', color: '#ffd76e', t0: now + 380, size: 36 },
    { x: 232, y: 352, text: 'Block +9', color: '#b8f4ff', t0: now + 180, size: 24 },
  );
  game.log = ['Ember Brand+ strikes for 14.', 'Vulnerable applied.', 'Turn 3 — the keepers watch.'];
}

export function setupShot(game, name, seed) {
  game.floaters = [];
  game.particles = [];
  if (name === 'battle') {
    game.run = seasonedRun(seed, 4);
    poseBattle(game, ['brass_sentinel', 'void_jelly', 'cinder_imp'], 'battle',
      ['ember_brand', 'aegis_chart', 'comet_tail', 'star_rot', 'gravity_well', 'flicker_step'], null);
    game.battle.enemies[1].status.vuln = 2;
    game.battle.enemies[0].hp -= 13;
    game.battle.enemies[1].hp -= 14;
  } else if (name === 'map') {
    game.run = seasonedRun(seed, 3);
    const run = game.run;
    // Walk a real road up the chart so the travelled path lights up.
    let node = run.map.rows[0][1];
    run.visited.add(node.id);
    for (let i = 0; i < 3; i++) {
      node = run.map.nodes.get(node.next[0]);
      run.visited.add(node.id);
    }
    run.at = node.id;
    run.floor = node.floor;
    game.mouse = { x: 640, y: 762 };
    game.screen = 'map';
  } else if (name === 'reward') {
    game.run = seasonedRun(seed, 5);
    game.reward = {
      title: 'The Elite Falls',
      subtitle: 'Brass and starlight spill from the wreckage.',
      gold: 58,
      relic: 'eclipse_lens',
      cards: [
        { id: 'supernova', up: false },
        { id: 'orrery_engine', up: false },
        { id: 'needle_rain', up: false },
      ],
      after: 'map',
    };
    game.screen = 'reward';
  } else if (name === 'boss') {
    game.run = seasonedRun(seed, 8);
    game.run.hp = 41;
    poseBattle(game, ['orbit_sentry', 'ninth_astronomer', 'orbit_sentry'], 'boss',
      ['the_ninth_star', 'polaris_guard', 'twin_eclipse', 'lyra_unbound', 'aegis_chart', 'meteor_call'], 0);
    const boss = game.battle.enemies[1];
    boss.hp = 74;
    boss.intent = boss.def.moves[4]; // ECLIPSE, telegraphed
    boss.status.str = 2;
    game.battle.enemies[0].hp = 17;
    game.log = ['The Astronomer aligns the orrery.', 'Something vast is coming.', 'Turn 3 — hold the line.'];
    game.banner = { text: 'ECLIPSE INCOMING', until: performance.now() + 3000, from: performance.now(), color: '#ff9db0' };
  } else {
    game.screen = 'title';
  }
}
