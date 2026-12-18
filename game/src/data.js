// Lantern Ferry — tables. Four suits on a counter wheel, 48 illustrated
// cards, five named ferryman rivals who each own a suit and a toll rule,
// three lanes whose favour rotates, and twelve boons between crossings.

export const SUITS = [
  { id: 'bloom', name: 'Bloom', icon: '❀', color: '#3e9b4f', deep: '#1f5c33', pale: '#dff2cf', beats: 1, verb: 'drinks' },
  { id: 'tide',  name: 'Tide',  icon: '≈', color: '#2b7fb8', deep: '#174a73', pale: '#d3ecfa', beats: 2, verb: 'douses' },
  { id: 'ember', name: 'Ember', icon: '♨', color: '#e06426', deep: '#8a3410', pale: '#ffe3c2', beats: 3, verb: 'smokes out' },
  { id: 'sting', name: 'Sting', icon: '✦', color: '#8a4fb8', deep: '#4c2670', pale: '#ecd9fb', beats: 0, verb: 'pricks' },
];
// Bloom drinks Tide, Tide douses Ember, Ember smokes out Sting,
// Sting pricks Bloom. A countering card scores +2 in its lane.

export const ABILITIES = {
  plain:   { label: 'Steady',   text: 'No trick. Just weight.' },
  counter: { label: 'Predator', text: '+2 more when countering.' },
  pair:    { label: 'Kindred',  text: '+2 beside a suit-mate.' },
  anchor:  { label: 'Anchor',   text: '+3 when alone in a lane.' },
  surge:   { label: 'Surge',    text: '+1 per ally in the lane.' },
  shield:  { label: 'Bulwark',  text: 'Lane loss hurts 2 less.' },
  mend:    { label: 'Mender',   text: 'Heal 2 if this lane wins.' },
  toll:    { label: 'Toll-taker', text: '+1 toll if this lane wins.' },
};

// [name, value, ability, motif] — twelve per suit, 48 in all.
const RAW = [
  [ // Bloom
    ['Clover Page', 2, 'pair', 'clover'], ['Sprout Runner', 3, 'surge', 'sprout'],
    ['Pond Frog', 3, 'mend', 'frog'], ['Thicket Hare', 4, 'anchor', 'hare'],
    ['Moss Tortoise', 4, 'shield', 'tortoise'], ['Bee Keeper', 5, 'counter', 'keeper'],
    ['Orchard Warden', 5, 'pair', 'tree'], ['Rain Lily', 6, 'mend', 'lily'],
    ['Bramble Boar', 6, 'toll', 'boar'], ['Sunflower Giant', 7, 'anchor', 'sunflower'],
    ['Old Rootmother', 8, 'shield', 'root'], ['First Bloom', 9, 'counter', 'bloom'],
  ],
  [ // Tide
    ['Pebble Crab', 2, 'pair', 'crab'], ['Foam Sprite', 3, 'surge', 'foam'],
    ['Kelp Nurse', 3, 'mend', 'kelp'], ['Channel Eel', 4, 'counter', 'eel'],
    ['Harbour Seal', 4, 'shield', 'seal'], ['Ferryman’s Cat', 5, 'anchor', 'cat'],
    ['Salt Twins', 5, 'pair', 'twins'], ['Moon Jelly', 6, 'mend', 'jelly'],
    ['Breakwater Ox', 6, 'toll', 'ox'], ['Storm Heron', 7, 'counter', 'heron'],
    ['Drowned Bell', 8, 'shield', 'bell'], ['Mother Current', 9, 'surge', 'current'],
  ],
  [ // Ember
    ['Cinder Mouse', 2, 'surge', 'mouse'], ['Kiln Imp', 3, 'counter', 'imp'],
    ['Ash Sparrow', 3, 'pair', 'sparrow'], ['Coal Mule', 4, 'shield', 'mule'],
    ['Lantern Fox', 4, 'anchor', 'fox'], ['Spark Dancer', 5, 'surge', 'dancer'],
    ['Forge Twins', 5, 'pair', 'twins'], ['Ember Medic', 6, 'mend', 'medic'],
    ['Smelter Boar', 6, 'toll', 'boar'], ['Wildfire Mare', 7, 'counter', 'mare'],
    ['Kiln Heart', 8, 'anchor', 'heart'], ['Last Coal King', 9, 'toll', 'king'],
  ],
  [ // Sting
    ['Thorn Sprite', 2, 'counter', 'sprite'], ['Nettle Twins', 3, 'pair', 'twins'],
    ['Wasp Scout', 3, 'surge', 'wasp'], ['Briar Hedgehog', 4, 'shield', 'hedgehog'],
    ['Vesper Moth', 4, 'mend', 'moth'], ['Hornet Herald', 5, 'counter', 'hornet'],
    ['Poison Gardener', 5, 'toll', 'gardener'], ['Glass Scorpion', 6, 'anchor', 'scorpion'],
    ['Thistle Knight', 6, 'pair', 'knight'], ['Queen of Nettles', 7, 'mend', 'queen'],
    ['Silent Stinger', 8, 'counter', 'stinger'], ['Night Thorn', 9, 'anchor', 'thorn'],
  ],
];

