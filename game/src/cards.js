// The card pool. Every card is a constellation the cartographer can call
// down: attacks are falling stars, skills are charts and wards, powers are
// instruments that stay lit for the whole fight.
//
// Effect fields battle.js understands:
//   dmg / hits / all / pierce / random   damage shape
//   block / draw / energy / heal         resources
//   vuln / weak / poison                 status applied to the target
//   selfVuln / loseHp                    prices paid
//   str / thorns                         self buffs for this fight
//   power: { str, draw, blockEachTurn, energyEachTurn, thorns }
//   exhaust / retain                     keyword flags
// `up` holds the upgraded overrides; name gains a "+" when upgraded.

export const RARITY = {
  starter: { label: 'Starter', frame: '#8d93b8', glow: 'rgba(141,147,184,.55)' },
  common:  { label: 'Common',  frame: '#b9c4d6', glow: 'rgba(185,196,214,.5)' },
  uncommon:{ label: 'Uncommon',frame: '#4fd8c4', glow: 'rgba(79,216,196,.55)' },
  rare:    { label: 'Rare',    frame: '#f2c14e', glow: 'rgba(242,193,78,.6)' },
};

export const CARDS = {
  // ---- starter deck -------------------------------------------------------
  starlight_jab: { name: 'Starlight Jab', cost: 1, type: 'attack', rarity: 'starter',
    hue: 45, dmg: 7, up: { dmg: 10 } },
  aegis_chart: { name: 'Aegis Chart', cost: 1, type: 'skill', rarity: 'starter',
    hue: 210, block: 6, up: { block: 9 } },
  first_light: { name: 'First Light', cost: 1, type: 'attack', rarity: 'starter',
    hue: 38, dmg: 8, draw: 1, up: { dmg: 11 } },
  patient_orbit: { name: 'Patient Orbit', cost: 1, type: 'skill', rarity: 'starter',
    hue: 265, block: 4, draw: 1, up: { block: 7 } },

  // ---- commons ------------------------------------------------------------
  comet_tail: { name: 'Comet Tail', cost: 1, type: 'attack', rarity: 'common',
    hue: 195, dmg: 4, hits: 2, up: { dmg: 5 } },
  iron_meridian: { name: 'Iron Meridian', cost: 1, type: 'skill', rarity: 'common',
    hue: 220, block: 8, up: { block: 11 } },
  flicker_step: { name: 'Flicker Step', cost: 0, type: 'skill', rarity: 'common',
    hue: 170, block: 4, up: { block: 6 } },
  ember_brand: { name: 'Ember Brand', cost: 1, type: 'attack', rarity: 'common',
    hue: 18, dmg: 7, vuln: 1, up: { dmg: 9, vuln: 2 } },
  needle_rain: { name: 'Needle Rain', cost: 1, type: 'attack', rarity: 'common',
    hue: 200, dmg: 4, all: true, up: { dmg: 6 } },
  guarded_study: { name: 'Guarded Study', cost: 1, type: 'skill', rarity: 'common',
    hue: 250, block: 6, draw: 1, up: { block: 9 } },
  siphon_star: { name: 'Siphon Star', cost: 1, type: 'attack', rarity: 'common',
    hue: 320, dmg: 5, heal: 2, up: { dmg: 7, heal: 3 } },
  dim_the_lamps: { name: 'Dim the Lamps', cost: 1, type: 'skill', rarity: 'common',
    hue: 280, weak: 2, up: { weak: 3 } },
  weighted_sky: { name: 'Weighted Sky', cost: 2, type: 'attack', rarity: 'common',
    hue: 230, dmg: 13, up: { dmg: 17 } },
  lantern_ward: { name: 'Lantern Ward', cost: 1, type: 'skill', rarity: 'common',
    hue: 42, block: 5, thorns: 2, up: { block: 7, thorns: 3 } },
  chart_the_wound: { name: 'Chart the Wound', cost: 0, type: 'skill', rarity: 'common',
    hue: 350, loseHp: 2, draw: 2, up: { loseHp: 1 } },
  twin_sparks: { name: 'Twin Sparks', cost: 0, type: 'attack', rarity: 'common',
    hue: 30, dmg: 3, hits: 2, up: { dmg: 4 } },

  // ---- uncommons ----------------------------------------------------------
  gravity_well: { name: 'Gravity Well', cost: 2, type: 'attack', rarity: 'uncommon',
    hue: 270, dmg: 10, all: true, weak: 1, up: { dmg: 13 } },
  polaris_guard: { name: 'Polaris Guard', cost: 2, type: 'skill', rarity: 'uncommon',
    hue: 205, block: 14, retain: true, up: { block: 18 } },
  star_rot: { name: 'Star Rot', cost: 1, type: 'skill', rarity: 'uncommon',
    hue: 130, poison: 5, up: { poison: 7 } },
  twin_eclipse: { name: 'Twin Eclipse', cost: 2, type: 'attack', rarity: 'uncommon',
    hue: 255, dmg: 9, hits: 2, up: { dmg: 12 } },
  rite_of_dawn: { name: 'Rite of Dawn', cost: 1, type: 'power', rarity: 'uncommon',
    hue: 36, power: { str: 2 }, up: { power: { str: 3 } } },
  orrery_engine: { name: 'Orrery Engine', cost: 2, type: 'power', rarity: 'uncommon',
    hue: 48, power: { draw: 1 }, up: { cost: 1 } },
  mirror_plate: { name: 'Mirror Plate', cost: 1, type: 'power', rarity: 'uncommon',
    hue: 190, power: { thorns: 3 }, up: { power: { thorns: 5 } } },
  meteor_call: { name: 'Meteor Call', cost: 2, type: 'attack', rarity: 'uncommon',
    hue: 24, dmg: 7, hits: 3, random: true, up: { dmg: 9 } },
  celestial_lance: { name: 'Celestial Lance', cost: 2, type: 'attack', rarity: 'uncommon',
    hue: 52, dmg: 16, pierce: true, up: { dmg: 21 } },
  benediction: { name: 'Benediction', cost: 1, type: 'skill', rarity: 'uncommon',
    hue: 90, heal: 7, exhaust: true, up: { heal: 11 } },
  void_grasp: { name: 'Void Grasp', cost: 1, type: 'attack', rarity: 'uncommon',
    hue: 290, dmg: 6, weak: 2, up: { dmg: 8, weak: 3 } },
  astral_armor: { name: 'Astral Armor', cost: 2, type: 'power', rarity: 'uncommon',
    hue: 215, power: { blockEachTurn: 4 }, up: { power: { blockEachTurn: 6 } } },
  lyra_unbound: { name: 'Lyra Unbound', cost: 0, type: 'skill', rarity: 'uncommon',
    hue: 310, energy: 2, exhaust: true, up: { energy: 3 } },
  shatter_the_sky: { name: 'Shatter the Sky', cost: 1, type: 'attack', rarity: 'uncommon',
    hue: 185, dmgFromBlock: true, up: { dmgBonus: 6 } },
};

