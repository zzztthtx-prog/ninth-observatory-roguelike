// Relics: brass instruments and keepsakes that bend the run's rules.
// Effects are read by state.js / battle.js through hasRelic().

export const RELICS = {
  brass_astrolabe: { name: 'Brass Astrolabe', icon: 'astrolabe',
    text: 'Start each combat with 2 extra Energy.' },
  lantern_of_dawn: { name: 'Lantern of Dawn', icon: 'lantern',
    text: 'Heal 3 HP after each combat.' },
  meteor_shard: { name: 'Meteor Shard', icon: 'shard',
    text: 'Start each combat with 1 Strength.' },
  velvet_chart: { name: 'Velvet Chart', icon: 'chart',
    text: 'Draw 2 extra cards on the first turn of combat.' },
  coin_of_the_ninth: { name: 'Coin of the Ninth', icon: 'coin',
    text: 'Gain 40% more gold from combat.' },
  starfruit: { name: 'Starfruit', icon: 'fruit',
    text: 'Raise max HP by 12 and heal 12. (On pickup.)' },
  eclipse_lens: { name: 'Eclipse Lens', icon: 'lens',
    text: 'Vulnerable enemies take 25% extra damage from you.' },
  pocket_orrery: { name: 'Pocket Orrery', icon: 'orrery',
    text: 'Every 3rd turn, gain 1 extra Energy.' },
  iron_bookmark: { name: 'Iron Bookmark', icon: 'bookmark',
    text: 'Half your Block carries into the next turn.' },
  widow_veil: { name: "Widow's Veil", icon: 'veil',
    text: 'The first time you would die, survive at 1 HP instead.' },
};

export function rollRelic(rng, owned) {
  const pool = Object.keys(RELICS).filter((id) => !owned.includes(id));
  return pool.length ? rng.pick(pool) : null;
}