export const CARDS = [];
RAW.forEach((suitCards, suit) => {
  suitCards.forEach(([name, value, ability, motif], i) => {
    CARDS.push({
      id: suit * 12 + i, suit, name, value, ability, motif,
      cost: Math.max(1, Math.ceil(value / 3)),
    });
  });
});

export const LANES = [
  { name: 'Clover Rise', place: 'the grassy bank', baseFavour: 0 },
  { name: 'Salt Steps', place: 'the stone jetty', baseFavour: 1 },
  { name: 'Kiln Deck', place: 'the warm planks', baseFavour: 2 },
];
// Each round one lane's favour swings to Sting, in turn, so no suit
// owns its home lane for the whole crossing.

// Five rivals. Each owns a suit, a toll rule that bends scoring, a
// portrait, and a way of reading the player's previous round.
export const RIVALS = [
  {
    name: 'Mireille Brisk', title: 'Ferrymistress of Clover Rise', suit: 0,
    life: 26, commit: 3, skin: '#f2c49b', hair: '#5a3a1e', hat: 'straw', coat: '#3e9b4f',
    rule: 'CLOVER TOLL — her Bloom cards score +1.',
    taunt: '“Mind the clover, dear. It minds you back.”',
    readStyle: 'gentle',
  },
  {
    name: 'Tomas Salt', title: 'Keeper of the Salt Steps', suit: 1,
    life: 28, commit: 4, skin: '#c98d5f', hair: '#22252b', hat: 'cap', coat: '#2b7fb8',
    rule: 'SALT MENDING — a lane his Tide wins heals him 1.',
    taunt: '“The river pays its debts. Slowly.”',
    readStyle: 'patient',
  },
  {
    name: 'Asha Kiln', title: 'Stoker of the Kiln Deck', suit: 2,
    life: 30, commit: 4, skin: '#8a5a3b', hair: '#16100c', hat: 'band', coat: '#e06426',
    rule: 'KILN HEAT — a lane her Ember wins deals +1 toll.',
    taunt: '“Feed the kiln or feed the river. Choose.”',
    readStyle: 'aggressive',
  },
  {
    name: 'Vesper Thorn', title: 'Warden of the Night Hedge', suit: 3,
    life: 32, commit: 4, skin: '#e8b48f', hair: '#4c2670', hat: 'hood', coat: '#8a4fb8',
    rule: 'THORN READ — her counters score +3, not +2.',
    taunt: '“I saw your last hand before you played it.”',
    readStyle: 'reader',
  },
  {
    name: 'Captain Nocturne', title: 'Master of the Last Ferry', suit: -1,
    life: 36, commit: 5, skin: '#d9a066', hair: '#e8e4da', hat: 'captain', coat: '#243447',
    rule: 'LAST FERRY — she counters your two most-played suits, +1 in her heaviest lane.',
    taunt: '“Everyone crosses. Not everyone arrives.”',
    readStyle: 'oracle',
  },
];

export const BOONS = [
  { id: 'hull', name: 'Reinforced Hull', text: '+5 max life, heal 5 now.', icon: '⚓' },
  { id: 'bloom', name: 'Clover Charm', text: 'Your Bloom cards score +1.', icon: '❀' },
  { id: 'tide', name: 'Salt Charm', text: 'Your Tide cards score +1.', icon: '≈' },
  { id: 'ember', name: 'Kiln Charm', text: 'Your Ember cards score +1.', icon: '♨' },
  { id: 'sting', name: 'Thorn Charm', text: 'Your Sting cards score +1.', icon: '✦' },
  { id: 'predator', name: 'Predator’s Eye', text: 'Your counters score +1 more.', icon: '◎' },
  { id: 'lantern', name: 'Second Lantern', text: 'Draw to 8 cards each round.', icon: '✺' },
  { id: 'purse', name: 'Ferryman’s Purse', text: '+1 toll budget each round.', icon: '●' },
  { id: 'bulwark', name: 'Oak Bulwark', text: 'Every lane loss hurts 1 less.', icon: '▦' },
  { id: 'tollbell', name: 'Toll Bell', text: 'Every lane you win deals +1.', icon: '♪' },
  { id: 'mending', name: 'Mending Song', text: 'Heal 1 after every round.', icon: '♥' },
  { id: 'anchor', name: 'Iron Anchor', text: 'Your Anchor cards score +2 more.', icon: '⚓' },
];

export const TOTALS = {
  cards: CARDS.length, rivals: RIVALS.length, lanes: LANES.length,
  boons: BOONS.length, suits: SUITS.length,
  abilities: Object.keys(ABILITIES).length,
};