// ---- rares (appended to the same pool) ------------------------------------
Object.assign(CARDS, {
  supernova: { name: 'Supernova', cost: 3, type: 'attack', rarity: 'rare',
    hue: 14, dmg: 22, all: true, exhaust: true, up: { dmg: 28 } },
  event_horizon: { name: 'Event Horizon', cost: 2, type: 'power', rarity: 'rare',
    hue: 275, power: { energyEachTurn: 1 }, up: { cost: 1 } },
  chrono_skip: { name: 'Chrono Skip', cost: 0, type: 'skill', rarity: 'rare',
    hue: 175, draw: 2, energy: 1, exhaust: true, up: { draw: 3 } },
  the_ninth_star: { name: 'The Ninth Star', cost: 2, type: 'attack', rarity: 'rare',
    hue: 46, dmg: 12, vuln: 2, weak: 1, draw: 1, up: { dmg: 16 } },
  constellation_choir: { name: 'Constellation Choir', cost: 2, type: 'power', rarity: 'rare',
    hue: 330, power: { str: 1, draw: 1, blockEachTurn: 3 }, up: { cost: 1 } },
  glass_comet: { name: 'Glass Comet', cost: 1, type: 'attack', rarity: 'rare',
    hue: 160, dmg: 14, selfVuln: 1, up: { dmg: 19 } },
  undying_lantern: { name: 'Undying Lantern', cost: 1, type: 'power', rarity: 'rare',
    hue: 40, power: { healEachTurn: 2 }, up: { power: { healEachTurn: 3 } } },
  aphelion: { name: 'Aphelion', cost: 2, type: 'skill', rarity: 'rare',
    hue: 240, block: 12, draw: 2, up: { block: 16 } },
});

