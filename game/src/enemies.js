// The observatory's keepers. Each enemy is a small intent machine: a list
// of moves it cycles through with seeded jitter, always telegraphed above
// its head so the player can plan the turn around it.
//
// Move fields: dmg / hits (attack), block, str (self buff), weak / vuln /
// poison (applied to the player), heal (self), thorns (stance), label.

export const ENEMIES = {
  cinder_imp: {
    name: 'Cinder Imp', hp: [27, 34], art: 'imp', scale: 0.92,
    moves: [
      { kind: 'attack', dmg: 6, label: 'Ember Scratch' },
      { kind: 'attack', dmg: 4, weak: 1, label: 'Ash in the Eyes' },
      { kind: 'buff', str: 2, label: 'Stoke the Coals' },
      { kind: 'attack', dmg: 8, label: 'Cinder Lunge' },
    ],
  },
  husk_moth: {
    name: 'Husk Moth', hp: [23, 29], art: 'moth', scale: 0.95,
    moves: [
      { kind: 'attack', dmg: 3, hits: 2, label: 'Wingbeat' },
      { kind: 'attack', dmg: 5, poison: 2, label: 'Dust Sting' },
      { kind: 'block', block: 8, label: 'Folded Wings' },
    ],
  },
  brass_sentinel: {
    name: 'Brass Sentinel', hp: [36, 44], art: 'sentinel', scale: 1.08,
    moves: [
      { kind: 'attack', dmg: 9, label: 'Halberd Sweep' },
      { kind: 'block', block: 11, str: 1, label: 'Wind the Gears' },
      { kind: 'attack', dmg: 12, label: 'Overhead Toll' },
    ],
  },
  void_jelly: {
    name: 'Void Jelly', hp: [30, 37], art: 'jelly', scale: 1.0,
    moves: [
      { kind: 'attack', dmg: 7, vuln: 1, label: 'Stinging Drift' },
      { kind: 'block', block: 9, heal: 4, label: 'Drink the Dark' },
      { kind: 'attack', dmg: 5, hits: 2, label: 'Twin Tendrils' },
    ],
  },
  thorn_revenant: {
    name: 'Thorn Revenant', hp: [32, 39], art: 'revenant', scale: 1.05,
    moves: [
      { kind: 'attack', dmg: 8, label: 'Briar Slash' },
      { kind: 'block', block: 7, thorns: 3, label: 'Thorn Stance' },
      { kind: 'attack', dmg: 4, hits: 3, label: 'Thicket of Knives' },
    ],
  },
  starved_oracle: {
    name: 'Starved Oracle', hp: [28, 34], art: 'oracle', scale: 1.0,
    moves: [
      { kind: 'debuff', weak: 2, vuln: 1, label: 'A Hollow Prophecy' },
      { kind: 'attack', dmg: 10, label: 'Bone Astrolabe' },
      { kind: 'attack', dmg: 6, poison: 3, label: 'Bitter Incense' },
    ],
  },
  // ---- elites -------------------------------------------------------------
  mirror_warden: {
    name: 'Mirror Warden', hp: [68, 76], art: 'warden', scale: 1.22, elite: true,
    moves: [
      { kind: 'attack', dmg: 11, label: 'Reflected Edge' },
      { kind: 'block', block: 16, thorns: 4, label: 'Polished Guard' },
      { kind: 'attack', dmg: 7, hits: 2, vuln: 1, label: 'Shatterpoint' },
      { kind: 'buff', str: 2, label: 'Study Your Face' },
    ],
  },
  gilded_chimera: {
    name: 'Gilded Chimera', hp: [74, 84], art: 'chimera', scale: 1.28, elite: true,
    moves: [
      { kind: 'attack', dmg: 5, hits: 3, label: 'Three Maws' },
      { kind: 'buff', str: 3, label: 'Gilded Roar' },
      { kind: 'attack', dmg: 17, label: 'Serpent Tail' },
      { kind: 'block', block: 12, label: 'Folded Gold' },
    ],
  },
  // ---- the boss ------------------------------------------------------------
  ninth_astronomer: {
    name: 'The Ninth Astronomer', hp: [96, 96], art: 'astronomer', scale: 1.55, boss: true,
    moves: [
      { kind: 'attack', dmg: 11, vuln: 1, label: 'Chart Your End' },
      { kind: 'block', block: 14, str: 1, label: 'Align the Orrery' },
      { kind: 'attack', dmg: 7, hits: 2, label: 'Twin Comets' },
      { kind: 'debuff', weak: 2, poison: 3, label: 'Blot the Stars' },
      { kind: 'attack', dmg: 16, label: 'ECLIPSE' },
    ],
  },
  orbit_sentry: {
    name: 'Orbit Sentry', hp: [20, 24], art: 'sentry', scale: 0.8,
    moves: [
      { kind: 'attack', dmg: 5, label: 'Orbital Strike' },
      { kind: 'block', block: 8, label: 'Perihelion' },
    ],
  },
};

// Which packs guard which floors. Later floors draw from harder tables.
const PACKS = [
  [['cinder_imp'], ['husk_moth'], ['cinder_imp', 'husk_moth']],
  [['brass_sentinel'], ['void_jelly'], ['cinder_imp', 'cinder_imp'], ['husk_moth', 'husk_moth']],
  [['thorn_revenant'], ['starved_oracle'], ['void_jelly', 'husk_moth'], ['brass_sentinel', 'cinder_imp']],
  [['thorn_revenant', 'starved_oracle'], ['void_jelly', 'void_jelly'], ['brass_sentinel', 'husk_moth'], ['thorn_revenant', 'cinder_imp']],
];

export function rollPack(rng, floor) {
  const tier = Math.min(PACKS.length - 1, Math.floor(floor / 2));
  return rng.pick(PACKS[tier]).slice();
}

export function rollElite(rng) {
  return [rng.pick(['mirror_warden', 'gilded_chimera'])];
}

export function bossPack() {
  return ['orbit_sentry', 'ninth_astronomer', 'orbit_sentry'];
}