export const STARTER_DECK = [
  'starlight_jab', 'starlight_jab', 'starlight_jab', 'starlight_jab',
  'aegis_chart', 'aegis_chart', 'aegis_chart', 'aegis_chart',
  'first_light', 'patient_orbit',
];

const REWARD_POOL = Object.keys(CARDS).filter((id) => CARDS[id].rarity !== 'starter');

// Resolve a deck entry { id, up } into the numbers battle.js should use.
export function cardDef(entry) {
  const base = CARDS[entry.id];
  if (!entry.up) return { ...base, id: entry.id, upgraded: false };
  const merged = { ...base, ...(base.up || {}), id: entry.id, upgraded: true };
  if (base.up && base.up.power) merged.power = { ...base.power, ...base.up.power };
  return merged;
}

export function cardName(entry) {
  const def = CARDS[entry.id];
  return def.name + (entry.up ? '+' : '');
}

export function needsTarget(def) {
  if (def.all || def.random) return false;
  return def.type === 'attack' || Boolean(def.vuln || def.weak || def.poison);
}

// Roll one reward offer: rarity odds climb with the floor you are on.
export function rollRewardCards(rng, floor, count = 3) {
  const rareChance = 0.04 + floor * 0.012;
  const uncommonChance = 0.34;
  const offered = [];
  let guard = 0;
  while (offered.length < count && guard++ < 200) {
    const roll = rng.next();
    const rarity = roll < rareChance ? 'rare'
      : roll < rareChance + uncommonChance ? 'uncommon' : 'common';
    const pool = REWARD_POOL.filter((id) => CARDS[id].rarity === rarity && !offered.includes(id));
    if (pool.length) offered.push(rng.pick(pool));
  }
  return offered.map((id) => ({ id, up: false }));
}

// Human-readable rules text, built from the same fields the engine reads,
// so a card can never promise something it does not do.
export function cardText(def) {
  const lines = [];
  if (def.dmgFromBlock) lines.push(`Deal damage equal to your Block${def.dmgBonus ? ` +${def.dmgBonus}` : ''}.`);
  else if (def.dmg) {
    let line = `Deal ${def.dmg} damage`;
    if (def.hits > 1) line += def.random ? ` ${def.hits} times to random enemies` : ` ${def.hits} times`;
    if (def.all) line += ' to ALL enemies';
    if (def.pierce) line += ', ignoring Block';
    lines.push(line + '.');
  }
  if (def.block) lines.push(`Gain ${def.block} Block.`);
  if (def.vuln) lines.push(`Apply ${def.vuln} Vulnerable${def.all ? ' to ALL' : ''}.`);
  if (def.weak) lines.push(`Apply ${def.weak} Weak${def.all ? ' to ALL' : ''}.`);
  if (def.poison) lines.push(`Apply ${def.poison} Star-rot.`);
  if (def.thorns) lines.push(`Gain ${def.thorns} Thorns.`);
  if (def.power) {
    const p = def.power;
    if (p.str) lines.push(`Gain ${p.str} Strength.`);
    if (p.draw) lines.push(`Draw ${p.draw} extra card each turn.`);
    if (p.blockEachTurn) lines.push(`Gain ${p.blockEachTurn} Block each turn.`);
    if (p.energyEachTurn) lines.push(`Gain ${p.energyEachTurn} Energy each turn.`);
    if (p.thorns) lines.push(`Gain ${p.thorns} Thorns.`);
    if (p.healEachTurn) lines.push(`Heal ${p.healEachTurn} HP each turn.`);
  }
  if (def.draw) lines.push(`Draw ${def.draw} card${def.draw > 1 ? 's' : ''}.`);
  if (def.energy) lines.push(`Gain ${def.energy} Energy.`);
  if (def.heal) lines.push(`Heal ${def.heal} HP.`);
  if (def.loseHp) lines.push(`Lose ${def.loseHp} HP.`);
  if (def.selfVuln) lines.push(`Gain ${def.selfVuln} Vulnerable.`);
  if (def.retain) lines.push('Retain.');
  if (def.exhaust) lines.push('Exhaust.');
  return lines.join(' ');
}
