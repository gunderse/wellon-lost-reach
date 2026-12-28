// The Lost Reach: the game's rules, with no drawing or page code, so tests can run it in Node.
// Milestone 1 (graybox): a map, the keep, fields, cottages, granaries and woodcutters' camps,
// one Wellon year of seasons, settlers, food, crowns, timber and the year's end.
// Milestone 5: titles, Ouldeon's scenes and the three roads to victory (all names and lines drafts).
// Milestone 2: stone, counting-houses, a market, upkeep and wear, feasts. Milestone 3: quarters and
// the heroes who settle them. Milestone 4: the Wither, Auger raids, the Processed, and bands.
// Quarter names, bonuses, every hero line, band names and threat numbers are drafts for Eric.

export const VERSION = '0.29.0';
export const SAVE_KEY = 'lr-save';

// The Wellon year as the game counts it, from planting to the end of winter. Month names are
// canon (the bible's calendar); starting the game year at Seedfall is a game choice.
export const MONTHS = ['Seedfall', 'Greenrise', 'Longlight', 'Highsun', 'Goldturn', 'Reaping',
  'Ashfall', 'Graymarch', 'Ironmonth', 'Stillmarch', 'Deepcold', 'Thawrise'];
export const SEASONS = ['spring', 'spring', 'spring', 'summer', 'summer', 'summer',
  'autumn', 'autumn', 'autumn', 'winter', 'winter', 'winter'];
export const DAYS_PER_MONTH = 28; // four weeks, each ending on a Restday
export const DAYS_PER_YEAR = DAYS_PER_MONTH * MONTHS.length;
export const HARVEST_MONTHS = [5, 6]; // Reaping and Ashfall
export const EARLY_MONTHS = [2, 3, 4]; // Longlight to Goldturn: early crops, a fifth of a harvest each week
export const EARLY_SHARE = 0.2;
export const WINTER_MONTHS = [9, 10, 11];
export const SPEEDS = [1, 2, 3, 5, 10];
export const DAY_SECONDS = 6; // real seconds per day at 1x: a year is about 34 minutes

export const MAP_W = 30;
export const MAP_H = 22;

export const TAX = {
  low: { name: 'Low', perHead: 0.3, mood: 14, blurb: 'Folk are glad of it and come more readily.' },
  fair: { name: 'Fair', perHead: 0.6, mood: 0, blurb: 'The usual tithe.' },
  high: { name: 'High', perHead: 1.0, mood: -18, blurb: 'Fills the chest; folk grumble and some leave.' },
};

// Building levels. cost is paid to build or reach that level; days is how long the work takes.
export const BUILDINGS = {
  keep: {
    name: 'The keep', on: [], size: 2,
    levels: [{ name: 'The keep', beds: 12, store: 500, jobs: 0 }],
    blurb: 'Your seat. Holds a little grain and houses the first folk.',
  },
  field: {
    name: 'Field', on: ['grass'],
    blurb: 'Grows grain: early crops in summer, then the full harvest in Reaping and Ashfall.',
    levels: [
      { name: 'Field', cost: { crowns: 15, timber: 0 }, days: 4, jobs: 3, grain: 46 },
      { name: 'Farm', cost: { crowns: 60, timber: 20 }, days: 8, jobs: 5, grain: 88, upkeep: 1 },
      { name: 'Great farm', cost: { crowns: 150, timber: 45, stone: 25 }, days: 12, jobs: 7, grain: 140, upkeep: 2 },
    ],
  },
  cottage: {
    name: 'Cottage', on: ['grass', 'hill'],
    blurb: 'Beds for settlers. Nobody stays without a roof.',
    levels: [
      { name: 'Cottage', cost: { crowns: 20, timber: 15 }, days: 6, beds: 6 },
      { name: 'House', cost: { crowns: 45, timber: 30, stone: 10 }, days: 9, beds: 10, upkeep: 1 },
      { name: 'Longhouse', cost: { crowns: 100, timber: 60, stone: 35 }, days: 14, beds: 16, upkeep: 2 },
    ],
  },
  granary: {
    name: 'Granary', on: ['grass', 'hill'],
    blurb: 'Holds grain. Whatever the stores cannot hold rots.',
    levels: [
      { name: 'Granary', cost: { crowns: 30, timber: 25 }, days: 7, jobs: 1, store: 350 },
      { name: 'Great granary', cost: { crowns: 80, timber: 50, stone: 20 }, days: 10, jobs: 2, store: 800, upkeep: 1 },
      { name: 'Tithe barn', cost: { crowns: 160, timber: 90, stone: 50 }, days: 14, jobs: 3, store: 1500, upkeep: 2 },
    ],
  },
  woodcut: {
    name: "Woodcutters' camp", on: ['grass', 'hill'], near: 'forest',
    blurb: 'Fells timber from the forest beside it. Slow in winter.',
    levels: [
      { name: "Woodcutters' camp", cost: { crowns: 20, timber: 0 }, days: 4, jobs: 3, timber: 9 },
      { name: 'Sawpit', cost: { crowns: 55, timber: 15 }, days: 8, jobs: 4, timber: 16, upkeep: 1 },
      { name: 'Timber yard', cost: { crowns: 120, timber: 35, stone: 15 }, days: 12, jobs: 5, timber: 24, upkeep: 2 },
    ],
  },
  quarry: {
    name: 'Quarry', on: ['grass', 'hill'], near: 'rock',
    blurb: 'Cuts stone from the rock beside it, for the bigger upgrades. Slow in winter.',
    levels: [
      { name: 'Quarry', cost: { crowns: 30, timber: 10 }, days: 5, jobs: 3, stone: 6 },
      { name: 'Deep quarry', cost: { crowns: 70, timber: 25 }, days: 9, jobs: 4, stone: 11, upkeep: 1 },
      { name: 'Stoneworks', cost: { crowns: 150, timber: 50, stone: 20 }, days: 13, jobs: 5, stone: 17, upkeep: 2 },
    ],
  },
  counting: {
    name: 'Counting-house', on: ['grass', 'hill'],
    blurb: 'Keeps the Reach\u2019s crowns. Tithe past what the chests hold is lost.',
    levels: [
      { name: 'Counting-house', cost: { crowns: 40, timber: 30 }, days: 6, jobs: 1, chest: 800, upkeep: 1 },
      { name: 'Treasury', cost: { crowns: 90, timber: 40, stone: 20 }, days: 10, jobs: 2, chest: 2000, upkeep: 1 },
      { name: 'Strongroom', cost: { crowns: 200, timber: 60, stone: 60 }, days: 14, jobs: 2, chest: 5000, upkeep: 2 },
    ],
  },
  market: {
    name: 'Market', on: ['grass'], unique: true,
    blurb: 'Traders bring more tithe and gladder folk. One market serves the whole Reach.',
    levels: [
      { name: 'Market', cost: { crowns: 60, timber: 40 }, days: 7, jobs: 2, trade: 0.2, mood: 3, upkeep: 1 },
      { name: 'Market hall', cost: { crowns: 120, timber: 60, stone: 20 }, days: 11, jobs: 3, trade: 0.4, mood: 5, upkeep: 2 },
      { name: 'Great market', cost: { crowns: 240, timber: 90, stone: 50 }, days: 15, jobs: 4, trade: 0.6, mood: 7, upkeep: 3 },
    ],
  },
  mine: {
    name: 'Mine', on: ['hill'],
    blurb: 'Digs iron ore out of the hills. The forge-yard needs ore for iron and steel gear.',
    levels: [
      { name: 'Mine', cost: { crowns: 40, timber: 25 }, days: 6, jobs: 3, ore: 4 },
      { name: 'Deep mine', cost: { crowns: 90, timber: 40, stone: 20 }, days: 10, jobs: 4, ore: 8, upkeep: 1 },
      { name: 'Great mine', cost: { crowns: 180, timber: 60, stone: 50 }, days: 14, jobs: 5, ore: 13, upkeep: 2 },
    ],
  },
  fishery: {
    name: 'Fisher\u2019s hut', on: ['grass', 'hill'], near: 'water',
    blurb: 'Brings fish to the granaries every week of the year, half as much in winter. Best on the sea.',
    levels: [
      { name: 'Fisher\u2019s hut', cost: { crowns: 25, timber: 20 }, days: 5, jobs: 2, fish: 6 },
      { name: 'Smokehouse', cost: { crowns: 70, timber: 35 }, days: 9, jobs: 3, fish: 11, upkeep: 1 },
      { name: 'Fishing wharf', cost: { crowns: 150, timber: 60, stone: 25 }, days: 13, jobs: 4, fish: 17, upkeep: 2 },
    ],
  },
  // Milestone 16 (draft): flocks and herds on open grass. Milk and mutton for the granaries every week, and
  // wool that sells for crowns, twice as well with a market. Names and numbers are drafts.
  pasture: {
    name: 'Sheepfold', on: ['grass'],
    blurb: 'Sheep, then cows. Milk and mutton for the granaries every week, less in winter, and wool that sells for crowns, more with a market.',
    levels: [
      { name: 'Sheepfold', cost: { crowns: 30, timber: 20 }, days: 5, jobs: 2, milk: 4, wool: 3 },
      { name: 'Pasture', cost: { crowns: 70, timber: 30 }, days: 9, jobs: 3, milk: 7, wool: 5, upkeep: 1 },
      { name: 'Dairy farm', cost: { crowns: 140, timber: 50, stone: 20 }, days: 13, jobs: 4, milk: 11, wool: 7, upkeep: 2 },
    ],
  },
  // Milestone 19 (drafts): a training ground for each kind of band. Bands of that kind fight harder,
  // train faster at muster, and their folk learn their calling quicker while the band is at home.
  drill: {
    name: 'Drill yard', on: ['grass'], unique: true, train: 'foot', needs: { people: 20 },
    blurb: 'Where farmhands, woodcutters, quarrymen and smiths drill in line. Those bands fight harder and train faster.',
    levels: [
      { name: 'Drill yard', cost: { crowns: 50, timber: 30 }, days: 6, drill: 0.08, upkeep: 1 },
      { name: 'Training ground', cost: { crowns: 100, timber: 40, stone: 20 }, days: 10, drill: 0.16, upkeep: 2 },
      { name: 'Barracks yard', cost: { crowns: 180, timber: 60, stone: 50 }, days: 14, drill: 0.25, upkeep: 3 },
    ],
  },
  butts: {
    name: 'Archery butts', on: ['grass'], unique: true, train: 'bow', needs: { people: 20, any: ['lodge'] },
    blurb: 'Straw targets and a long field. Hunters shoot straighter and train faster.',
    levels: [
      { name: 'Archery butts', cost: { crowns: 50, timber: 30 }, days: 6, drill: 0.08, upkeep: 1 },
      { name: 'Long butts', cost: { crowns: 100, timber: 40, stone: 10 }, days: 10, drill: 0.16, upkeep: 2 },
      { name: 'Archers\u2019 range', cost: { crowns: 180, timber: 60, stone: 30 }, days: 14, drill: 0.25, upkeep: 3 },
    ],
  },
  course: {
    name: 'Running course', on: ['grass'], unique: true, train: 'swift', needs: { people: 20, any: ['dock', 'roofs'] },
    blurb: 'Fences to vault and posts to dodge. Dockhands and scouts fight harder and train faster.',
    levels: [
      { name: 'Running course', cost: { crowns: 50, timber: 30 }, days: 6, drill: 0.08, upkeep: 1 },
      { name: 'Skirmish ground', cost: { crowns: 100, timber: 40, stone: 10 }, days: 10, drill: 0.16, upkeep: 2 },
      { name: 'Outriders\u2019 field', cost: { crowns: 180, timber: 60, stone: 30 }, days: 14, drill: 0.25, upkeep: 3 },
    ],
  },
  staffs: {
    name: 'Staff yard', on: ['grass'], unique: true, train: 'ward', needs: { people: 20, any: ['keepers'] },
    blurb: 'The Keepers teach the staff and the bandage. Wardens fight harder and train faster.',
    levels: [
      { name: 'Staff yard', cost: { crowns: 50, timber: 30 }, days: 6, drill: 0.08, upkeep: 1 },
      { name: 'Wardens\u2019 green', cost: { crowns: 100, timber: 40, stone: 10 }, days: 10, drill: 0.16, upkeep: 2 },
      { name: 'Wardens\u2019 cloister', cost: { crowns: 180, timber: 60, stone: 40 }, days: 14, drill: 0.25, upkeep: 3 },
    ],
  },
  // Milestone 21 (drafts): defenses. Walls stop wolves and wanderers until they batter a way through;
  // stakes slow and hurt anything on foot; archers' posts shoot whatever comes in range, flyers too.
  wall: {
    name: 'Palisade', on: ['grass', 'hill'], defense: 'wall',
    blurb: 'Wolves and gray wanderers can\u2019t climb it: they go round, or batter it down. Augers fly over. Bands fight harder beside a wall.',
    levels: [
      { name: 'Palisade', cost: { crowns: 6, timber: 12 }, days: 2, hold: 60 },
      { name: 'Stone wall', cost: { crowns: 10, timber: 4, stone: 16 }, days: 3, hold: 140 },
      { name: 'Battlement', cost: { crowns: 16, stone: 26 }, days: 4, hold: 240 },
    ],
  },
  stakes: {
    name: 'Stakes', on: ['grass', 'hill'], defense: 'stakes',
    blurb: 'Sharpened stakes in the grass. Anything on foot that crosses them slows to half pace, and some fall.',
    levels: [
      { name: 'Stakes', cost: { crowns: 8, timber: 10 }, days: 1 },
    ],
  },
  archers: {
    name: 'Archers\u2019 post', on: ['grass', 'hill'], defense: 'archers', needs: { people: 20 },
    blurb: 'Bowmen high on a post shoot at any foe in range, flocks of Augers included.',
    levels: [
      { name: 'Archers\u2019 post', cost: { crowns: 40, timber: 40 }, days: 5, range: 3, shots: 1, upkeep: 1 },
      { name: 'Archers\u2019 tower', cost: { crowns: 80, timber: 30, stone: 40 }, days: 8, range: 3.5, shots: 2, upkeep: 1 },
      { name: 'Bowmen\u2019s tower', cost: { crowns: 150, timber: 30, stone: 80 }, days: 12, range: 4, shots: 3, upkeep: 2 },
    ],
  },
  well: {
    name: 'Well', on: ['grass', 'hill'],
    blurb: 'Water for a bucket line. Fires within four tiles of a well are caught early and put out.',
    levels: [
      { name: 'Well', cost: { crowns: 20, timber: 5, stone: 10 }, days: 3, jobs: 0 },
    ],
  },
  // Quarters: one of each, each settled by a hero. Names and bonuses are drafts.
  forge: {
    name: 'Forge-yard', on: ['grass', 'hill'], unique: true, quarter: true, hero: 'erwin',
    blurb: 'Erwin\u2019s smiths make tools for the whole Reach. Fields, woodcutters and quarries all bring in more.',
    levels: [
      { name: 'Forge-yard', cost: { crowns: 80, timber: 40, stone: 20 }, days: 8, jobs: 3, tools: 0.1, upkeep: 1 },
      { name: 'Smithy row', cost: { crowns: 140, timber: 60, stone: 40 }, days: 11, jobs: 4, tools: 0.15, upkeep: 2 },
      { name: 'Great forge', cost: { crowns: 260, timber: 90, stone: 80 }, days: 15, jobs: 5, tools: 0.25, upkeep: 3 },
    ],
  },
  dock: {
    name: 'Saltmere dock', on: ['grass', 'hill'], near: 'water', unique: true, quarter: true, hero: 'pike',
    blurb: 'Pike and Galley trade up and down the water. Crowns come in each Restday, fewer in winter.',
    levels: [
      { name: 'Saltmere dock', cost: { crowns: 90, timber: 60 }, days: 8, jobs: 3, sea: 7, upkeep: 1 },
      { name: 'Quay', cost: { crowns: 150, timber: 80, stone: 30 }, days: 11, jobs: 4, sea: 14, upkeep: 2 },
      { name: 'Harbor', cost: { crowns: 280, timber: 110, stone: 70 }, days: 15, jobs: 5, sea: 24, upkeep: 3 },
    ],
  },
  roofs: {
    name: 'Rooftops', on: ['grass', 'hill'], unique: true, quarter: true, hero: 'fox',
    blurb: 'The Fox\u2019s scouts keep watch from the roofs. The Reach can stretch further.',
    levels: [
      { name: 'Rooftops', cost: { crowns: 70, timber: 40, stone: 10 }, days: 7, jobs: 2, watch: 1, upkeep: 1 },
      { name: 'High rooftops', cost: { crowns: 130, timber: 60, stone: 30 }, days: 10, jobs: 3, watch: 1.5, upkeep: 2 },
      { name: 'Watch-roofs', cost: { crowns: 240, timber: 80, stone: 60 }, days: 14, jobs: 4, watch: 2, upkeep: 2 },
    ],
  },
  hall: {
    name: 'Minstrels\u2019 hall', on: ['grass', 'hill'], unique: true, quarter: true, hero: 'simonus',
    blurb: 'Simonus sings most nights. Folk are gladder, and word of the Reach brings settlers faster.',
    levels: [
      { name: 'Minstrels\u2019 hall', cost: { crowns: 80, timber: 50, stone: 10 }, days: 8, jobs: 2, song: 5, upkeep: 1 },
      { name: 'Great hall', cost: { crowns: 140, timber: 70, stone: 30 }, days: 11, jobs: 3, song: 8, upkeep: 2 },
      { name: 'Hall of songs', cost: { crowns: 250, timber: 90, stone: 60 }, days: 15, jobs: 4, song: 12, upkeep: 2 },
    ],
  },
  lodge: {
    name: 'Woodsmen\u2019s lodge', on: ['grass', 'hill'], near: 'forest', unique: true, quarter: true, hero: 'gideon',
    blurb: 'Gideon\u2019s woodsmen know the forest. Woodcutters bring in more timber, hunters bring game each Restday, and bands fight better among the trees.',
    levels: [
      { name: 'Woodsmen\u2019s lodge', cost: { crowns: 70, timber: 30, stone: 10 }, days: 7, jobs: 3, woods: 0.25, hunt: 8, forest: 0.25, upkeep: 1 },
      { name: 'Hunters\u2019 lodge', cost: { crowns: 130, timber: 50, stone: 25 }, days: 10, jobs: 4, woods: 0.4, hunt: 14, forest: 0.4, upkeep: 2 },
      { name: 'Greenwood hall', cost: { crowns: 240, timber: 80, stone: 50 }, days: 14, jobs: 5, woods: 0.6, hunt: 22, forest: 0.6, upkeep: 2 },
    ],
  },
  keepers: {
    name: 'Keepers\u2019 house', on: ['grass', 'hill'], unique: true, quarter: true, hero: 'gerren',
    blurb: 'Keeper Gerren and the Keepers tend the hurt. Bands heal faster, gray wanderers are brought back to themselves, and the Wither is held off a little.',
    levels: [
      { name: 'Keepers\u2019 house', cost: { crowns: 80, timber: 40, stone: 20 }, days: 8, jobs: 2, heal: 6, turn: 1, ward: 0.08, mood: 2, upkeep: 1 },
      { name: 'Keepers\u2019 hall', cost: { crowns: 140, timber: 60, stone: 40 }, days: 11, jobs: 3, heal: 10, turn: 1, ward: 0.13, mood: 3, upkeep: 2 },
      { name: 'House of mending', cost: { crowns: 250, timber: 80, stone: 70 }, days: 15, jobs: 4, heal: 16, turn: 1, ward: 0.2, mood: 4, upkeep: 2 },
    ],
  },
};
export const TRAIN_ORDER = ['drill', 'butts', 'course', 'staffs'];
export const DEFENSE_ORDER = ['wall', 'stakes', 'archers'];
export const DISCIPLINES = { foot: { name: 'Foot', callings: ['farmhands', 'woodcutters', 'quarrymen', 'smiths'], at: 'drill' }, bow: { name: 'Bow', callings: ['hunters'], at: 'butts' }, swift: { name: 'Swift', callings: ['dockhands', 'scouts'], at: 'course' }, ward: { name: 'Ward', callings: ['wardens'], at: 'staffs' } };
export const BUILD_ORDER = ['field', 'cottage', 'granary', 'woodcut', 'quarry', 'mine', 'fishery', 'pasture', 'well', 'counting', 'market'];
export const QUARTER_ORDER = ['forge', 'dock', 'roofs', 'hall', 'lodge', 'keepers'];
// The Reach has room for four quarters, so two of the six callings go without.
export const QUARTER_MAX = 4;
export const quartersSettled = (S) => QUARTER_ORDER.filter((k) => S.buildings.some((b) => b.kind === k)).length;
// What each quarter asks before it can be settled. All drafts.
export const QUARTER_NEEDS = { forge: { people: 20, has: ['woodcut', 'quarry'] }, dock: { people: 20, has: [] }, roofs: { people: 30, has: [] }, hall: { people: 25, has: ['market'] }, lodge: { people: 20, has: ['woodcut'] }, keepers: { people: 25, has: ['granary'] } };

// The heroes who come to settle a quarter. The heroes are canon; their lines here are drafts.
export const HEROES = {
  erwin: {
    name: 'Erwin', role: 'Smith of the forge-yard', quarter: 'forge',
    arrive: 'A Reach needs good iron before it needs anything else. Bring me timber and stone, and I\u2019ll give you tools that outlast us both.',
    up: ['More hands at the bellows. Your woodcutters will feel the difference by Restday.', 'Now the forge burns properly. Keep the coal coming and I\u2019ll keep the Reach in steel.'],
    say: ['Steel remembers how it was made. Make it with care.', 'Winter is for mending. Bring me every broken tool in the Reach.', 'A good hammer is worth three bad ones. I\u2019ve made sure yours are good.'],
  },
  pike: {
    name: 'Pike', role: 'Trader at Saltmere dock, with Galley', quarter: 'dock',
    arrive: 'The Wren\u2019s tied up and Galley\u2019s already haggling. Give us a season and there\u2019ll be crowns in your chest.',
    up: ['Bigger quay, bigger ships. Galley says I\u2019m to stop promising things. I\u2019ve ignored Galley for years.', 'Every captain on the water knows the Reach now. Some of them even trust me.'],
    say: ['Papers are only ink and confidence. I have plenty of both.', 'Galley counts the crowns. I count on Galley.', 'Trade is thin in the cold months. It always comes back with the thaw.'],
  },
  fox: {
    name: 'The Fox', role: 'Watcher on the rooftops', quarter: 'roofs',
    arrive: 'You won\u2019t see me often. That\u2019s rather the point. But I\u2019ll see everything that comes over your hills.',
    up: ['More eyes on the rooftops. Nothing crosses the Reach now without my hearing of it.', 'The whole Reach is my lookout now. Sleep well, Charter-holder.'],
    say: ['A locked door is only a question. I\u2019ve yet to meet one I couldn\u2019t answer.', 'The hills are quiet tonight. I don\u2019t trust quiet.', 'Your folk sleep better than they know. I\u2019d like to keep it that way.'],
  },
  simonus: {
    name: 'Simonus', role: 'Minstrel of the hall', quarter: 'hall',
    arrive: 'A hall with a hearth, and folk who want a song. I can\u2019t remember when I last asked for more than that.',
    up: ['The hall is fuller every night. Olen writes down every verse, though I can\u2019t think why.', 'They tell me the old songs bring things back to them. I only know I love to sing them.'],
    say: ['Every face here has a story. I\u2019d like to hear them all.', 'Olen says I sang the same song twice last night. I don\u2019t remember. It must have been a good one.', 'A song in winter is worth a cartload of firewood. Nearly.'],
  },
};
// Drafts, like the lines above.
HEROES.gideon = {
  name: 'Gideon', role: 'Woodsman of the lodge', quarter: 'lodge',
  arrive: 'Good timber, clean water and a forest that hasn\u2019t gone gray yet. I can work with that. My woodsmen will keep your fires lit.',
  up: ['More of my folk have come in from the trees. Your woodcutters will learn a thing or two.', 'The whole forest knows us now. If anything comes through it, we\u2019ll hear it first.'],
  say: ['Cut one tree, plant two. The forest remembers who treats it well.', 'There\u2019s deer on the east ridge again. That\u2019s a good sign.', 'Never fight in the open if the trees will have you.'],
};
HEROES.gerren = {
  name: 'Keeper Gerren', role: 'Keeper of the house', quarter: 'keepers',
  arrive: 'The Keepers go where folk are hurting, and the east is hurting. Give us a roof and a fire, and we\u2019ll do what we can.',
  up: ['More beds for the hurt, and more hands to tend them. Brother Anselm sends biscuits, which helps more than you\u2019d think.', 'The gray ones come to our door on their own now. They know they\u2019ll be welcome.'],
  say: ['Nobody the Wither takes is lost for good. Not while someone remembers their name.', 'Rest is a kind of medicine. Your bands should take more of it.', 'Patience mends most things. The rest takes patience and a good needle.'],
};
export const HERO_ORDER = ['erwin', 'pike', 'fox', 'simonus', 'gideon', 'gerren'];
export const KEEP_CHEST = 400;
// A feast at the keep: crowns and grain for each soul, gladder folk for four weeks, once a season.
export const FEAST = { crownsEach: 3, grainEach: 1, mood: 16, weeks: 4 };

// A small, seeded random number source so a map can be made again from its seed.
export function rng(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}
const hash2 = (x, y, seed) => {
  let h = (x * 374761393 + y * 668265263 + seed * 982451653) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
// Smooth value noise in 0..1.
function noise(x, y, seed) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const s = (t) => t * t * (3 - 2 * t);
  const a = hash2(xi, yi, seed), b = hash2(xi + 1, yi, seed), c = hash2(xi, yi + 1, seed), d = hash2(xi + 1, yi + 1, seed);
  const u = s(xf), v = s(yf);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const fbm = (x, y, seed) => (noise(x, y, seed) * 0.6 + noise(x * 2.1, y * 2.1, seed + 7) * 0.3 + noise(x * 4.3, y * 4.3, seed + 13) * 0.1);

// Three kinds of Reach to settle. Names, numbers and blurbs are drafts.
export const MAPS = {
  vale: { name: 'The Green Vale', blurb: 'Good grass, a river and woods close by. The gentlest start.', rock: 0.68, hill: 0.58, forest: 0.56, holds: 2, eyries: 2, wither: 1, coast: false, towers: 2 },
  ridge: { name: 'The High Ridge', blurb: 'Hills and rock all round. Little farmland, a quarter more ore and three old holds.', rock: 0.64, hill: 0.52, forest: 0.6, holds: 3, eyries: 2, wither: 0.8, coast: false, ore: 1.25, towers: 3 },
  shore: { name: 'The Gray Shore', blurb: 'The sea along the south. Docks trade a third more, but three Auger eyries.', rock: 0.7, hill: 0.6, forest: 0.56, holds: 2, eyries: 3, wither: 1.1, coast: true, sea: 1.3, towers: 2 },
};
export const MAP_ORDER = ['vale', 'ridge', 'shore'];
export const mapOf = (S) => MAPS[S.map] || MAPS.vale;

// Terrain: grass, forest, hill, water, rock. The keep sits a little west of the middle on open grass,
// with forest and hills within reach, and a river running roughly north to south in the east.
export function makeMap(seed, map = 'vale') {
  const M = MAPS[map] || MAPS.vale;
  const t = [];
  const keep = { x: Math.floor(MAP_W * 0.38), y: Math.floor(MAP_H * 0.45) };
  const riverX = MAP_W * 0.72 + (hash2(1, 2, seed) - 0.5) * 4;
  for (let y = 0; y < MAP_H; y++) {
    for (let x = 0; x < MAP_W; x++) {
      const e = fbm(x / 7, y / 7, seed); // height
      const f = fbm(x / 5 + 40, y / 5 + 40, seed + 3); // forest
      const r = riverX + Math.sin(y / 3.1 + seed) * 2.2;
      let k = 'grass';
      const sea = M.coast && y >= MAP_H - 3.2 + Math.sin(x / 2.7 + seed) * 1.1 + noise(x / 3, 1, seed + 17) * 0.8;
      if (sea || Math.abs(x - r) < 0.9) k = 'water';
      else if (e > M.rock) k = 'rock';
      else if (e > M.hill) k = 'hill';
      else if (f > M.forest) k = 'forest';
      else if (e < 0.24) k = 'water';
      t.push(k);
    }
  }
  // Clear the keep's ground and a ring of grass round it, and make sure a forest edge is near.
  const set = (x, y, k) => { if (x >= 0 && y >= 0 && x < MAP_W && y < MAP_H) t[y * MAP_W + x] = k; };
  for (let dy = -2; dy <= 3; dy++) for (let dx = -2; dx <= 3; dx++) set(keep.x + dx, keep.y + dy, 'grass');
  // On the ridge, a little farmland always lies just south and west of the keep.
  if (map === 'ridge') for (let dy = 3; dy <= 5; dy++) for (let dx = -4; dx <= 1; dx++) { const i = (keep.y + dy) * MAP_W + keep.x + dx; if (t[i] && t[i] !== 'water') set(keep.x + dx, keep.y + dy, 'grass'); }
  // There is always a hill or rock within reach for a quarry or a mine.
  let rocky = 0;
  for (let dy = -7; dy <= 7; dy++) for (let dx = -7; dx <= 7; dx++) { const k = t[(keep.y + dy) * MAP_W + keep.x + dx]; if (k === 'hill' || k === 'rock') rocky++; }
  if (rocky < 4) { set(keep.x + 5, keep.y - 4, 'rock'); set(keep.x + 6, keep.y - 4, 'hill'); set(keep.x + 5, keep.y - 5, 'hill'); }
  let woods = 0;
  for (let dy = -6; dy <= 6; dy++) for (let dx = -6; dx <= 6; dx++) {
    const x = keep.x + dx, y = keep.y + dy;
    if (x >= 0 && y >= 0 && x < MAP_W && y < MAP_H && t[y * MAP_W + x] === 'forest') woods++;
  }
  if (woods < 8) {
    for (let dy = -1; dy <= 2; dy++) for (let dx = 0; dx <= 2; dx++) set(keep.x - 6 + dx, keep.y - 3 + dy, 'forest');
  }
  // Bridges: one ford of grass across the river near the keep's row, so the east can be reached later.
  for (let x = 0; x < MAP_W; x++) if (t[keep.y * MAP_W + x] === 'water' && x > keep.x + 4) t[keep.y * MAP_W + x] = 'ford';
  return { tiles: t, keep };
}

export const tileAt = (S, x, y) => (x < 0 || y < 0 || x >= MAP_W || y >= MAP_H ? null : S.tiles[y * MAP_W + x]);

export function newGame({ seed = 1 + Math.floor(Math.random() * 1e6), map = 'vale' } = {}) {
  if (!MAPS[map]) map = 'vale';
  const { tiles, keep } = makeMap(seed, map);
  const S = {
    v: 1, version: VERSION, seed, map, tiles,
    year: 1, day: 0, // day 0..DAYS_PER_YEAR-1 of the game year
    dayFrac: 0,
    crowns: 160, timber: 70, grain: 430, stone: 0, ore: 0, feastWeeks: 0, feastSeason: -1,
    relics: [], tasks: {}, wear: {}, battles: [], star: null, starIron: 0, fairYear: 0, pedlarYear: 0, seedYear: 0, floodYear: 0, lord: newLord(LORD_NAMES[seed % LORD_NAMES.length]),
    heroes: {}, arrivals: [], heroSay: 0,
    bands: [], foes: [], eyries: [], holds: [], wither: [], raidIn: 0, unitId: 1,
    road: null, title: 0, scenes: [], life: freshLife(), won: false,
    people: 12, mood: 60, tax: 'fair',
    buildings: [], nextId: 1,
    phase: 'play', // 'play' | 'yearEnd' | 'lost'
    log: [], // recent happenings, newest last: { day, year, text, kind }
    yearStart: null, // what the year began with, for the year's end card
    starvedWeeks: 0,
    totals: freshTotals(),
    seen: {},
  };
  place(S, 'keep', keep.x, keep.y, 0, true);
  setupThreats(S);
  setupHolds(S);
  setupTowers(S);
  syncFolk(S);
  S.yearStart = yearMark(S);
  return S;
}

const yearMark = (S) => ({ people: S.people, grain: Math.round(S.grain), crowns: Math.round(S.crowns), timber: Math.round(S.timber), stone: Math.round(S.stone || 0), built: S.buildings.length });
export const freshTotals = () => ({ harvest: 0, timber: 0, stone: 0, taxes: 0, arrived: 0, left: 0, spoiled: 0, eaten: 0, upkeep: 0, unpaid: 0, spent: 0, overflow: 0, feasts: 0, sea: 0, raids: 0, turned: 0, stolen: 0, brought: 0, fell: 0, eyries: 0, wither: 0, holds: 0, hunt: 0 });

function place(S, kind, x, y, level, done) {
  const b = { id: S.nextId++, kind, x, y, level, cond: 100, work: done ? 0 : BUILDINGS[kind].levels[level].days, workTotal: done ? 0 : BUILDINGS[kind].levels[level].days };
  S.buildings.push(b);
  return b;
}

export const sizeOf = (kind) => BUILDINGS[kind].size || 1;
export function buildingAt(S, x, y) {
  for (const b of S.buildings) {
    const n = sizeOf(b.kind);
    if (x >= b.x && x < b.x + n && y >= b.y && y < b.y + n) return b;
  }
  return null;
}
export const keepOf = (S) => S.buildings.find((b) => b.kind === 'keep');
export const monthOf = (S) => Math.floor(S.day / DAYS_PER_MONTH);
export const dayOfMonth = (S) => (S.day % DAYS_PER_MONTH) + 1;
export const seasonOf = (S) => SEASONS[monthOf(S)];
export const isRestday = (d) => (d % 7) === 6;
export const dateText = (S) => `${MONTHS[monthOf(S)]}, day ${dayOfMonth(S)}`;

// The border of the Reach: tiles you may build on. It grows with your people.
export const reachRadius = (S) => Math.min(13, 5.5 + Math.floor(S.people / 10) * 0.75) + bonus(S, 'watch');
export function inReach(S, x, y) {
  const k = keepOf(S);
  const cx = k.x + 0.5, cy = k.y + 0.5;
  return Math.hypot(x - cx, y - cy) <= reachRadius(S);
}

const ready = (b) => b.work <= 0;
const lvl = (b) => BUILDINGS[b.kind].levels[b.level];
// A building under work at level n>0 keeps doing its old level's job until the work is done.
const working = (b) => (b.fire > 0 || b.flood > 0 ? null : ready(b) ? lvl(b) : b.level > 0 ? BUILDINGS[b.kind].levels[b.level - 1] : null);

export function beds(S) { let n = 0; for (const b of S.buildings) { const l = working(b); if (l && l.beds) n += l.beds; } return n; }
export function store(S) { let n = 0; for (const b of S.buildings) { const l = working(b); if (l && l.store) n += l.store; } return n; }
export function chest(S) { let n = KEEP_CHEST; for (const b of S.buildings) { const l = working(b); if (l && l.chest) n += Math.round(l.chest * kinOf(S, b)); } return n; }
// Worn buildings work at half; in disrepair, not at all.
// The best working level of a quarter's bonus (each quarter is unique), lessened when it is worn.
export function bonus(S, key) {
  let v = 0;
  for (const b of S.buildings) { const l = working(b); if (l && l[key]) v = Math.max(v, l[key] * fitness(b)); }
  return v;
}
export const tools = (S) => 1 + bonus(S, 'tools');
export const seaTrade = (S) => Math.round(bonus(S, 'sea') * (WINTER_MONTHS.includes(monthOf(S)) ? 0.5 : 1));
// Why a quarter can't be settled yet, beyond the usual reasons, or ''.
export function quarterNeeds(S, kind) {
  const n = QUARTER_NEEDS[kind];
  if (!n) return '';
  for (const h of n.has) if (!S.buildings.some((b) => b.kind === h && (b.work <= 0 || b.level > 0))) return `Needs a ${BUILDINGS[h].name.toLowerCase()} first.`;
  if (S.people < n.people) return `Needs ${n.people} folk in the Reach.`;
  return '';
}
// Neighbors (Eric's idea of 28 Dec; the pairs and amounts are drafts). A building works better beside the
// right neighbor: a field beside a granary loses less grain to the walk, a market beside cottages has customers.
// [neighbor kind, bonus for each one touching it, most that count]. Touching means sharing an edge or a corner.
export const KIN = {
  field: [['granary', 0.1, 1], ['pasture', 0.05, 1]],
  pasture: [['field', 0.05, 2]],
  market: [['cottage', 0.05, 4]],
  woodcut: [['lodge', 0.1, 1]],
  quarry: [['forge', 0.1, 1]],
  mine: [['forge', 0.1, 1]],
  fishery: [['dock', 0.1, 1]],
  counting: [['market', 0.1, 1]],
};
export const KIN_WHAT = { field: 'grain', pasture: 'milk and wool', market: 'trade', woodcut: 'timber', quarry: 'stone', mine: 'ore', fishery: 'fish', counting: 'room in the chest' };
function neighborsAt(S, kind, x, y, self) {
  const n = sizeOf(kind), seen = new Set(), out = [];
  for (let yy = y - 1; yy <= y + n; yy++) for (let xx = x - 1; xx <= x + n; xx++) {
    if (xx >= x && xx < x + n && yy >= y && yy < y + n) continue;
    const o = buildingAt(S, xx, yy); if (o && o !== self && !seen.has(o.id)) { seen.add(o.id); out.push(o); }
  }
  return out;
}
// The bonus a building of this kind would have at (x, y): its total and each neighbor kind's share.
export function kinAt(S, kind, x, y, self = null) {
  const rules = KIN[kind]; if (!rules) return { v: 0, parts: [] };
  const near = neighborsAt(S, kind, x, y, self).filter((o) => o.work <= 0);
  const parts = [];
  for (const [k, per, most] of rules) { const n = Math.min(most, near.filter((o) => o.kind === k).length); if (n) parts.push({ kind: k, n, v: per * n }); }
  return { v: parts.reduce((t, p) => t + p.v, 0), parts };
}
// Worked out once a day for each building: neighbors only change when something is built or pulled down.
const kinCache = { S: null, day: -1, n: -1, m: new Map() };
export function kinOf(S, b) {
  if (!KIN[b.kind]) return 1;
  if (kinCache.S !== S || kinCache.day !== S.day || kinCache.n !== S.buildings.length) { kinCache.S = S; kinCache.day = S.day; kinCache.n = S.buildings.length; kinCache.m.clear(); }
  let v = kinCache.m.get(b.id);
  if (v == null) { v = 1 + kinAt(S, b.kind, b.x, b.y, b).v; kinCache.m.set(b.id, v); }
  return v;
}
export const fitness = (b) => (b.cond >= 50 ? 1 : b.cond > 0 ? 0.5 : 0);
export function trade(S) { let t = 0, m = 0; for (const b of S.buildings) { const l = working(b); if (l && l.trade) { t = Math.max(t, l.trade * fitness(b) * kinOf(S, b)); m = Math.max(m, l.mood * fitness(b)); } } return { trade: t, mood: m }; }
export function upkeepDue(S) { let n = 0; for (const b of S.buildings) { const l = working(b); if (l && l.upkeep) n += l.upkeep; } return Math.round(n * (2 - lordGift(S, 'tithe'))); }
export function jobs(S) { let n = 0; for (const b of S.buildings) { const l = working(b); if (l && l.jobs) n += l.jobs; } return n; }
// Everyone works the buildings evenly when there are more jobs than folk.
export const bandMen = (S) => (S.bands || []).reduce((n, b) => n + b.men, 0);
export const workers = (S) => Math.max(0, S.people - bandMen(S) - ((S.folk || []).filter((p) => p.practise && !p.band).length));
export const staffing = (S) => { const j = jobs(S); return j === 0 ? 1 : Math.min(1, workers(S) / j); };
export const idle = (S) => Math.max(0, workers(S) - jobs(S));

export function nearKind(S, x, y, kind, r = 1) {
  for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if ((dx || dy) && tileAt(S, x + dx, y + dy) === kind) return true;
  return false;
}

// Why a kind can't go on a tile, or '' if it can.
export function whyNot(S, kind, x, y) {
  const def = BUILDINGS[kind];
  const t = tileAt(S, x, y);
  if (!t) return 'Off the map.';
  if (buildingAt(S, x, y) || towerAt(S, x, y)) return 'Something stands here already.';
  if (!inReach(S, x, y)) return 'Outside the Reach. It grows as more folk settle.';
  if (!def.on.includes(t)) return kind === 'field' ? 'Fields need open grass.' : def.on.length === 1 && def.on[0] === 'hill' ? 'Needs a hill.' : `Can't build on ${TERRAIN[t].name.toLowerCase()}.`;
  if (def.unique && S.buildings.some((b) => b.kind === kind)) return def.quarter ? `${HEROES[def.hero].name} has settled already.` : `The Reach already has a ${def.name.toLowerCase()}.`;
  if (def.quarter) {
    if (quartersSettled(S) >= QUARTER_MAX) return `The Reach has room for ${QUARTER_MAX} quarters.`;
    const q = quarterNeeds(S, kind); if (q) return q;
  }
  if (def.needs) {
    if (def.needs.people && S.people < def.needs.people) return `Needs ${def.needs.people} folk.`;
    if (def.needs.any && !S.buildings.some((b) => def.needs.any.includes(b.kind) && (b.work <= 0 || b.level > 0))) return `Needs ${def.needs.any.map((k) => 'a ' + BUILDINGS[k].name.toLowerCase()).join(' or ')}.`;
  }
  if (def.near && !nearKind(S, x, y, def.near, 1)) return def.near === 'rock' ? 'Needs rock beside it.' : def.near === 'water' ? 'Needs water beside it.' : 'Needs forest beside it.';
  return '';
}
export function canAfford(S, cost) { return S.crowns >= cost.crowns && S.timber >= (cost.timber || 0) && (S.stone || 0) >= (cost.stone || 0) && (S.ore || 0) >= (cost.ore || 0); }
function pay(S, c) { S.crowns -= c.crowns; S.timber -= c.timber || 0; S.stone -= c.stone || 0; S.ore = (S.ore || 0) - (c.ore || 0); S.totals.spent += c.crowns; }

export function build(S, kind, x, y) {
  if (S.phase !== 'play') return null;
  const why = whyNot(S, kind, x, y);
  const cost = BUILDINGS[kind].levels[0].cost;
  if (why || !canAfford(S, cost)) return null;
  pay(S, cost);
  return place(S, kind, x, y, 0, false);
}

export function upgradeCost(b) { const L = BUILDINGS[b.kind].levels[b.level + 1]; return L ? L.cost : null; }
export function upgrade(S, b) {
  if (S.phase !== 'play' || !ready(b)) return false;
  const c = upgradeCost(b);
  if (!c || !canAfford(S, c)) return false;
  pay(S, c);
  b.level++;
  b.work = b.workTotal = BUILDINGS[b.kind].levels[b.level].days;
  if (b.kind === 'wall') { b.hold = null; b.breached = false; }
  return true;
}

// Demolishing gives back a quarter of what the building's levels cost.
export function refundOf(b) {
  const L = BUILDINGS[b.kind].levels;
  let c = 0, t = 0, st = 0;
  for (let i = 0; i <= b.level; i++) { if (L[i].cost) { c += L[i].cost.crowns; t += L[i].cost.timber; st += L[i].cost.stone || 0; } }
  return { crowns: Math.floor(c / 4), timber: Math.floor(t / 4), stone: Math.floor(st / 4) };
}
export function demolish(S, b) {
  if (b.kind === 'keep' || S.phase !== 'play') return false;
  const r = refundOf(b);
  S.crowns += r.crowns; S.timber += r.timber; S.stone += r.stone;
  S.buildings = S.buildings.filter((o) => o !== b);
  if (BUILDINGS[b.kind].quarter && S.heroes[BUILDINGS[b.kind].hero]) { const h = BUILDINGS[b.kind].hero; delete S.heroes[h]; note(S, `${HEROES[h].name} has left the Reach.`, 'bad', 'sad'); }
  clampCrowns(S);
  // Folk who lose their beds move on.
  const over = S.people - beds(S);
  if (over > 0) { S.people -= over; S.totals.left += over; note(S, `${over} folk lost their beds and moved on.`, 'bad', 'sad'); }
  clampGrain(S);
  return true;
}

export const TERRAIN = {
  grass: { name: 'Open grass', blurb: 'Good for fields, cottages and stores.' },
  forest: { name: 'Forest', blurb: "A woodcutters' camp beside it brings in timber." },
  hill: { name: 'Hills', blurb: 'No good for fields, but cottages and stores stand well.' },
  water: { name: 'Water', blurb: 'Nothing is built on water.' },
  rock: { name: 'Rock', blurb: 'Bare stone. Later, quarries and mines.' },
  ford: { name: 'Ford', blurb: 'A shallow crossing over the river.' },
};

// sfx names a sound for the game to play with the line; voice names a voiced line (voice/<key>.mp3).
function note(S, text, kind = 'info', sfx = null, voice = null) {
  const e = { year: S.year, day: S.day, text, kind };
  S.notesMade = (S.notesMade || 0) + 1;
  if (sfx) e.sfx = sfx;
  if (voice) e.voice = voice;
  S.log.push(e);
  if (S.log.length > 40) S.log.splice(0, S.log.length - 40);
}

export function clampCrowns(S) {
  const cap = chest(S);
  if (S.crowns > cap) { const lost = Math.round(S.crowns - cap); S.crowns = cap; S.totals.overflow += lost; return lost; }
  return 0;
}
export function payUpkeep(S) {
  const due = S.buildings.filter((b) => { const l = working(b); return l && l.upkeep; });
  // The cheapest are paid first, so a short chest lets the grandest buildings wear.
  due.sort((a, b) => working(a).upkeep - working(b).upkeep);
  let worn = 0;
  for (const b of due) {
    const u = working(b).upkeep;
    if (S.crowns >= u) { S.crowns -= u; S.totals.upkeep += u; b.cond = Math.min(100, b.cond + 10); }
    else { const was = b.cond; b.cond = Math.max(0, b.cond - 15); S.totals.unpaid += u; if (b.cond < was) worn++; if (was >= 50 && b.cond < 50) note(S, `The ${working(b).name.toLowerCase()} is wearing for want of upkeep and works at half.`, 'bad'); if (was > 0 && b.cond === 0) note(S, `The ${working(b).name.toLowerCase()} has fallen into disrepair.`, 'bad', 'creak'); }
  }
  for (const b of S.buildings) if (!working(b) || !working(b).upkeep) b.cond = Math.min(100, (b.cond ?? 100) + 10);
  if (worn && !S.seen.unpaid) { S.seen.unpaid = true; note(S, `The chest could not pay this week's upkeep. ${worn} buildings began to wear.`, 'warn', 'sad'); }
}
// A feast at the keep. Gives a reason it can't be held, or ''.
export function feastCost(S) { return { crowns: Math.ceil(S.people * FEAST.crownsEach), grain: Math.ceil(S.people * FEAST.grainEach) }; }
const seasonIndex = (S) => (S.year - 1) * 4 + Math.floor(monthOf(S) / 3);
export function feastWhyNot(S) {
  if (S.phase !== 'play') return 'Not now.';
  if (S.feastSeason === seasonIndex(S)) return 'One feast a season. The next can be held next season.';
  const c = feastCost(S);
  if (S.crowns < c.crowns) return `Needs ${c.crowns - Math.floor(S.crowns)} more crowns.`;
  if (S.grain < c.grain) return `Needs ${c.grain - Math.floor(S.grain)} more grain.`;
  return '';
}
export function feast(S) {
  if (feastWhyNot(S)) return false;
  const c = feastCost(S);
  S.crowns -= c.crowns; S.grain -= c.grain; S.totals.spent += c.crowns; S.totals.feasts++; S.life.feasts++;
  S.feastSeason = seasonIndex(S); S.feastWeeks = FEAST.weeks;
  S.mood = Math.min(100, S.mood + FEAST.mood);
  note(S, `A feast at the keep cost ${c.crowns} crowns and ${c.grain} grain. The whole Reach is merry for a month (+${FEAST.mood} content).`, 'good', 'feast');
  return true;
}
function clampGrain(S) {
  const cap = store(S);
  if (S.grain > cap) {
    const lost = Math.round(S.grain - cap);
    S.grain = cap;
    if (lost > 0) { S.totals.spoiled += lost; return lost; }
  }
  return 0;
}

// What folk want, 0..100, before it is eased toward.
export function moodTarget(S) {
  const weeks = S.grain / Math.max(1, S.people * eatRate(S));
  let m = 52 + TAX[S.tax].mood;
  if (weeks >= 10) m += 14; else if (weeks >= 5) m += 6; else if (weeks < 2) m -= 22; else if (weeks < 4) m -= 10;
  const free = beds(S) - S.people;
  if (free >= 4) m += 4;
  if (S.starvedWeeks > 0) m -= 25;
  if (S.feastWeeks > 0) m += 10;
  m += Math.min(2, towersFixed(S)) * TOWER.mood + trade(S).mood + bonus(S, 'song') + bonus(S, 'mood') + relicBonus(S, 'mood') + (S.fairWeeks > 0 ? 8 : 0);
  // Gray-eyed wanderers inside the Reach unsettle folk, and so does the Wither on their doorsteps.
  if ((S.foes || []).some((f) => f.kind === 'processed' && inReach(S, Math.round(f.x), Math.round(f.y)))) m -= 8;
  const grey = S.buildings.filter((b) => withered(S, b.x, b.y)).length;
  if (grey) m -= Math.min(10, grey * 2);
  const worn = S.buildings.filter((b) => b.cond < 50).length;
  if (worn) m -= Math.min(10, worn * 2);
  const idleShare = S.people ? idle(S) / S.people : 0;
  if (idleShare > 0.45) m -= 6;
  return Math.max(0, Math.min(100, m));
}
// Whole weeks until the next full harvest begins (0 during the harvest).
export function weeksToHarvest(S) {
  const m = monthOf(S);
  if (HARVEST_MONTHS.includes(m)) return 0;
  const start = HARVEST_MONTHS[0] * DAYS_PER_MONTH;
  const d = S.day < start ? start - S.day : DAYS_PER_YEAR - S.day + start;
  return Math.ceil(d / 7);
}
// Whole weeks the stores feed everyone at this month's rate, counting nothing coming in.
export const weeksOfFood = (S) => (S.people ? Math.floor(S.grain / (S.people * eatRate(S))) : 99);
// Looks ahead week by week, with today's fields and stores, to see whether the grain feeds
// a number of folk until the early crops of next Longlight. Used for settlers and for the forecast.
export function foodLasts(S, people = S.people) {
  const st = Math.min(1, Math.max(0, people - bandMen(S)) / Math.max(1, jobs(S)));
  let perWeek = 0;
  for (const b of S.buildings) if (b.kind === 'field' && !withered(S, b.x, b.y)) { const l = working(b); if (l) perWeek += l.grain * st * fitness(b) * tools(S); }
  const cap = store(S), fishWk = fishWeekly(S, st) + milkWeekly(S, st);
  let g = S.grain;
  const longlight = EARLY_MONTHS[0] * DAYS_PER_MONTH;
  let d = S.day, weeks = 0, crossed = false;
  // Walk Restday by Restday until next year's Longlight (or this year's, early in the year).
  const end = S.day < longlight ? longlight : DAYS_PER_YEAR + longlight;
  for (d = S.day + ((6 - (S.day % 7) + 7) % 7); d < end; d += 7) {
    const m = Math.floor((d % DAYS_PER_YEAR) / DAYS_PER_MONTH);
    const share = HARVEST_MONTHS.includes(m) ? 1 : EARLY_MONTHS.includes(m) ? EARLY_SHARE : 0;
    g = Math.min(cap, g + perWeek * share + fishWk * (WINTER_MONTHS.includes(m) ? 0.5 : 1));
    g -= people * (WINTER_MONTHS.includes(m) ? 1.5 : 1);
    if (g < 0) { crossed = true; break; }
    weeks++;
  }
  return { enough: !crossed, weeks, dayOut: crossed ? d : null };
}
// Milk and mutton from the pastures, before the winter cut.
export function milkWeekly(S, st) {
  let f = 0;
  for (const b of S.buildings) if (b.kind === 'pasture' && !withered(S, b.x, b.y)) { const l = working(b); if (l) f += l.milk * st * fitness(b) * tools(S) * kinOf(S, b); }
  return f * tradeBoost(S, 'farm');
}
export const WOOL_PRICE = { plain: 1, market: 2 };
export function woolWeekly(S, st) {
  let w = 0;
  for (const b of S.buildings) if (b.kind === 'pasture' && !withered(S, b.x, b.y)) { const l = working(b); if (l) w += l.wool * st * fitness(b) * kinOf(S, b); }
  return w * (S.buildings.some((b) => b.kind === 'market' && working(b)) ? WOOL_PRICE.market : WOOL_PRICE.plain);
}
export function fishWeekly(S, st) {
  let f = 0;
  for (const b of S.buildings) if (b.kind === 'fishery' && !withered(S, b.x, b.y)) { const l = working(b); if (l) f += l.fish * st * fitness(b) * tools(S) * kinOf(S, b); }
  return f * tradeBoost(S, 'sea') * (mapOf(S).coast ? 1.5 : 1);
}
// Grain each person eats in a week; more in the cold months.
export const eatRate = (S) => (WINTER_MONTHS.includes(monthOf(S)) ? 1.5 : 1);

// One week's reckoning, on each Restday.
function restday(S) {
  const m = monthOf(S);
  const st = staffing(S);
  const winter = WINTER_MONTHS.includes(m);
  // Harvest, and the early crops before it.
  const share = HARVEST_MONTHS.includes(m) ? 1 : EARLY_MONTHS.includes(m) ? EARLY_SHARE : 0;
  if (share) {
    let g = 0;
    for (const b of S.buildings) if (b.kind === 'field' && !withered(S, b.x, b.y)) { const l = working(b); if (l) g += l.grain * st * share * fitness(b) * tools(S) * kinOf(S, b) * (b.silt === S.year ? 1 + FLOOD.silt : 1); }
    g = Math.round(g * tradeBoost(S, 'farm') * lordGift(S, 'land') * (1 + relicBonus(S, 'farm') + (S.seedYear === S.year ? PEDLAR.seed.v : 0)));
    if (g > 0) { S.grain += g; S.totals.harvest += g; if (share === 1) note(S, `Harvest: ${g} grain gathered.`, 'good', 'harvest'); }
  }
  // Timber.
  let w = 0;
  for (const b of S.buildings) if (b.kind === 'woodcut' && liveForest(S, b.x, b.y)) { const l = working(b); if (l) w += l.timber * st * (winter ? 0.5 : 1) * fitness(b) * tools(S) * kinOf(S, b); }
  w = Math.round(w * (1 + bonus(S, 'woods')) * tradeBoost(S, 'wood') * lordGift(S, 'land'));
  S.timber += w; S.totals.timber += w;
  // Game from the woodsmen's hunters, less in winter.
  const hunt = Math.round(bonus(S, 'hunt') * st * (winter ? 0.5 : 1) * tradeBoost(S, 'hunt'));
  if (hunt > 0) { S.grain += hunt; S.totals.hunt = (S.totals.hunt || 0) + hunt; }
  // Fish from the fishers' huts, every week, half in winter, more on the sea.
  const fish = Math.round(fishWeekly(S, st) * (winter ? 0.5 : 1));
  if (fish > 0) { S.grain += fish; S.totals.fish = (S.totals.fish || 0) + fish; }
  // Milk and mutton from the pastures, a quarter less in winter, and wool sold for crowns.
  const milk = Math.round(milkWeekly(S, st) * (winter ? 0.75 : 1));
  if (milk > 0) { S.grain += milk; S.totals.milk = (S.totals.milk || 0) + milk; }
  const wool = Math.round(woolWeekly(S, st));
  if (wool > 0) { S.crowns += wool; S.totals.wool = (S.totals.wool || 0) + wool; }
  // Stone.
  let sn = 0;
  for (const b of S.buildings) if (b.kind === 'quarry') { const l = working(b); if (l) sn += l.stone * st * (winter ? 0.5 : 1) * fitness(b) * tools(S) * kinOf(S, b); }
  sn = Math.round(sn * tradeBoost(S, 'stone') * (1 + relicBonus(S, 'stone')));
  S.stone += sn; S.totals.stone += sn;
  // Ore from the mines.
  let ore = 0;
  for (const b of S.buildings) if (b.kind === 'mine') { const l = working(b); if (l) ore += l.ore * st * (winter ? 0.6 : 1) * fitness(b) * tools(S) * kinOf(S, b); }
  ore = Math.round(ore * tradeBoost(S, 'mine') * (mapOf(S).ore || 1));
  S.ore = (S.ore || 0) + ore; S.totals.ore = (S.totals.ore || 0) + ore;
  // Taxes, more with a market, into a chest that holds only so much.
  const tx = Math.round(S.people * TAX[S.tax].perHead * (0.6 + S.mood / 250) * (1 + trade(S).trade + relicBonus(S, 'tithe')) * lordGift(S, 'tithe'));
  S.crowns += tx; S.totals.taxes += tx;
  lordXp(S, Math.max(1, Math.round(S.people / 10)));
  // Trade at the dock.
  const sea = Math.round(seaTrade(S) * tradeBoost(S, 'sea') * (mapOf(S).sea || 1));
  if (sea > 0) { S.crowns += sea; S.totals.sea += sea; }
  const over = clampCrowns(S);
  if (over > 0 && !S.seen.chestFull) { S.seen.chestFull = true; note(S, `The keep's chest is full and ${over} crowns of tithe were turned away. A counting-house holds more.`, 'warn', 'coin'); }
  // Upkeep: upgraded buildings cost crowns each week. Unpaid ones wear, and worn ones work at half.
  payUpkeep(S);
  // Eating.
  const need = S.people * eatRate(S);
  if (S.grain >= need) { S.grain -= need; S.totals.eaten += need; S.starvedWeeks = 0; }
  else {
    S.totals.eaten += S.grain; S.grain = 0; S.starvedWeeks++;
    const gone = Math.max(1, Math.ceil(S.people * 0.15));
    S.people -= gone; S.totals.left += gone;
    note(S, `The stores are empty. ${gone} hungry folk left the Reach.`, 'bad', 'sad');
  }
  const spoiled = clampGrain(S);
  if (spoiled > 0) note(S, `${spoiled} grain rotted with nowhere to keep it. A granary holds more.`, 'warn', 'creak');
  if (S.feastWeeks > 0) S.feastWeeks--;
  // Mood eases toward what folk want.
  S.mood += (moodTarget(S) - S.mood) * 0.3;
  // Folk leave when unhappy, arrive when there is room, food and goodwill.
  if (S.mood < 25 && S.people > 0) {
    const gone = Math.max(1, Math.round(S.people * 0.06));
    S.people -= gone; S.totals.left += gone;
    note(S, `${gone} unhappy folk packed up and left.`, 'bad', 'sad');
  } else {
    const room = beds(S) - S.people;
    const fed = foodLasts(S, S.people + 2).enough;
    if (room > 0 && fed && S.mood >= 40) {
      let n = Math.ceil(1 + (S.mood - 40) / 15) + (bonus(S, 'song') > 0 ? 1 : 0);
      if (m === 9 || m === 10) n = 0; // nobody travels in early and midwinter
      else if (winter) n = Math.min(n, 1);
      n = Math.min(n, room);
      if (n > 0) { S.people += n; S.totals.arrived += n; note(S, n === 1 ? 'A settler arrived.' : `${n} settlers arrived.`, 'good', 'settlers'); }
    } else if (room <= 0 && S.mood >= 55 && !S.seen.fullBeds) {
      S.seen.fullBeds = true;
      note(S, 'Settlers are asking for beds. Build a cottage.', 'warn');
    }
  }
  trimBands(S);
  if (S.people <= 0) { S.people = 0; S.phase = 'lost'; note(S, 'The last of your folk have gone.', 'bad', 'lost'); }
  threatsWeekly(S);
  weeklyWonders(S);
  checkTitles(S);
  // A word from one of the heroes on the first Restday of each season, in turn.
  if (m % 3 === 0 && S.day % DAYS_PER_MONTH < 7) heroWord(S);
}
function heroWord(S) {
  const here = HERO_ORDER.filter((h) => S.heroes[h]);
  if (!here.length) return;
  const h = here[S.heroSay % here.length];
  const lines = HEROES[h].say, li = Math.floor(S.heroSay / here.length) % lines.length;
  note(S, `${HEROES[h].name}: \u201c${lines[li]}\u201d`, 'hero', null, `${h}-say-${li + 1}`);
  S.log[S.log.length - 1].hero = h;
  S.heroSay++;
}
// When a quarter's work is done, its hero arrives, or speaks of the upgrade.
function quarterDone(S, b) {
  const def = BUILDINGS[b.kind];
  if (!def.quarter) return;
  const h = def.hero;
  if (b.level === 0) {
    if (!S.heroes[h]) { S.heroes[h] = { year: S.year, day: S.day }; S.arrivals.push({ hero: h, line: 'arrive' }); note(S, `${HEROES[h].name} has come to the Reach.`, 'good', 'herocame'); }
  } else { note(S, `${HEROES[h].name}: \u201c${HEROES[h].up[b.level - 1]}\u201d`, 'hero', null, `${h}-up-${b.level}`); S.log[S.log.length - 1].hero = h; }
}

// Paths: folk wear tracks from the keep's door to each finished building. Bands walk them a quarter faster.
// Once the Reach has 40 folk and a woodcutters' camp, they put a timber bridge over the ford. Drafts.
const pathCache = { key: '', set: new Set() };
export function pathTiles(S) {
  const key = S.buildings.filter((b) => b.work <= 0).map((b) => b.id).join(',');
  if (pathCache.key === key && pathCache.S === S) return pathCache.set;
  const k = keepOf(S), set = new Set();
  if (k) {
    const sx = k.x + 1, sy = k.y + 2;
    const walk = (x, y) => { const t = tileAt(S, x, y); return (t === 'grass' || t === 'hill' || t === 'ford') && !buildingAt(S, x, y) && !(S.towers || []).some((o) => o.x === x && o.y === y); };
    // one search from the door, then each building's nearest walkable neighbor traces back to it
    const prev = new Map(), q = [[sx, sy]]; prev.set(sx + ',' + sy, null);
    for (let i = 0; i < q.length && i < 2000; i++) {
      const [x, y] = q[i];
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy, nk = nx + ',' + ny; if (!prev.has(nk) && walk(nx, ny)) { prev.set(nk, x + ',' + y); q.push([nx, ny]); } }
    }
    for (const b of S.buildings) {
      if (b.kind === 'keep' || b.kind === 'field' || b.work > 0 || BUILDINGS[b.kind].defense) continue;
      const n = sizeOf(b.kind); let best = null;
      for (let y = b.y - 1; y <= b.y + n; y++) for (let x = b.x - 1; x <= b.x + n; x++) if (prev.has(x + ',' + y) && (!best || Math.abs(x - sx) + Math.abs(y - sy) < best[2])) best = [x, y, Math.abs(x - sx) + Math.abs(y - sy)];
      if (!best || best[2] > 14) continue;
      for (let c = best[0] + ',' + best[1]; c; c = prev.get(c)) set.add(c);
    }
  }
  pathCache.key = key; pathCache.S = S; pathCache.set = set;
  return set;
}
// Milestone 19 (draft, Eric's idea of 28 Dec): the ways folk walk wear in over time. First the grass is only
// trodden, then a dirt path shows, then with long use the way is laid with stone, and at last with cobbles.
// Each is faster to walk than the last. Dirt nobody walks grasses over in days; stone and cobbles last far longer.
// Levels: 0 none, 1 trodden grass, 2 dirt path, 3 stone road, 4 cobbled road. (Older saves' tracks are dirt, roads stone.)
export const WEAR = { dirt: 30, stone: 220, cobble: 520, most: 720, track: 80, road: 220, speed: [1, 1.04, 1.12, 1.25, 1.45], names: ['', 'Trodden grass', 'Dirt path', 'Stone road', 'Cobbled road'] };
export const wearAt = (S, key) => (S.wear && S.wear[key]) || 0;
export const wayLevel = (w) => (w >= WEAR.cobble ? 4 : w >= WEAR.stone ? 3 : w >= WEAR.dirt ? 2 : w > 0 ? 1 : 0);
export function wayAt(S, x, y) { return Math.max(wayLevel(wearAt(S, Math.round(x - 0.5) + ',' + Math.round(y - 0.5))), wayLevel(wearAt(S, Math.floor(x) + ',' + Math.floor(y)))); }
export const onPath = (S, x, y) => wayAt(S, x, y) > 0;
// The best way that reaches a building's door: what its folk walk to work on.
export function wayTo(S, b) {
  const n = sizeOf(b.kind); let best = 0;
  for (let y = b.y - 1; y <= b.y + n; y++) for (let x = b.x - 1; x <= b.x + n; x++) best = Math.max(best, wayLevel(wearAt(S, x + ',' + y)));
  return best;
}
function wearDaily(S) {
  if (!S.wear) S.wear = {};
  const on = pathTiles(S), add = 1 + S.people / 25;
  for (const key of on) S.wear[key] = Math.min(WEAR.most, (S.wear[key] || 0) + add);
  // bands wear their own ways wherever they march
  for (const b of S.bands) if (b.tx != null) { const key = Math.floor(b.x) + ',' + Math.floor(b.y); const t = tileAt(S, Math.floor(b.x), Math.floor(b.y)); if ((t === 'grass' || t === 'hill') && !buildingAt(S, Math.floor(b.x), Math.floor(b.y))) S.wear[key] = Math.min(WEAR.most, (S.wear[key] || 0) + 2); }
  for (const key of Object.keys(S.wear)) if (!on.has(key)) { S.wear[key] -= S.wear[key] >= WEAR.stone ? 0.25 : 1.5; if (S.wear[key] <= 0) delete S.wear[key]; }
}
export const bridgeBuilt = (S) => S.people >= 40 && S.buildings.some((b) => b.kind === 'woodcut' && b.work <= 0);
// Weather, the same for everyone on a given day: rain in spring and autumn now and then, snow in deep winter.
export function weatherOf(S, day = S.day) {
  const m = Math.floor(day / DAYS_PER_MONTH), h = hash2(day, S.year, S.seed + 401);
  if (m === 9 || m === 10) return h < 0.45 ? 'snow' : null;
  if (m === 11) return h < 0.36 ? 'rain' : null; // the thaw: snow lies only in the two deep months, and falls only then
  if (m <= 2 || (m >= 6 && m <= 8)) return h < 0.28 ? 'rain' : null;
  return h < 0.1 ? 'rain' : null; // a dry summer
}
// Fire: thatch catches in the dry months. A well within four tiles catches it early; otherwise it burns
// three days, can spread to a neighbor, and leaves the building in ruin until it mends. Rain puts it out.
// Floods: in Thawrise the river can rise over the fields beside it, which then grow better for the silt.
// Numbers and wording are drafts.
export const FIRE = { months: [3, 4, 5], chance: 0.008, days: 3, spread: 0.15, well: 4, fight: 10, burns: ['cottage', 'granary', 'woodcut', 'market', 'counting', 'fishery', 'well'] };
export const FLOOD = { month: 11, chance: 0.5, days: 14, silt: 0.2 };
export const nearWell = (S, b) => S.buildings.some((w) => w.kind === 'well' && w.work <= 0 && Math.hypot(w.x - b.x, w.y - b.y) <= FIRE.well);
function ignite(S, b, why) {
  if (b.fire > 0 || b.work > 0 || !FIRE.burns.includes(b.kind)) return false;
  b.fire = FIRE.days; S.totals.fires = (S.totals.fires || 0) + 1;
  note(S, `${why === 'spread' ? 'The fire spread to the' : 'Fire! The'} ${lvl(b).name.toLowerCase()} is burning.${nearWell(S, b) ? ' The bucket line from the well is on it.' : ' Tap it to send a bucket line.'}`, 'bad', 'fire');
  if (!S.seen.fire) { S.seen.fire = true; note(S, 'Thatch burns in the dry months. A well keeps a bucket line close at hand.', 'info'); }
  return true;
}
export function fightFire(S, b) {
  if (!(b.fire > 0) || S.crowns < FIRE.fight) return false;
  S.crowns -= FIRE.fight; b.fire = 0; b.cond = Math.max(0, b.cond - 20);
  note(S, `The bucket line put out the fire at the ${lvl(b).name.toLowerCase()}.`, 'good', 'splash');
  return true;
}
function firesDaily(S) {
  const rain = weatherOf(S) === 'rain';
  for (const b of S.buildings) {
    if (!(b.fire > 0)) continue;
    if (rain || nearWell(S, b)) { b.fire = 0; b.cond = Math.max(0, b.cond - (rain ? 10 : 20)); note(S, rain ? `Rain put out the fire at the ${lvl(b).name.toLowerCase()}.` : `The bucket line from the well put out the fire at the ${lvl(b).name.toLowerCase()}.`, 'good', 'splash'); continue; }
    b.fire--;
    const r = rng(S.seed + S.year * 911 + S.day * 31 + b.id)();
    if (r < FIRE.spread) { const n = S.buildings.find((o) => o !== b && !(o.fire > 0) && FIRE.burns.includes(o.kind) && Math.hypot(o.x - b.x, o.y - b.y) <= 1.5); if (n) ignite(S, n, 'spread'); }
    if (b.fire <= 0) {
      b.fire = 0; b.cond = 0; b.burnt = true; S.totals.burnt = (S.totals.burnt || 0) + 1;
      if (b.kind === 'granary') { const lost = Math.round(S.grain * 0.15); S.grain -= lost; S.totals.burntGrain = (S.totals.burntGrain || 0) + lost; }
      note(S, `The ${lvl(b).name.toLowerCase()} burnt out. It stands blackened until it mends.`, 'bad', 'creak');
    }
  }
  for (const b of S.buildings) if (b.burnt && b.cond >= 50) b.burnt = false;
  for (const b of S.buildings) if (b.flood > 0) { b.flood--; if (!b.flood) note(S, 'The floodwater has gone down from the fields by the river. The silt will feed them this year.', 'good'); }
}
function firesWeekly(S) {
  const m = monthOf(S);
  if (FIRE.months.includes(m) && (S.year >= 2 || S.people >= 30) && weatherOf(S) !== 'rain') {
    const r = rng(S.seed * 13 + S.year * 4093 + S.day);
    if (!lordFirebreak(S)) for (const b of S.buildings) if (FIRE.burns.includes(b.kind) && b.work <= 0 && r() < FIRE.chance * (nearWell(S, b) ? 0.5 : 1) / lordGift(S, 'land')) ignite(S, b);
  }
  if (m === FLOOD.month && S.floodYear !== S.year && S.year >= 2) {
    S.floodYear = S.year;
    const r = rng(S.seed * 17 + S.year * 389);
    if (r() < FLOOD.chance) {
      let n = 0;
      for (const b of S.buildings) {
        const riv = (dx, dy) => { const t = tileAt(S, b.x + dx, b.y + dy); return t === 'water' && !(mapOf(S).coast && b.y + dy >= MAP_H - 4); };
        if (!(riv(1, 0) || riv(-1, 0) || riv(0, 1) || riv(0, -1))) continue;
        if (b.kind === 'field') { b.flood = FLOOD.days; b.silt = S.year; n++; }
        else if (b.kind !== 'keep' && b.kind !== 'fishery' && b.kind !== 'dock') { b.cond = Math.max(0, b.cond - 15); n++; }
      }
      if (n) note(S, 'The thaw has swollen the river. It has spilled over the ground beside it. Fields will grow the better for the silt.', 'warn', 'flood');
    }
  }
}
function dayStep(S) {
  // Work on buildings, slower in winter.
  const winter = WINTER_MONTHS.includes(monthOf(S));
  const crew = S.people > 0 ? Math.min(1, 0.35 + S.people / 30) : 0;
  for (const b of S.buildings) {
    if (b.work > 0) {
      b.work -= (winter ? 0.5 : 1) * crew * lordGift(S, 'build');
      if (b.work <= 0) { b.work = 0; if (!BUILDINGS[b.kind].quarter) note(S, `${lvl(b).name} finished.`, 'info', 'built'); quarterDone(S, b); lordXp(S, b.level > 0 ? 10 : 6); }
    }
  }
  const mOld = monthOf(S);
  folkDaily(S);
  unitsDaily(S);
  wearDaily(S);
  firesDaily(S);
  if (S.phase !== 'play') return;
  if (isRestday(S.day)) restday(S);
  if (S.phase !== 'play') return;
  S.day++;
  if (S.day >= DAYS_PER_YEAR) { S.day = DAYS_PER_YEAR - 1; S.phase = 'yearEnd'; return; }
  const m = monthOf(S);
  if (m !== mOld) {
    if (m === 5) note(S, 'Reaping: the fields come in each Restday this month and next.', 'info', 'season');
    if (m === 9) note(S, 'Stillmarch: winter is here. Folk eat more and nobody travels.', 'warn', 'winter');
  }
}


// ---------- the folk of the Reach, one by one ----------
// Every soul has a name, the trade they work, and how skilled they are in each trade. Folk work where the Reach
// needs hands, unless the player sets one to a trade; working, or practicing instead of working, makes them better.
// A skilled trade brings in more, and a band mustered from a trade fights with that trade's skill. All drafts.
export const TRADES = {
  farm: { name: 'Farmer', work: 'Farming', at: ['field', 'pasture'], calling: 'farmhands' },
  wood: { name: 'Woodcutter', work: 'Felling timber', at: ['woodcut'], calling: 'woodcutters' },
  stone: { name: 'Quarryman', work: 'Cutting stone', at: ['quarry'], calling: 'quarrymen' },
  mine: { name: 'Miner', work: 'Digging ore', at: ['mine'], calling: 'quarrymen' },
  hunt: { name: 'Hunter', work: 'Hunting', at: ['lodge'], calling: 'hunters' },
  sea: { name: 'Dockhand', work: 'Working the water', at: ['dock', 'fishery'], calling: 'dockhands' },
  scout: { name: 'Scout', work: 'Keeping watch', at: ['roofs'], calling: 'scouts' },
  smith: { name: 'Smith', work: 'At the forge', at: ['forge'], calling: 'smiths' },
  mend: { name: 'Mender', work: 'Tending the hurt', at: ['keepers'], calling: 'wardens' },
  hand: { name: 'Hand', work: 'Carrying and keeping', at: ['granary', 'counting', 'market', 'hall'], calling: 'farmhands' },
};
export const TRADE_ORDER = ['farm', 'wood', 'stone', 'mine', 'hunt', 'sea', 'scout', 'smith', 'mend', 'hand'];
export const SKILL_XP = [0, 8, 20, 40, 70, 110];
export const MASTER_TEACHES = 4; // an expert or master teaches
export const teaches = (S, t) => (S.folk || []).some((p) => !p.band && !p.practise && p.trade === t && skillOf(p, t) >= MASTER_TEACHES);
export const SKILL_NAMES = ['Novice', 'Apprentice', 'Journeyman', 'Skilled', 'Expert', 'Master'];
export const levelOf = (xp) => { let l = 0; for (let i = 0; i < SKILL_XP.length; i++) if ((xp || 0) >= SKILL_XP[i]) l = i; return l; };
export const skillOf = (p, t) => levelOf(p.xp && p.xp[t]);
const FIRST = ['Ada', 'Bram', 'Corin', 'Della', 'Edda', 'Finn', 'Gwen', 'Hal', 'Ivo', 'Jory', 'Kett', 'Lise', 'Mabb', 'Ned', 'Orla', 'Piers', 'Quill', 'Rhosyn', 'Sib', 'Tamsin', 'Ulf', 'Vesna', 'Wat', 'Yarrow', 'Bryn', 'Dunstan', 'Elsbet', 'Garrick', 'Hester', 'Isolde', 'Jem', 'Kester', 'Linnet', 'Merrin', 'Nell', 'Pell', 'Rook', 'Sorrel', 'Teague', 'Alder', 'Bettony', 'Cade', 'Daw', 'Ember', 'Fenna', 'Gil', 'Hobb', 'Ilse', 'Joss', 'Kit', 'Lark', 'Moss', 'Nan', 'Oswin', 'Perrin', 'Ros', 'Seth', 'Tilda', 'Una', 'Vale'];
const LAST = ['Ashby', 'Brook', 'Carver', 'Dunn', 'Fallow', 'Greaves', 'Hollin', 'Kemp', 'Lowe', 'Marsh', 'Netter', 'Oakes', 'Pike', 'Reed', 'Sallow', 'Thatch', 'Underhill', 'Vane', 'Ware', 'Yeo'].filter((n) => n !== 'Pike');
function newPerson(S, trade) {
  const r = rng(S.seed * 101 + (S.folkId || 1) * 7919);
  const id = S.folkId = (S.folkId || 1) + 1;
  const xp = {}; for (const t of TRADE_ORDER) xp[t] = 0;
  const born = trade || TRADE_ORDER[Math.floor(r() * 3)];
  xp[born] = Math.floor(r() * 12); // some come already knowing a little of a trade
  return { id, name: `${FIRST[Math.floor(r() * FIRST.length)]} ${LAST[Math.floor(r() * LAST.length)]}`, trade: born, pin: false, practise: false, band: null, xp, seed: r() };
}
// Folk not in a band and not practicing do the work.
export const practising = (S) => (S.folk || []).filter((p) => p.practise && !p.band).length;
// Job places by trade, from the buildings that are working.
export function tradeJobs(S) {
  const n = {}; for (const t of TRADE_ORDER) n[t] = 0;
  for (const b of S.buildings) { const l = working(b); if (!l || !l.jobs) continue; const t = TRADE_ORDER.find((k) => TRADES[k].at.includes(b.kind)) || 'hand'; n[t] += l.jobs; }
  return n;
}
// The skill of those working a trade lifts what it brings in: up to a fifth more with masters.
export function tradeSkill(S, t) {
  const w = (S.folk || []).filter((p) => !p.band && !p.practise && p.trade === t);
  return w.length ? w.reduce((a, p) => a + skillOf(p, t), 0) / w.length : 0;
}
export const tradeBoost = (S, t) => 1 + 0.04 * tradeSkill(S, t);
// Keep one person for each soul, the right number in each band, and fill the jobs with the best hands.
export function syncFolk(S) {
  if (!Array.isArray(S.folk)) S.folk = [];
  const live = new Set(S.bands.map((b) => b.id));
  for (const p of S.folk) if (p.band && !live.has(p.band)) p.band = null;
  // bands lose members when men fall, and take on folk of their calling's trade when they fill up
  for (const b of S.bands) {
    let mem = S.folk.filter((p) => p.band === b.id);
    while (mem.length > b.men) { const gone = mem.pop(); S.folk = S.folk.filter((p) => p !== gone); }
    if (mem.length < b.men) {
      const t = TRADE_ORDER.find((k) => TRADES[k].calling === b.calling) || 'farm';
      const free = S.folk.filter((p) => !p.band).sort((a, c) => (c.trade === t) - (a.trade === t) || skillOf(c, t) - skillOf(a, t));
      for (const p of free.slice(0, b.men - mem.length)) { p.band = b.id; p.practise = false; }
    }
  }
  while (S.folk.length < S.people) S.folk.push(newPerson(S));
  if (S.folk.length > S.people) {
    // those who leave are the least settled: unpinned, free, least skilled first
    const order = S.folk.filter((p) => !p.band).sort((a, c) => (a.pin - c.pin) || (Math.max(...Object.values(a.xp)) - Math.max(...Object.values(c.xp))));
    const drop = new Set(order.slice(0, S.folk.length - S.people));
    S.folk = S.folk.filter((p) => !drop.has(p));
  }
  // work: pinned folk keep their trade; the rest fill the open places, best skill first, staying put where they can
  const jobs = tradeJobs(S), filled = {}; for (const t of TRADE_ORDER) filled[t] = 0;
  const free = S.folk.filter((p) => !p.band && !p.practise);
  for (const p of free) if (p.pin) filled[p.trade] = (filled[p.trade] || 0) + 1;
  const loose = free.filter((p) => !p.pin);
  for (const p of loose) { if (p.trade !== 'idle' && filled[p.trade] < jobs[p.trade]) filled[p.trade]++; else p.trade = 'idle'; }
  for (const t of TRADE_ORDER) {
    if (filled[t] >= jobs[t]) continue;
    const want = loose.filter((p) => p.trade === 'idle').sort((a, c) => skillOf(c, t) - skillOf(a, t) || (c.xp[t] || 0) - (a.xp[t] || 0));
    for (const p of want.slice(0, jobs[t] - filled[t])) { p.trade = t; filled[t]++; }
  }
}
// Each day: work and practice make folk better at their trade; bands drill in their calling's trade.
function folkDaily(S) {
  syncFolk(S);
  // a master at work teaches the others in that trade: they learn half again as fast
  const masters = new Set(S.folk.filter((p) => !p.band && !p.practise && p.trade !== 'idle' && skillOf(p, p.trade) >= MASTER_TEACHES).map((p) => p.trade));
  for (const p of S.folk) {
    if (!p.band && p.trade !== 'idle' && masters.has(p.trade) && skillOf(p, p.trade) < MASTER_TEACHES) { gain(S, p, p.trade, (p.practise ? 2.5 : 0.6) * 1.5); continue; }
    if (p.band) { const b = S.bands.find((o) => o.id === p.band); const t = TRADE_ORDER.find((k) => TRADES[k].calling === (b && b.calling)) || 'farm'; gain(S, p, t, b && b.train > 0 ? 1.5 : 0.3 + (b ? drillOf(S, b.calling) * 6 : 0)); continue; }
    if (p.trade === 'idle') continue;
    gain(S, p, p.trade, p.practise ? 2.5 : 0.6);
  }
}
function gain(S, p, t, n) {
  const before = levelOf(p.xp[t]);
  p.xp[t] = Math.min(SKILL_XP[SKILL_XP.length - 1], (p.xp[t] || 0) + n);
  const after = levelOf(p.xp[t]);
  if (after > before && after >= 3) note(S, `${p.name} is now ${SKILL_NAMES[after].toLowerCase()} as a ${TRADES[t].name.toLowerCase()}.`, 'good');
}
// The player's orders for one person.
export function setTrade(S, p, t) {
  if (!p || p.band || !TRADES[t]) return false;
  p.trade = t; p.pin = true; return true;
}
export function freeTrade(S, p) { if (!p || p.band) return false; p.pin = false; p.practise = false; syncFolk(S); return true; }
export function setPractise(S, p, on) { if (!p || p.band) return false; p.practise = !!on; if (on) p.pin = true; return true; }
// A band fights better when its folk are skilled in its calling's trade.
export function bandSkill(S, b) {
  const t = TRADE_ORDER.find((k) => TRADES[k].calling === b.calling) || 'farm';
  const m = (S.folk || []).filter((p) => p.band === b.id);
  return m.length ? m.reduce((a, p) => a + skillOf(p, t), 0) / m.length : 0;
}

// Advance by real seconds at a speed. Returns how many days passed.
export function tick(S, seconds, speed = 1) {
  if (S.phase !== 'play') return 0;
  S.dayFrac += (seconds * speed) / DAY_SECONDS;
  let n = 0;
  while (S.dayFrac >= 1 && S.phase === 'play' && n < 40) { S.dayFrac -= 1; dayStep(S); n++; }
  if (S.phase !== 'play') S.dayFrac = 0;
  return n;
}
export const stepDays = (S, n) => { for (let i = 0; i < n && S.phase === 'play'; i++) dayStep(S); };
// v0.24 (draft): from the second year, the season can be skipped in one go. Every day still happens, with
// the same gains and losses; the bands hold where they are. Returns what changed, for the summary.
export const SKIP_FROM_YEAR = 2;
export function skipWhyNot(S) {
  if (S.phase !== 'play') return 'Not now.';
  if (S.year < SKIP_FROM_YEAR) return 'From the second year.';
  if ((S.scenes || []).length || (S.arrivals || []).length) return 'Something is waiting for you first.';
  return '';
}
export function daysToNextSeason(S) {
  const m = monthOf(S), next = (Math.floor(m / 3) + 1) * 3 * DAYS_PER_MONTH;
  return Math.max(1, Math.min(next, DAYS_PER_YEAR) - S.day);
}
export function skipSeason(S) {
  if (skipWhyNot(S)) return null;
  const take = () => ({ people: S.people, grain: Math.round(S.grain), crowns: Math.round(S.crowns), timber: Math.round(S.timber), stone: Math.round(S.stone || 0),
    built: S.buildings.filter((b) => b.work <= 0).length, ...Object.fromEntries(['stolen', 'fell', 'turned', 'raids', 'arrived', 'left', 'taxes', 'harvest', 'upkeep'].map((k) => [k, S.totals[k] || 0])), battles: S.battleId || 0, log: S.notesMade || 0 });
  const a = take(), from = SEASONS[Math.floor(monthOf(S) / 3) * 3 / 3] || '', n = daysToNextSeason(S);
  const season = Math.floor(monthOf(S) / 3);
  let done = 0;
  for (let i = 0; i < n && S.phase === 'play'; i++) {
    dayStep(S); done++;
    if ((S.scenes || []).some((x) => x.kind === 'tourney' || x.kind === 'petition') || (S.arrivals || []).length) break;
  }
  const z = take();
  const fights = (S.battles || []).filter((b) => b.id > a.battles);
  return { from: season, a, z, days: done, stopped: done < n && S.phase === 'play', fights: { won: fights.filter((b) => b.won).length, lost: fights.filter((b) => !b.won).length }, notes: (z.log > a.log ? (S.log || []).slice(-(z.log - a.log)) : []).filter((x) => x.kind === 'good' || x.kind === 'bad').slice(-5).map((x) => ({ text: x.text, kind: x.kind })) };
}

// The year's end: a verdict and the numbers, then the next year begins on the same land.
export function yearSummary(S) {
  const a = S.yearStart, z = yearMark(S);
  const grew = z.people - a.people;
  let verdict;
  if (S.phase === 'lost') verdict = 'The Reach stands empty.';
  else if (z.people >= a.people * 2.5) verdict = 'Word of the Reach has spread. Folk speak of it three Reaches away.';
  else if (z.people >= a.people * 1.5) verdict = 'A good year. The Reach has taken root.';
  else if (grew >= 0) verdict = 'A hard year, but the Reach held.';
  else verdict = 'A lean year. Fewer hearths burn than at Seedfall.';
  const t = S.totals;
  let advice;
  if (t.stolen > 60) advice = `Augers carried off ${t.stolen} grain. Muster a band at the keep and set it by your granaries.`;
  else if (t.spoiled > 50) advice = `${t.spoiled} grain rotted for want of room. Another granary would have kept it.`;
  else if (t.unpaid > 0) advice = 'Upkeep went unpaid and buildings wore. Keep crowns in hand before you upgrade.';
  else if (t.overflow > 50) advice = `${t.overflow} crowns of tithe were turned away at a full chest. A counting-house holds more.`;
  else if (t.left > Math.max(4, t.arrived / 2)) advice = 'Many folk left. Watch the forecast and stock the stores before winter.';
  else if (S.people >= 20 && !S.buildings.some((b) => BUILDINGS[b.kind].quarter)) advice = 'With 20 folk you can settle a quarter. Tap open ground and choose Quarters to bring a hero to the Reach.';
  else if (!S.buildings.some((b) => b.kind === 'quarry')) advice = 'A quarry by the rocks gives stone for the bigger upgrades.';
  else if (!S.buildings.some((b) => b.kind === 'field' && b.level > 0)) advice = 'Fields upgraded to farms bring in nearly twice the grain.';
  else advice = 'A feast in the hard months keeps folk glad when the stores run low.';
  return { year: S.year, verdict, advice, start: a, end: z, totals: { ...t } };
}
export function nextYear(S) {
  if (S.phase !== 'yearEnd') return false;
  S.year++; S.day = 0; S.dayFrac = 0; S.phase = 'play'; lordXp(S, 25);
  S.totals = freshTotals();
  S.yearStart = yearMark(S);
  note(S, `Seedfall of year ${S.year}. Time to plant.`, 'info', 'season');
  return true;
}

// ---------- titles and the roads to victory (milestone 5; names, needs and lines are drafts) ----------
export const freshLife = () => ({ turned: 0, eyries: 0, brought: 0, feasts: 0, holds: 0 });
export const ROADS = {
  steward: { name: 'The Steward\u2019s Road', short: 'Steward', goal: 'Grow the Reach until the crown names you Lord Protector of the East.', blurb: 'A Reach of farms, markets and full granaries. Bands only to keep the peace.' },
  iron: { name: 'The Iron Road', short: 'Iron', goal: 'Break every Auger eyrie on the map.', blurb: 'Muster early and carry the fight to the eyries before they carry off your harvests.' },
  warden: { name: 'The Warden\u2019s Road', short: 'Warden', goal: 'Both: become Lord Protector of the East and break every eyrie.', blurb: 'The long road. Grow the Reach and clear the hills of raiders.' },
};
export const ROAD_WON = {
  steward: 'The crown has written your name beside the Reach in its own hand. Stay as long as you like, Lord Protector. The land is glad of you.',
  iron: 'The hills are quiet. No wings over the granaries this harvest, or the next. The Reach will remember who made it so.',
  warden: 'Both roads, walked to their ends. I have seen that done only once before, and I was much younger then.',
};
// Each title asks for folk, content folk, and one deed.
export const TITLES = [
  { name: 'Charter-holder' },
  { name: 'Reeve', people: 25, mood: 50, deed: 'quarter', deedText: 'Settle a first quarter', reward: 100,
    line: 'A Reeve, now. The crown\u2019s clerks will spell your name wrong for a year or two. Pay them no mind. The Reach knows it.' },
  { name: 'Marcher', people: 45, mood: 55, deed: 'turned', deedText: 'Turn back a flock of Augers', reward: 160,
    line: 'They call you Marcher because you hold a border. Hold it well, and one day there will be no need of the word.' },
  { name: 'Lord of the Reach', people: 80, mood: 60, deed: 'quarters3', deedText: 'Settle three quarters', reward: 240,
    line: 'Lord of the Reach. I have written that title in the margin of an old map, where the Reach was only a smudge of gray. I shall have to draw it again.' },
  { name: 'Lord Protector of the East', people: 130, mood: 65, deed: 'eyrie', deedText: 'Break an Auger eyrie', reward: 400,
    line: 'Lord Protector of the East. A falling star took this land from Wellon, and you have given it back. The Great Oak will hear of it tonight.' },
];
export function deedDone(S, deed) {
  const q = S.buildings.filter((b) => BUILDINGS[b.kind].quarter && (b.work <= 0 || b.level > 0)).length;
  if (deed === 'quarter') return q >= 1;
  if (deed === 'quarters3') return q >= 3;
  if (deed === 'turned') return S.life.turned >= 1;
  if (deed === 'eyrie') return S.life.eyries >= 1;
  return true;
}
// What the next title still asks for: [{ text, done }] or null at the top.
export function nextTitleNeeds(S) {
  const T = TITLES[S.title + 1];
  if (!T) return null;
  return [
    { text: `${T.people} folk`, done: S.people >= T.people },
    { text: `${T.mood}% content`, done: S.mood >= T.mood },
    { text: T.deedText, done: deedDone(S, T.deed) },
  ];
}
export const eyriesLeft = (S) => S.eyries.filter((e) => !e.cleared).length;
export function roadWon(S) {
  if (!S.road) return false;
  const top = S.title >= TITLES.length - 1, clear = S.eyries.length > 0 && eyriesLeft(S) === 0;
  return S.road === 'steward' ? top : S.road === 'iron' ? clear : top && clear;
}
export function chooseRoad(S, road) {
  if (!ROADS[road] || S.road) return false;
  S.road = road;
  note(S, `You set out on ${ROADS[road].name.toLowerCase().replace('the ', 'the ')}.`, 'info');
  return true;
}
function checkTitles(S) {
  const T = TITLES[S.title + 1];
  if (T && S.people >= T.people && S.mood >= T.mood && deedDone(S, T.deed)) {
    S.title++;
    S.crowns += T.reward; clampCrowns(S);
    S.scenes.push({ kind: 'title', title: S.title });
    note(S, `The crown names you ${T.name}. ${T.reward} crowns come with the charter.`, 'good', 'title');
  }
  if (!S.won && roadWon(S)) { S.won = true; S.scenes.push({ kind: 'won', road: S.road }); note(S, `${ROADS[S.road].name} is won.`, 'good', 'won'); }
}

// ---------- threats and bands (milestone 4; every number and name here is a draft) ----------
// The Wither creeps in from the east. wither[y] is how many tiles deep it lies on row y.
export function withered(S, x, y) { const d = S.wither && S.wither[y]; return d > 0 && x >= MAP_W - d; }
export function liveForest(S, x, y) {
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && tileAt(S, x + dx, y + dy) === 'forest' && !withered(S, x + dx, y + dy)) return true;
  return false;
}
export const witherDepth = (S) => (S.wither.length ? S.wither.reduce((a, b) => a + b, 0) / S.wither.length : 0);
export const BAND = { men: 6, each: 1.6, cost: 50, days: 7, max: 3, speed: 1.6 };
export const BAND_NAMES = ['The Oak Guard', 'The Cresswall Watch', 'The Reach Riders', 'The Ford Wardens', 'The Hill Spears'];
export const FOES = {
  augers: { name: 'Augers', each: 1, speed: 2, blurb: 'Raiders from a cliff eyrie, fast and in flocks. They carry off grain.' },
  processed: { name: 'Gray wanderers', each: 0.6, speed: 0.7, blurb: 'The Processed: folk with black eyes, emptied by the Wither. They can be brought back.' },
  // Milestone 17 (draft): in deep winter, from the second year, hungry wolves come out of the woods for the flocks.
  wolves: { name: 'Wolves', each: 0.9, speed: 1.3, blurb: 'Hungry in the deep winter. They go for the sheepfolds and pastures.' },
};
export const EYRIE = { base: 24, perYear: 3, reward: 80 };
// Old holds from before the Reach was lost, each guarded by stone golems. They never leave their walls.
// Breaking one gives its cut stone and old crowns. Only forged steel bites stone, so bands without a forge-yard fight at half. All drafts.
export const HOLD = { base: 34, perYear: 3, crowns: 60, stone: 120, golems: 3, unforged: 0.5 };
// What the old holds keep: each broken hold gives up one relic with a lasting gift. Names are drafts.
export const RELICS = {
  horn: { name: 'The Warden\u2019s Horn', text: 'Bands fight a tenth harder.', key: 'bands', v: 0.1 },
  plough: { name: 'The First Plow', text: 'Fields bring in a tenth more.', key: 'farm', v: 0.1 },
  level: { name: 'The Stonewright\u2019s Level', text: 'Quarries cut a fifth more stone.', key: 'stone', v: 0.2 },
  charter: { name: 'The Old Charter', text: 'Tithe is a tenth higher.', key: 'tithe', v: 0.1 },
  lamp: { name: 'The Ember Lamp', text: 'The Wither is held off a little in every season.', key: 'ward', v: 0.06 },
  bell: { name: 'The Gathering Bell', text: 'Folk are a little gladder.', key: 'mood', v: 4 },
};
export const RELIC_ORDER = ['horn', 'plough', 'level', 'charter', 'lamp', 'bell'];
export const relicBonus = (S, key) => (S.relics || []).reduce((a, r) => a + (RELICS[r] && RELICS[r].key === key ? RELICS[r].v : 0), 0);
export const holdsLeft = (S) => (S.holds || []).filter((h) => !h.cleared).length;
export const holdPower = (S) => HOLD.base + HOLD.perYear * (S.year - 1);
// Old watchtowers stand in ruins round the Reach. Repaired, the watch sees flocks coming from far off,
// looses arrows at Augers that pass close, and folk sleep easier. They never shoot the gray wanderers,
// who can still be brought back. Numbers and wording are drafts.
export const TOWER = { cost: { crowns: 30, timber: 40, stone: 60 }, range: 3, hit: 0.45, see: 7, mood: 2 };
export function setupTowers(S) {
  const r = rng(S.seed * 71 + 5), k = keepOf(S), spots = [];
  for (let y = 1; y < MAP_H - 1; y++) for (let x = 1; x < MAP_W - 1; x++) {
    const t = tileAt(S, x, y), d = Math.hypot(x - k.x, y - k.y);
    if ((t === 'hill' || t === 'grass') && d >= 5 && d <= 10 && !buildingAt(S, x, y) && !withered(S, x, y)
      && !(S.holds || []).some((h) => Math.hypot(h.x - x, h.y - y) < 3) && !(S.eyries || []).some((e) => Math.hypot(e.x - x, e.y - y) < 3)) spots.push([x, y, t === 'hill' ? 1 : 0]);
  }
  S.towers = [];
  for (let i = 0; i < (mapOf(S).towers || 2) && spots.length; i++) {
    let j = Math.floor(r() * spots.length);
    for (let tries = 0; tries < 40 && (S.towers.some((o) => Math.hypot(o.x - spots[j][0], o.y - spots[j][1]) < 6) || (!spots[j][2] && tries < 20)); tries++) j = Math.floor(r() * spots.length);
    const [x, y] = spots.splice(j, 1)[0];
    S.towers.push({ id: S.unitId++, x, y, fixed: false });
  }
}
export const towerAt = (S, x, y) => (S.towers || []).find((t) => t.x === x && t.y === y);
export const towersFixed = (S) => (S.towers || []).filter((t) => t.fixed).length;
export function towerWhyNot(S, t) {
  if (!t || t.fixed) return 'The watch is already kept here.';
  if (!inReach(S, t.x, t.y)) return 'Outside the Reach. It grows as more folk settle.';
  if (!canAfford(S, TOWER.cost)) return 'Not enough in the stores.';
  return null;
}
export function repairTower(S, t) {
  if (towerWhyNot(S, t)) return false;
  pay(S, TOWER.cost); t.fixed = true; t.day = S.day; t.year = S.year;
  S.totals.towers = (S.totals.towers || 0) + 1;
  note(S, 'The old watchtower stands again, its beacon lit. The watch will see flocks coming from far off.', 'good', 'beacon');
  return true;
}
// Defenses at work each day. A wall stands while its hold lasts; a breached wall lets foes through until mended.
const wallAt = (S, x, y) => S.buildings.find((b) => b.kind === 'wall' && b.x === x && b.y === y && (b.work <= 0 || b.level > 0) && !b.breached);
export const wallHold = (b) => BUILDINGS.wall.levels[b.level].hold;
export const nearWall = (S, x, y) => S.buildings.some((b) => b.kind === 'wall' && !b.breached && (b.work <= 0 || b.level > 0) && Math.hypot(b.x + 0.5 - x, b.y + 0.5 - y) < 1.6);
const onStakes = (S, x, y) => S.buildings.some((b) => b.kind === 'stakes' && b.work <= 0 && Math.abs(b.x + 0.5 - x) < 0.9 && Math.abs(b.y + 0.5 - y) < 0.9);
// One day's march for a foe on foot: it goes round a wall where it can, and batters it where it can't.
function footStep(S, f, tx, ty, d) {
  const tryTo = (ang) => { const nx = f.x + Math.cos(ang) * d, ny = f.y + Math.sin(ang) * d; return wallAt(S, Math.floor(nx), Math.floor(ny)) ? null : [nx, ny]; };
  const a0 = Math.atan2(ty - f.y, tx - f.x), len = Math.hypot(tx - f.x, ty - f.y);
  if (len <= d && !wallAt(S, Math.floor(tx), Math.floor(ty))) { f.x = tx; f.y = ty; return true; }
  for (const da of [0, 0.6, -0.6, 1.2, -1.2]) { const p = tryTo(a0 + da); if (p) { f.x = p[0]; f.y = p[1]; return false; } }
  const w = wallAt(S, Math.floor(f.x + Math.cos(a0) * d), Math.floor(f.y + Math.sin(a0) * d));
  if (w) {
    w.hold = (w.hold == null ? wallHold(w) : w.hold) - f.n * FOES[f.kind].each * 6;
    if (!f.batter) { f.batter = 1; note(S, `${FOES[f.kind].name} are battering at the ${BUILDINGS.wall.levels[w.level].name.toLowerCase()}.`, 'bad', 'alarm'); }
    if (w.hold <= 0) { w.hold = 0; w.breached = true; note(S, `The ${FOES[f.kind].name.toLowerCase()} broke through the ${BUILDINGS.wall.levels[w.level].name.toLowerCase()}. Tap it to mend it.`, 'bad', 'raid'); }
  }
  return false;
}
function defenseDaily(S, r) {
  for (const b of S.buildings) {
    if (b.kind !== 'archers' || !(b.work <= 0 || b.level > 0) || b.fire > 0) continue;
    const L = BUILDINGS.archers.levels[b.work <= 0 ? b.level : b.level - 1];
    let shots = L.shots;
    for (const f of [...S.foes]) {
      if (shots <= 0) break;
      if (!seenFoe(S, f) || Math.hypot(b.x + 0.5 - f.x, b.y + 0.5 - f.y) > L.range) continue;
      shots--;
      if (r() > 0.55) continue;
      f.n -= 1; S.totals.shot = (S.totals.shot || 0) + 1;
      if (f.n <= 0) { S.foes = S.foes.filter((o) => o !== f); S.totals.turned++; note(S, `The archers brought down the last of the ${FOES[f.kind].name.toLowerCase()}.`, 'good', 'victory'); }
    }
  }
  for (const f of [...S.foes]) if (f.kind !== 'augers' && onStakes(S, f.x, f.y) && r() < 0.4) { f.n -= 1; if (f.n <= 0) { S.foes = S.foes.filter((o) => o !== f); note(S, `The stakes finished the last of the ${FOES[f.kind].name.toLowerCase()}.`, 'good', 'victory'); } }
}
export const MEND_WALL = { crowns: 4, timber: 6 };
export function mendWall(S, b) {
  if (!b || b.kind !== 'wall' || (!b.breached && (b.hold == null || b.hold >= wallHold(b))) || !canAfford(S, MEND_WALL)) return false;
  pay(S, MEND_WALL); b.breached = false; b.hold = wallHold(b); return true;
}
function towerShots(S, r) {
  for (const t of S.towers || []) {
    if (!t.fixed) continue;
    for (const f of [...S.foes]) {
      if (f.kind !== 'augers' || Math.hypot(t.x + 0.5 - f.x, t.y + 0.5 - f.y) > TOWER.range || r() > TOWER.hit) continue;
      f.n -= 1; t.shot = (t.shot || 0) + 1; S.totals.shot = (S.totals.shot || 0) + 1;
      if (f.n <= 0) { S.foes = S.foes.filter((o) => o !== f); note(S, 'The watch on the old tower brought down the last of an Auger flock.', 'good', 'eyrie'); }
    }
  }
}
export function setupHolds(S) {
  const r = rng(S.seed * 53 + 11);
  const k = keepOf(S);
  const spots = [];
  for (let y = 1; y < MAP_H - 1; y++) for (let x = 1; x < MAP_W - 6; x++) {
    const t = tileAt(S, x, y), d = Math.hypot(x - k.x, y - k.y);
    if ((t === 'hill' || t === 'grass') && d >= 8 && d <= 13 && !(S.eyries || []).some((e) => Math.hypot(e.x - x, e.y - y) < 5)) spots.push([x, y]);
  }
  S.holds = [];
  for (let i = 0; i < mapOf(S).holds && spots.length; i++) {
    let j = Math.floor(r() * spots.length);
    for (let tries = 0; tries < 30 && S.holds.some((h) => Math.hypot(h.x - spots[j][0], h.y - spots[j][1]) < (mapOf(S).holds > 2 ? 6 : 9)); tries++) j = Math.floor(r() * spots.length);
    const [x, y] = spots.splice(j, 1)[0];
    const left = RELIC_ORDER.filter((k) => !S.holds.some((h) => h.relic === k));
    S.holds.push({ id: S.unitId++, x, y, cleared: false, relic: left[Math.floor(r() * left.length)] });
  }
}
function setupThreats(S) {
  const r = rng(S.seed * 31 + 7);
  const k = keepOf(S);
  S.wither = [];
  for (let y = 0; y < MAP_H; y++) S.wither.push(1 + noise(0.5, y * 0.35, S.seed + 91) * 1.5);
  // Two eyries on rock or hills well outside the first border, away from the Wither's side.
  const spots = [];
  for (let y = 0; y < MAP_H; y++) for (let x = 0; x < MAP_W - 6; x++) {
    const t = tileAt(S, x, y), d = Math.hypot(x - k.x, y - k.y);
    if ((t === 'rock' || t === 'hill') && d >= 9 && d <= 14) spots.push([x, y]);
  }
  S.eyries = [];
  for (let i = 0; i < mapOf(S).eyries && spots.length; i++) {
    let j = Math.floor(r() * spots.length);
    // keep the two apart
    for (let tries = 0; tries < 20 && S.eyries.some((e) => Math.hypot(e.x - spots[j][0], e.y - spots[j][1]) < (mapOf(S).eyries > 2 ? 6 : 8)); tries++) j = Math.floor(r() * spots.length);
    const [x, y] = spots.splice(j, 1)[0];
    S.eyries.push({ id: S.unitId++, x, y, cleared: false });
  }
  S.raidIn = 7 * 22; // the first flock comes at harvest in year one
}
// A flock or wanderers are seen once near the Reach, or from the start with The Fox on the rooftops.
export const seenFoe = (S, f) => { if (bonus(S, 'watch') > 0) return true; if ((S.towers || []).some((t) => t.fixed && Math.hypot(t.x - f.x, t.y - f.y) <= TOWER.see)) return true; const k = keepOf(S); return Math.hypot(f.x - k.x - 1, f.y - k.y - 1) <= reachRadius(S) + 4; };
export const inForest = (S, x, y) => liveForest(S, Math.round(x), Math.round(y)) || (tileAt(S, Math.round(x), Math.round(y)) === 'forest' && !withered(S, Math.round(x), Math.round(y)));
// What each band is made of: the folk mustered from one kind of work bring that work's skills. All drafts.
// vs: strength against Augers, gray wanderers, an eyrie or an old hold; forest: more among trees; speed; heal: health back each day.
export const CALLINGS = {
  farmhands: { name: 'Farmhands', from: null, cost: 40, blurb: 'Pitchforks and flails. Cheap to muster and steady.', heal: 3, vs: {} },
  woodcutters: { name: 'Woodcutters', from: 'woodcut', cost: 50, blurb: 'Axes and hard hands. Much stronger among trees.', forest: 0.35, vs: {} },
  quarrymen: { name: 'Quarrymen', from: 'quarry', cost: 55, blurb: 'Hammers and picks. They break stone golems even without forged steel.', vs: { hold: 1.6 }, stone: true },
  hunters: { name: 'Hunters', from: 'lodge', cost: 60, blurb: 'Gideon\u2019s bowmen. They bring down flyers and wolves.', vs: { augers: 1.5, eyrie: 1.3, wolves: 1.5 } },
  dockhands: { name: 'Dockhands', from: 'dock', cost: 55, blurb: 'Hooks, nets and quick feet. Fast, and good against flocks.', speed: 1.3, vs: { augers: 1.25 } },
  scouts: { name: 'Scouts', from: 'roofs', cost: 55, blurb: 'The Fox\u2019s watchers. The fastest band in the Reach.', speed: 1.5, vs: { augers: 1.1 } },
  smiths: { name: 'Smiths', from: 'forge', cost: 70, blurb: 'Erwin\u2019s smiths in their own mail. Hit hard and get hurt less.', pow: 1.15, hurt: 0.8, stone: true, vs: {} },
  wardens: { name: 'Keepers\u2019 wardens', from: 'keepers', cost: 50, blurb: 'Staves and patience. Best with gray wanderers, and they mend fast.', heal: 6, vs: { processed: 1.5 } },
};
export const CALLING_ORDER = ['farmhands', 'woodcutters', 'quarrymen', 'hunters', 'dockhands', 'scouts', 'smiths', 'wardens'];
// Gear each band can be given, step by step. Names, costs and numbers are drafts.
export const GEAR = {
  arms: { name: 'Arms', tiers: [
    { name: 'Pitchforks and clubs', pow: 1, text: 'What folk brought from home.' },
    { name: 'Spears', pow: 1.25, cost: { crowns: 30, timber: 15 }, text: 'Ash spears from the woodcutters.' },
    { name: 'Iron spears and axes', pow: 1.55, cost: { crowns: 60, timber: 10, ore: 15 }, forge: 0, text: 'Iron heads from a forge-yard. Bites stone.' },
    { name: 'Erwin\u2019s steel', pow: 1.9, cost: { crowns: 120, timber: 10, ore: 30 }, forge: 1, text: 'Steel that never breaks, from a smithy row.' },
    { name: 'Star-iron blades', pow: 2.4, cost: { crowns: 150, timber: 0, ore: 10 }, forge: 1, star: true, text: 'Forged from the fallen star. Only one band can carry them.' },
  ] },
  armour: { name: 'Armor', tiers: [
    { name: 'Homespun', hurt: 1, text: 'Wool and leather aprons.' },
    { name: 'Padded jerkins', hurt: 0.8, cost: { crowns: 25, timber: 10 }, text: 'Quilted coats that take a blow.' },
    { name: 'Mail shirts', hurt: 0.62, cost: { crowns: 70, timber: 0, ore: 20 }, forge: 0, text: 'Riveted rings from a forge-yard.' },
    { name: 'Plate and helms', hurt: 0.45, cost: { crowns: 140, timber: 0, ore: 35 }, forge: 2, text: 'Full plate from a great forge.' },
  ] },
  kit: { name: 'Boots and packs', tiers: [
    { name: 'Bare feet and bundles', speed: 1, text: 'They walk where they must.' },
    { name: 'Good boots', speed: 1.15, cost: { crowns: 20, timber: 5 }, text: 'Stout boots for the long roads.' },
    { name: 'Pack ponies', speed: 1.3, cost: { crowns: 60, timber: 0 }, market: true, text: 'Ponies from the market carry the load.' },
  ] },
};
export const GEAR_ORDER = ['arms', 'armour', 'kit'];
// Bands that win fights grow seasoned, then veteran.
export const RANKS = [{ name: 'Green', wins: 0, pow: 1 }, { name: 'Seasoned', wins: 2, pow: 1.1 }, { name: 'Veteran', wins: 5, pow: 1.2 }];
export const callingOf = (b) => CALLINGS[b.calling] || CALLINGS.farmhands;
// The training ground for a band's kind, and how much it adds (0 without one).
export const disciplineOf = (b) => Object.keys(DISCIPLINES).find((k) => DISCIPLINES[k].callings.includes(b.calling || 'farmhands')) || 'foot';
export function drillOf(S, calling) {
  const d = DISCIPLINES[disciplineOf({ calling })], y = S.buildings.find((o) => o.kind === d.at);
  if (!y) return 0;
  const l = y.fire > 0 ? null : y.work <= 0 ? BUILDINGS[y.kind].levels[y.level] : y.level > 0 ? BUILDINGS[y.kind].levels[y.level - 1] : null;
  return (l && l.drill) || 0;
}
// Heroes who ride with a band. One hero to a band; only heroes who have settled in the Reach. Drafts.
export const HERO_BATTLE = {
  erwin: { pow: 1.35, hurt: 0.85, text: 'Fights at the front with a smith\u2019s hammer. The band hits much harder and gets hurt less.' },
  gideon: { pow: 1.12, forest: 0.3, vs: { wolves: 1.2 }, text: 'Leads them through the trees. Stronger, far stronger in forest, and good against wolves.' },
  fox: { pow: 1.12, speed: 1.35, text: 'Scouts ahead and slips round behind the foe. Not a fighter, but the band moves faster and strikes first.' },
  simonus: { pow: 1.05, hurt: 0.85, song: true, text: 'Sings them on. They get hurt less, and gray wanderers they meet remember themselves.' },
  gerren: { hurt: 0.6, heal: 5, turn: true, text: 'Tends the hurt on the field. Fewer fall, the band mends fast, and wanderers are brought back.' },
  pike: { pow: 1.05, crowns: 15, text: 'Pike and Galley pick over every field the band wins, for 15 crowns a win.' },
};
export const heroWith = (b) => (b && b.hero && HERO_BATTLE[b.hero]) || {};
// v0.23 (drafts): how a band fights. Bold hits harder and gets hurt more; careful the other way about.
export const STANCES = {
  bold: { name: 'Bold', pow: 1.15, hurt: 1.35, text: 'Hit hard and fast. Stronger, but more get hurt.' },
  steady: { name: 'Steady', pow: 1, hurt: 1, text: 'Hold the line and keep their heads.' },
  careful: { name: 'Careful', pow: 0.9, hurt: 0.6, text: 'Keep their shields up. A little weaker, but far fewer get hurt.' },
};
export const STANCE_ORDER = ['bold', 'steady', 'careful'];
export const stanceOf = (b) => STANCES[(b && b.stance) || 'steady'] || STANCES.steady;
export function setStance(S, b, st) { if (!b || !STANCES[st]) return false; b.stance = st; return true; }
export function heroRideWhyNot(S, b, h) {
  if (!HERO_BATTLE[h]) return 'Not a hero.';
  if (!S.heroes || !S.heroes[h]) return 'Not in the Reach yet.';
  const o = S.bands.find((x) => x !== b && x.hero === h);
  if (o) return `Rides with ${o.name}.`;
  return '';
}
export function setBandHero(S, b, h) {
  if (!b) return false;
  if (h == null) { if (b.hero) note(S, `${HEROES[b.hero].name} goes back to the quarter.`, 'info'); b.hero = null; return true; }
  if (heroRideWhyNot(S, b, h)) return false;
  b.hero = h; note(S, `${HEROES[h].name} rides with ${b.name}.`, 'good', 'horn');
  return true;
}
// Each fight is written down blow by blow for the battle scene: both sides' numbers before and after.
export const BATTLE_KEEP = 4;
function battleOpen(S, side) { return side.map((o) => ({ id: o.id, name: o.name, calling: o.calling, hero: o.hero || null, men: o.men, hp: o.hp })); }
function battleClose(S, kind, foe, at, snap, n0, n1, won) {
  const sides = snap.map((a) => { const o = S.bands.find((x) => x.id === a.id); return { ...a, men1: o ? o.men : 0, hp1: o ? o.hp : 0 }; });
  if (!Array.isArray(S.battles)) S.battles = [];
  S.battleId = (S.battleId || 0) + 1;
  S.battles.push({ id: S.battleId, kind, foe, x: at.x, y: at.y, sides, n0, n1, won, day: S.day, year: S.year, seed: (S.seed + S.day * 31) >>> 0 });
  if (S.battles.length > BATTLE_KEEP) S.battles.shift();
  if (won) for (const a of snap) { const o = S.bands.find((x) => x.id === a.id); const H = heroWith(o); if (H.crowns) { S.crowns += H.crowns; clampCrowns(S); note(S, `Pike and Galley brought back ${H.crowns} crowns from the field.`, 'good', 'coin'); } }
}
export const gearOf = (b, slot) => GEAR[slot].tiers[Math.min(GEAR[slot].tiers.length - 1, Math.max(0, (b.gear && b.gear[slot]) || 0))];
export const rankOf = (b) => { let r = RANKS[0]; for (const k of RANKS) if ((b.wins || 0) >= k.wins) r = k; return r; };
export const bandSpeed = (b) => (callingOf(b).speed || 1) * (gearOf(b, 'kit').speed || 1) * (heroWith(b).speed || 1);
export const bandHurt = (b) => (gearOf(b, 'armour').hurt || 1) * (callingOf(b).hurt || 1) * (heroWith(b).hurt || 1) * stanceOf(b).hurt;
// A band can break stone with forged arms, a forge-yard's tools, or a calling that knows stone.
export const breaksStone = (S, b) => bonus(S, 'tools') > 0 || ((b.gear && b.gear.arms) || 0) >= 2 || !!callingOf(b).stone;
export const bandPower = (S, b, vs = null) => {
  const C = callingOf(b);
  const H = heroWith(b);
  const forest = inForest(S, b.x, b.y) ? 1 + bonus(S, 'forest') + (C.forest || 0) + (H.forest || 0) : 1;
  const against = (nearWall(S, b.x, b.y) ? 1.25 : 1) * stanceOf(b).pow * (H.pow || 1) * (1 + drillOf(S, b.calling)) * (vs && H.vs && H.vs[vs] || 1) * (vs ? (C.vs[vs] || 1) * (vs === 'hold' && !breaksStone(S, b) ? HOLD.unforged : 1) : 1);
  return lordGift(S, 'arms') * (lordCharging(S) ? 1.5 : 1) * b.men * BAND.each * (1 + 2 * bonus(S, 'tools')) * (0.4 + 0.6 * b.hp / 100) * forest * (gearOf(b, 'arms').pow || 1) * (C.pow || 1) * rankOf(b).pow * (1 + 0.05 * bandSkill(S, b)) * (1 + relicBonus(S, 'bands')) * against;
};
// Why a band can't take the next step of a kind of gear, or ''.
export function gearWhyNot(S, b, slot) {
  const lv = (b.gear && b.gear[slot]) || 0, next = GEAR[slot].tiers[lv + 1];
  if (!next) return 'The best there is.';
  if (b.train > 0) return 'Still training.';
  if (next.star && !(S.starIron > 0)) return S.starUsed ? 'Only one band can carry it.' : 'Needs star-iron from a fallen star.';
  if (next.forge != null) { const f = S.buildings.find((o) => o.kind === 'forge' && (o.work <= 0 || o.level > 0)); const fl = f ? (f.work <= 0 ? f.level : f.level - 1) : -1; if (fl < next.forge) return `Needs a ${BUILDINGS.forge.levels[next.forge].name.toLowerCase()}.`; }
  if (next.market && !S.buildings.some((o) => o.kind === 'market' && (o.work <= 0 || o.level > 0))) return 'Needs a market.';
  if (!canAfford(S, next.cost)) return 'Not enough in the stores.';
  return '';
}
export function upgradeGear(S, b, slot) {
  if (gearWhyNot(S, b, slot)) return false;
  b.gear = { arms: 0, armour: 0, kit: 0, ...(b.gear || {}) };
  const next = GEAR[slot].tiers[b.gear[slot] + 1];
  pay(S, next.cost);
  if (next.star) { S.starIron = 0; S.starUsed = true; }
  b.gear[slot]++;
  note(S, `${b.name} now has ${next.name.toLowerCase()}.`, 'info', 'upgrade');
  return true;
}
export const foePower = (f) => f.n * FOES[f.kind].each;
export const eyriePower = (S) => EYRIE.base + EYRIE.perYear * (S.year - 1);
// Why a band can't be mustered now ('' if it can). With a calling, also whether that work is in the Reach.
export function musterWhyNot(S, calling = 'farmhands') {
  if (S.phase !== 'play') return 'Not now.';
  if (S.bands.length >= BAND.max) return `The Reach can keep ${BAND.max} bands.`;
  if (S.people < 20) return 'Needs 20 folk in the Reach.';
  if (bandMen(S) + BAND.men > S.people / 2) return 'Half the Reach must stay at work.';
  const C = CALLINGS[calling] || CALLINGS.farmhands;
  if (C.from && !S.buildings.some((o) => o.kind === C.from && (o.work <= 0 || o.level > 0))) return `Needs a ${BUILDINGS[C.from].name.toLowerCase()}.`;
  if (S.crowns < C.cost) return `Needs ${C.cost} crowns.`;
  return '';
}
// A training ground for the band's kind shortens its training: by 1, 3 or 4 days.
export const musterDays = (S, calling) => Math.max(3, BAND.days - Math.round(drillOf(S, calling) * 16));
export function muster(S, calling = 'farmhands') {
  if (!CALLINGS[calling]) calling = 'farmhands';
  if (musterWhyNot(S, calling)) return null;
  const k = keepOf(S), C = CALLINGS[calling];
  S.crowns -= C.cost; S.totals.spent += C.cost;
  const used = new Set(S.bands.map((b) => b.name));
  const name = BAND_NAMES.find((n) => !used.has(n)) || `Band ${S.unitId}`;
  const b = { id: S.unitId++, name, calling, gear: { arms: 0, armour: 0, kit: 0 }, wins: 0, men: BAND.men, hp: 100, x: k.x + 1, y: k.y + 2.2, tx: null, ty: null, ox: k.x + 1, oy: k.y + 2.2, train: musterDays(S, calling), goal: null, hero: null };
  S.bands.push(b);
  note(S, `${name} (${C.name.toLowerCase()}) begins training at the keep.`, 'info', 'muster');
  return b;
}
// A win makes a band more seasoned, and says so when it reaches a new rank.
function won(S, side) {
  for (const o of side) {
    const before = rankOf(o);
    o.wins = (o.wins || 0) + 1;
    const after = rankOf(o);
    if (after !== before) note(S, `${o.name} is ${after.name.toLowerCase()} now, and fights better for it.`, 'good', 'horn');
  }
}
// When folk leave, bands give up men so that at least half the Reach is left to work.
function trimBands(S) {
  while (S.bands.length && bandMen(S) > S.people / 2) {
    const b = S.bands.reduce((a, c) => (c.men > a.men ? c : a));
    b.men--;
    if (b.men <= 0) { S.bands = S.bands.filter((o) => o !== b); note(S, `${b.name} has broken up. Its folk are needed at home.`, 'bad', 'sad'); }
  }
}
export function disband(S, b) {
  S.bands = S.bands.filter((o) => o !== b);
  note(S, `${b.name} lays down its arms and goes back to work.`, 'info');
}
// Send a band to a tile. goal can name a foe or an eyrie to go after.
export function sendBand(S, b, x, y, goal = null) {
  if (!b || b.train > 0) return false;
  b.tx = x; b.ty = y; b.goal = goal;
  return true;
}
const step = (u, tx, ty, d) => {
  const dx = tx - u.x, dy = ty - u.y, len = Math.hypot(dx, dy);
  if (len <= d) { u.x = tx; u.y = ty; return true; }
  u.x += dx / len * d; u.y += dy / len * d; return false;
};
function fight(S, b, f) {
  const r = rng(S.seed + S.day * 13 + b.id * 7 + f.id)();
  // every ready band close by joins the fight
  const side = S.bands.filter((o) => o.train <= 0 && Math.hypot(o.x - f.x, o.y - f.y) < 1.6);
  const bp = side.reduce((n, o) => n + bandPower(S, o, f.kind), 0) * (0.85 + r * 0.3), fp = foePower(f);
  const snap = battleOpen(S, side), n0 = f.n, at = { x: f.x, y: f.y }, win = bp >= fp;
  for (const o of side) if (o !== b) o.hp = Math.max(10, o.hp - Math.round(30 * fp / bp * bandHurt(o)));
  const k = keepOf(S);
  if (bp >= fp) {
    won(S, side);
    b.hp = Math.max(10, b.hp - Math.round(45 * fp / bp * bandHurt(b)));
    const lost = fp / bp > 0.75 && bandHurt(b) > 0.5 ? 1 : 0;
    if (lost) { b.men -= lost; S.people -= lost; S.totals.fell += lost; }
    if (f.kind === 'augers') {
      S.totals.turned++; S.life.turned++; lordXp(S, 10);
      note(S, `${b.name} drove off ${f.n} Augers${lost ? `. One of the band fell` : ''}.`, 'good', 'victory');
    } else if (f.kind === 'wolves') {
      S.totals.turned++; S.life.turned++;
      note(S, `${b.name} drove ${f.n} wolves back into the woods${lost ? `. One of the band fell` : ''}.`, 'good', 'victory');
    } else {
      // Simonus's song brings the Processed back to themselves; without it they are led beyond the border.
      // Simonus's song or the Keepers bring the Processed back to themselves; without them they are led beyond the border.
      const song = bonus(S, 'song') > 0 || side.some((o) => heroWith(o).song), keep = bonus(S, 'turn') > 0 || side.some((o) => o.calling === 'wardens' || heroWith(o).turn);
      if (song || keep) {
        let n = Math.max(0, Math.min(f.n, beds(S) - S.people));
        while (n > 0 && !foodLasts(S, S.people + n).enough) n--;
        S.people += n; S.totals.brought += n; S.totals.arrived += n; S.life.brought += n;
        const how = song ? ['the hall', 'Simonus sang, and'] : ['the Keepers\u2019 house', 'Keeper Gerren sat with them, and'];
        note(S, n ? `${b.name} brought ${f.n} gray wanderers to ${how[0]}. ${how[1]} ${n} remembered themselves and stayed.` : `${b.name} brought the wanderers to ${how[0]}. They remembered themselves, but with no beds or grain to spare they went on west.`, 'good', 'victory');
      } else note(S, `${b.name} led ${f.n} gray wanderers gently out of the Reach. A minstrels\u2019 hall or a Keepers\u2019 house might have brought them back.`, 'info', 'victory');
    }
    if (f.kind !== 'augers') lordXp(S, 8);
    S.foes = S.foes.filter((o) => o !== f);
  } else {
    b.hp = Math.max(5, b.hp - Math.round(50 * bandHurt(b)));
    const lost = Math.min(b.men - 1, Math.round(2 * bandHurt(b)));
    b.men -= lost; S.people -= lost; S.totals.fell += lost;
    f.n = Math.max(1, Math.ceil(f.n * 0.6));
    note(S, `${b.name} was beaten back by the ${FOES[f.kind].name.toLowerCase()}. ${lost} fell. The band is going home to the keep.`, 'bad', 'defeat');
    b.tx = k.x + 1; b.ty = k.y + 2.2; b.goal = null;
  }
  battleClose(S, 'foe', f.kind, at, snap, n0, win ? 0 : f.n, win);
}
function assault(S, b, e) {
  const r = rng(S.seed + S.day * 17 + b.id * 5 + e.id)();
  // every band at the eyrie joins in
  const side = S.bands.filter((o) => o.train <= 0 && Math.hypot(o.x - e.x - 0.5, o.y - e.y - 1.1) < 1.6);
  const bp = side.reduce((n, o) => n + bandPower(S, o, 'eyrie'), 0) * (0.85 + r * 0.3), ep = eyriePower(S);
  const snap = battleOpen(S, side), n0 = Math.round(ep), win = bp >= ep;
  const k = keepOf(S);
  for (const o of side) if (o !== b) { o.hp = Math.max(10, o.hp - Math.round(30 * bandHurt(o))); o.tx = k.x + 1; o.ty = k.y + 2.2; o.goal = null; }
  if (bp >= ep) {
    e.cleared = true; S.totals.eyries++; S.life.eyries++; lordXp(S, 40);
    won(S, side);
    b.hp = Math.max(10, b.hp - Math.round(40 * bandHurt(b)));
    S.crowns += EYRIE.reward; clampCrowns(S);
    note(S, `${side.length > 1 ? 'Your bands' : b.name} broke the Auger eyrie and brought back ${EYRIE.reward} crowns of what the flock had taken.`, 'good', 'eyrie');
  } else {
    b.hp = Math.max(5, b.hp - Math.round(55 * bandHurt(b)));
    const lost = Math.min(b.men - 1, Math.round(3 * bandHurt(b)));
    b.men -= lost; S.people -= lost; S.totals.fell += lost;
    note(S, `The eyrie was too strong for ${b.name}. ${lost} fell. Better gear from a forge-yard, or two bands, might break it.`, 'bad', 'defeat');
  }
  b.tx = k.x + 1; b.ty = k.y + 2.2; b.goal = null;
  battleClose(S, 'eyrie', 'augers', { x: e.x + 0.5, y: e.y + 1 }, snap, n0, win ? 0 : Math.max(1, Math.round(n0 * (1 - bp / ep * 0.6))), win);
}
function assaultHold(S, b, h) {
  const r = rng(S.seed + S.day * 19 + b.id * 3 + h.id)();
  const side = S.bands.filter((o) => o.train <= 0 && Math.hypot(o.x - h.x - 0.5, o.y - h.y - 1.1) < 1.6);
  const forged = side.some((o) => breaksStone(S, o));
  const bp = side.reduce((n, o) => n + bandPower(S, o, 'hold'), 0) * (0.85 + r * 0.3), hp = holdPower(S);
  const snap = battleOpen(S, side), n0 = HOLD.golems + Math.floor((S.year - 1) / 2), win = bp >= hp;
  const k = keepOf(S);
  for (const o of side) if (o !== b) { o.hp = Math.max(10, o.hp - Math.round(30 * bandHurt(o))); o.tx = k.x + 1; o.ty = k.y + 2.2; o.goal = null; }
  if (bp >= hp) {
    h.cleared = true; S.totals.holds = (S.totals.holds || 0) + 1; S.life.holds = (S.life.holds || 0) + 1; lordXp(S, 40);
    won(S, side);
    b.hp = Math.max(10, b.hp - Math.round(45 * bandHurt(b)));
    S.crowns += HOLD.crowns; clampCrowns(S); S.stone += HOLD.stone; S.totals.stone += HOLD.stone;
    note(S, `${side.length > 1 ? 'Your bands' : b.name} broke the stone golems at the old hold, and brought back ${HOLD.stone} cut stone and ${HOLD.crowns} old crowns.`, 'good', 'eyrie');
    if (h.relic && RELICS[h.relic] && !S.relics.includes(h.relic)) { S.relics.push(h.relic); S.scenes.push({ kind: 'relic', relic: h.relic }); note(S, `In the hold's vault: ${RELICS[h.relic].name}. ${RELICS[h.relic].text}`, 'good', 'title'); }
    if (S.heroes.erwin) { note(S, 'Erwin: \u201cThat\u2019s good old stone. Whoever built that hold knew their trade.\u201d', 'hero', null, 'erwin-hold'); S.log[S.log.length - 1].hero = 'erwin'; }
  } else {
    b.hp = Math.max(5, b.hp - Math.round(55 * bandHurt(b)));
    const lost = Math.min(b.men - 1, Math.round(2 * bandHurt(b)));
    b.men -= lost; S.people -= lost; S.totals.fell += lost;
    note(S, `The golems held the old hold against ${b.name}. ${lost} fell. ${forged ? 'Two bands together might break them.' : 'Only forged steel bites stone. Iron arms, a forge-yard, quarrymen or smiths would break them.'}`, 'bad', 'defeat');
  }
  b.tx = k.x + 1; b.ty = k.y + 2.2; b.goal = null;
  battleClose(S, 'hold', 'golems', { x: h.x + 0.5, y: h.y + 1 }, snap, n0, win ? 0 : Math.max(1, Math.round(n0 * (1 - bp / hp * 0.6))), win);
}
// Everything that moves, each day: bands, flocks and wanderers. ox/oy keep yesterday's place for drawing.
function unitsDaily(S) {
  const k = keepOf(S);
  const winter = WINTER_MONTHS.includes(monthOf(S));
  for (const b of S.bands) {
    b.ox = b.x; b.oy = b.y;
    if (b.train > 0) { b.train = Math.max(0, b.train - 1); if (b.train === 0) note(S, `${b.name} is trained and ready. Tap the band to send it.`, 'good', 'horn'); continue; }
    const home = Math.hypot(b.x - k.x - 1, b.y - k.y - 1) < 2.5;
    const heal = bonus(S, 'heal');
    const ch = (callingOf(b).heal || 0) + (heroWith(b).heal || 0);
    b.hp = Math.min(100, b.hp + (home ? 12 + heal + ch : 3 + heal / 2 + ch / 2));
    // at the keep, idle folk fill the band's empty places, one a day
    if (home && b.men < BAND.men && bandMen(S) < S.people / 2 - 1) b.men++;
    if (b.goal && b.goal.kind === 'foe') {
      const f = S.foes.find((o) => o.id === b.goal.id);
      if (!f) { b.goal = null; }
      else if (f.kind === 'augers') { const t = S.buildings.find((o) => o.id === f.target) || k; b.tx = t.x + 0.5; b.ty = t.y + 1.2; }
      else { b.tx = f.x; b.ty = f.y; }
    }
    if (b.tx != null) {
      const there = step(b, b.tx, b.ty, BAND.speed * bandSpeed(b) * (winter ? 0.75 : 1) * WEAR.speed[wayAt(S, b.x, b.y)]);
      if (there) {
        if (b.goal && b.goal.kind === 'eyrie') { const e = S.eyries.find((o) => o.id === b.goal.id); if (e && !e.cleared) assault(S, b, e); }
        if (b.goal && b.goal.kind === 'hold') { const h = S.holds.find((o) => o.id === b.goal.id); if (h && !h.cleared) assaultHold(S, b, h); }
        if (b.goal && b.goal.kind === 'star') { starReached(S, b); const k2 = keepOf(S); b.goal = null; b.tx = k2.x + 1; b.ty = k2.y + 2.2; }
        if (b.tx != null && Math.hypot(b.x - b.tx, b.y - b.ty) < 0.01) { b.tx = null; b.ty = null; }
      }
    }
  }
  if ((S.towers || []).some((t) => t.fixed) && S.foes.length) towerShots(S, rng(S.seed * 3 + S.year * 977 + S.day * 7));
  if (S.foes.length) defenseDaily(S, rng(S.seed * 5 + S.year * 613 + S.day * 11));
  for (const f of S.foes) {
    f.ox = f.x; f.oy = f.y;
    const tgt = f.target != null ? S.buildings.find((o) => o.id === f.target) || k : k;
    const fs = FOES[f.kind].speed * (f.kind !== 'augers' && onStakes(S, f.x, f.y) ? 0.5 : 1);
    const there = f.kind === 'augers' ? step(f, tgt.x + 0.5, tgt.y + 0.5, fs) : footStep(S, f, tgt.x + 0.5, tgt.y + 0.5, fs);
    if (!f.warned && seenFoe(S, f)) {
      f.warned = true;
      note(S, f.kind === 'augers' ? `Augers are in sight, heading for the ${BUILDINGS[tgt.kind].levels[tgt.level].name.toLowerCase()}.` : f.kind === 'wolves' ? `Wolves are out of the woods, heading for the ${BUILDINGS[tgt.kind].levels[tgt.level].name.toLowerCase()}.` : 'Gray wanderers are in sight, walking toward the keep.', 'warn', 'alarm');
    }
    if (there) f.arrived = true;
  }
  // meetings
  for (const b of [...S.bands]) {
    if (b.train > 0) continue;
    for (const f of [...S.foes]) {
      if (!S.foes.includes(f) || !S.bands.includes(b)) continue;
      if (Math.hypot(b.x - f.x, b.y - f.y) < 1.2) fight(S, b, f);
    }
  }
  // what got through
  for (const f of [...S.foes]) {
    if (!f.arrived) continue;
    S.foes = S.foes.filter((o) => o !== f);
    if (f.kind === 'augers') {
      const take = Math.min(Math.round(S.grain), f.n * 10);
      S.grain -= take; S.totals.stolen += take; S.totals.raids++;
      const tgt = S.buildings.find((o) => o.id === f.target);
      if (tgt && tgt.kind !== 'keep') tgt.cond = Math.max(0, tgt.cond - 25);
      note(S, `Augers struck${tgt ? ` the ${BUILDINGS[tgt.kind].levels[tgt.level].name.toLowerCase()}` : ''} and carried off ${take} grain.`, 'bad', 'raid');
    } else if (f.kind === 'wolves') {
      const tgt = S.buildings.find((o) => o.id === f.target);
      if (tgt && tgt.kind !== 'keep') tgt.cond = Math.max(0, tgt.cond - 35);
      const take = Math.min(Math.round(S.grain), f.n * 6);
      S.grain -= take; S.totals.wolves = (S.totals.wolves || 0) + 1; S.mood = Math.max(0, S.mood - 3);
      note(S, `Wolves got into the ${tgt ? BUILDINGS[tgt.kind].levels[tgt.level].name.toLowerCase() : 'flocks'} and killed sheep worth ${take} grain (\u2212${take} grain, \u22123 content).`, 'bad', 'raid');
    } else {
      S.mood = Math.max(0, S.mood - 6);
      note(S, 'The gray wanderers drifted through the Reach and out again. Folk are shaken (\u22126 content).', 'bad', 'sad');
    }
  }
}

// ---------- the lord of the keep ----------
// The player's own character: a name, Lord or Lady, and one of four callings. The lord grows with the Reach,
// earning experience as it is built, defended and held, and gains a level at each mark up to ten. Each calling
// helps all the time (a passive gift that grows with each level) and has three deeds the lord can do, the second
// and third learned at levels 4 and 7, each with a rest of some days before it can be done again.
// Callings, gifts, deeds and numbers are all drafts.
export const LORD_XP = [0, 30, 75, 135, 210, 300, 410, 540, 690, 860];
export const LORD_MAX = LORD_XP.length;
export const LORD_NAMES = ['Aldric', 'Maren', 'Tobin', 'Isolde', 'Corwen', 'Elspeth', 'Bram', 'Wynn', 'Hollis', 'Rowan', 'Edda', 'Garrick'];
export const LORD_CLASSES = {
  steward: { name: 'Steward', icon: 'ic-papers', blurb: 'Keeps the ledgers. The Reach pays more tithe and less upkeep.',
    gift: 'tithe', per: 0.03, giftText: (v) => `Tithe up by ${v} in 100, upkeep down by ${v} in 100`,
    deeds: [
      { id: 'marketday', name: 'Market day', lv: 1, rest: 28, text: 'Call a market day at the keep: crowns from every household, 3 for each of the folk.' },
      { id: 'goodwill', name: 'Open the hall', lv: 4, rest: 42, text: 'Feed and hear the folk at the keep. Spirits rise by 12.' },
      { id: 'audit', name: 'Mend the ledgers', lv: 7, rest: 70, text: 'Every worn building is mended halfway back to whole.' },
    ] },
  marshal: { name: 'Marshal', icon: 'ic-muster-banner', blurb: 'A soldier. Bands fight harder and heal faster.',
    gift: 'arms', per: 0.04, giftText: (v) => `Bands fight ${v} in 100 harder`,
    deeds: [
      { id: 'rally', name: 'Rally the bands', lv: 1, rest: 21, text: 'Every band is healed to full.' },
      { id: 'drill', name: 'Hard drill', lv: 4, rest: 35, text: 'Every band still training is ready at once.' },
      { id: 'charge', name: 'Lead the charge', lv: 7, rest: 56, text: 'For the next 7 days, bands fight half again as hard.' },
    ] },
  mason: { name: 'Master builder', icon: 'ic-stoneblock', blurb: 'Grew up among masons. Building goes faster and buildings wear more slowly.',
    gift: 'build', per: 0.05, giftText: (v) => `Building ${v} in 100 faster`,
    deeds: [
      { id: 'allhands', name: 'All hands', lv: 1, rest: 28, text: 'Every building site jumps ahead by 4 days of work.' },
      { id: 'stonerun', name: 'Stone from the old walls', lv: 4, rest: 42, text: 'Bring in 60 stone from the ruins in the Reach.' },
      { id: 'mendall', name: 'Mend the Reach', lv: 7, rest: 70, text: 'Every building in the Reach is mended to whole.' },
    ] },
  woodward: { name: 'Woodward', icon: 'ic-seed', blurb: 'Knows field and forest. Harvests and timber grow, and fires catch less often.',
    gift: 'land', per: 0.03, giftText: (v) => `Harvests and timber up by ${v} in 100`,
    deeds: [
      { id: 'gather', name: 'Gather the woods', lv: 1, rest: 21, text: 'Bring in 40 timber and 20 grain from the woods.' },
      { id: 'firebreak', name: 'Cut firebreaks', lv: 4, rest: 35, text: 'Every fire goes out, and none catch for 28 days.' },
      { id: 'greenward', name: 'Ward the green', lv: 7, rest: 84, text: 'Push the Wither back by a tile along the whole east.' },
    ] },
};
export const LORD_ORDER = ['steward', 'marshal', 'mason', 'woodward'];
export function newLord(name = 'Aldric', cls = 'steward', title = 'Lord') {
  return { name: String(name).slice(0, 18) || 'Aldric', title: title === 'Lady' ? 'Lady' : 'Lord', cls: LORD_CLASSES[cls] ? cls : 'steward', xp: 0, lv: 1, ready: {}, made: false, charge: 0, firebreak: 0 };
}
// The lord's painted portrait (pt-) or figure (fg-) for the calling, as a Lord or a Lady.
export const lordArt = (L, kind = 'pt') => `${kind}-${L && L.title === 'Lady' ? 'lady' : 'lord'}-${(L && LORD_CLASSES[L.cls]) ? L.cls : 'steward'}`;
export const lordName = (S) => (S.lord ? `${S.lord.title} ${S.lord.name}` : 'The lord');
export const lordClass = (S) => LORD_CLASSES[(S.lord && S.lord.cls) || 'steward'];
// The lord's passive gift for one kind of help, as a multiplier (1 when the calling doesn't give it).
export function lordGift(S, kind) {
  if (!S.lord) return 1;
  const C = LORD_CLASSES[S.lord.cls];
  return C && C.gift === kind ? 1 + C.per * S.lord.lv : 1;
}
export const lordGiftPct = (S) => Math.round(lordClass(S).per * (S.lord ? S.lord.lv : 1) * 100);
export function lordXp(S, n) {
  const L = S.lord; if (!L || n <= 0) return;
  L.xp += n;
  while (L.lv < LORD_MAX && L.xp >= LORD_XP[L.lv]) {
    L.lv++;
    const learned = lordClass(S).deeds.find((d) => d.lv === L.lv);
    note(S, `${lordName(S)} is now level ${L.lv}.${learned ? ` New deed: ${learned.name}.` : ''}`, 'good', 'levelup');
  }
}
export function lordDeeds(S) { return lordClass(S).deeds.map((d) => ({ ...d, locked: !S.lord || S.lord.lv < d.lv, waits: Math.max(0, ((S.lord && S.lord.ready[d.id]) || 0) - dayNo(S)) })); }
const dayNo = (S) => (S.year - 1) * DAYS_PER_YEAR + S.day;
export function lordDeedWhyNot(S, id) {
  const d = lordDeeds(S).find((o) => o.id === id);
  if (!d) return 'No such deed.';
  if (d.locked) return `Learned at level ${d.lv}.`;
  if (d.waits > 0) return `Ready in ${d.waits} day${d.waits === 1 ? '' : 's'}.`;
  if (S.phase !== 'play') return 'Not now.';
  if (id === 'rally' && !S.bands.some((b) => b.hp < 100)) return 'Every band is whole.';
  if (id === 'drill' && !S.bands.some((b) => b.train > 0)) return 'No band is training.';
  if (id === 'charge' && !S.bands.length) return 'There are no bands.';
  if (id === 'allhands' && !S.buildings.some((b) => b.work > 0)) return 'Nothing is being built.';
  if ((id === 'audit' || id === 'mendall') && !S.buildings.some((b) => b.kind !== 'keep' && b.work <= 0 && b.cond < 100)) return 'Nothing needs mending.';
  if (id === 'greenward' && witherDepth(S) <= 0.6) return 'The Wither is as far back as it goes.';
  return '';
}
export function lordDeed(S, id) {
  if (lordDeedWhyNot(S, id)) return false;
  const L = S.lord, d = lordClass(S).deeds.find((o) => o.id === id), who = lordName(S);
  if (id === 'marketday') { const n = S.people * 3; S.crowns += n; note(S, `${who} called a market day. ${n} crowns came in.`, 'good', 'coin'); }
  else if (id === 'goodwill') { S.mood = Math.min(100, S.mood + 12); note(S, `${who} opened the hall to the folk. Spirits are higher (+12 content).`, 'good', 'feast'); }
  else if (id === 'audit') { for (const b of S.buildings) if (b.kind !== 'keep' && b.work <= 0) b.cond = Math.min(100, b.cond + (100 - b.cond) / 2); note(S, `${who} went through the ledgers. Worn buildings are mended halfway.`, 'good', 'built'); }
  else if (id === 'rally') { for (const b of S.bands) b.hp = 100; note(S, `${who} rallied the bands. Every band is whole again.`, 'good', 'muster'); }
  else if (id === 'drill') { for (const b of S.bands) if (b.train > 0) b.train = 0; note(S, `${who} drilled the new bands hard. They are ready.`, 'good', 'muster'); }
  else if (id === 'charge') { L.charge = dayNo(S) + 7; note(S, `${who} rides with the bands. For 7 days they fight half again as hard.`, 'good', 'muster'); }
  else if (id === 'allhands') { for (const b of S.buildings) if (b.work > 0) { b.work = Math.max(0, b.work - 4); if (b.work <= 0) { b.work = 0; note(S, `${lvl(b).name} finished.`, 'info', 'built'); quarterDone(S, b); } } note(S, `${who} called all hands to the building sites.`, 'good', 'built'); }
  else if (id === 'stonerun') { S.stone = (S.stone || 0) + 60; note(S, `${who} brought 60 stone in from the old walls.`, 'good', 'built'); }
  else if (id === 'mendall') { for (const b of S.buildings) if (b.kind !== 'keep' && b.work <= 0) { b.cond = 100; b.burnt = false; } note(S, `${who} set every mason to work. The Reach is whole again.`, 'good', 'built'); }
  else if (id === 'gather') { S.timber += 40; S.grain = Math.min(store(S), S.grain + 20); note(S, `${who} led the folk into the woods. 40 timber and 20 grain came in.`, 'good', 'harvest'); }
  else if (id === 'firebreak') { for (const b of S.buildings) b.fire = 0; L.firebreak = dayNo(S) + 28; note(S, `${who} had firebreaks cut. No fire will catch for 28 days.`, 'good', 'splash'); }
  else if (id === 'greenward') { for (let y = 0; y < S.wither.length; y++) S.wither[y] = Math.max(0.5, S.wither[y] - 1); note(S, `${who} walked the east with the Keepers' blessing. The Wither drew back.`, 'good', 'wither'); }
  L.ready[id] = dayNo(S) + d.rest;
  return true;
}
export const lordCharging = (S) => !!(S.lord && S.lord.charge > dayNo(S));
export const lordFirebreak = (S) => !!(S.lord && S.lord.firebreak > dayNo(S));
// A lord for a Reach saved before lords existed: experience from the years already held and the folk gathered.
export function lordFor(S) {
  const L = newLord(LORD_NAMES[S.seed % LORD_NAMES.length], 'steward');
  L.xp = 25 * Math.max(0, S.year - 1) + Math.round(S.people);
  while (L.lv < LORD_MAX && L.xp >= LORD_XP[L.lv]) L.lv++;
  return L;
}
// Each Restday: the Wither moves, and new flocks and wanderers set out.
function threatsWeekly(S) {
  const m = monthOf(S);
  const r = rng(S.seed * 7 + S.year * 1000 + S.day);
  // The Wither: creeps in autumn and winter; Simonus's song pushes it back in spring and summer.
  const song = bonus(S, 'song'), ward = bonus(S, 'ward') + relicBonus(S, 'ward');
  const before = witherDepth(S);
  for (let y = 0; y < MAP_H; y++) {
    let d = S.wither[y];
    if (m >= 6) d += (0.07 + 0.025 * S.year) * mapOf(S).wither * (0.7 + 0.6 * noise(S.day * 0.1, y * 0.3, S.seed + 5));
    else if (song > 0 || ward > 0) d -= song / 12 * 0.22 + ward;
    S.wither[y] = Math.max(0.5, Math.min(MAP_W * 0.45, d));
  }
  S.totals.wither += witherDepth(S) - before;
  if (!S.seen.wither && S.buildings.some((b) => withered(S, b.x, b.y))) { S.seen.wither = true; note(S, 'The Wither has reached the Reach. Crops on gray ground fail. Simonus\u2019s song or the Keepers can push it back.', 'warn', 'wither'); }
  // Auger flocks from any eyrie still standing.
  const live = S.eyries.filter((e) => !e.cleared);
  S.raidIn -= 7;
  if (live.length && S.raidIn <= 0 && S.people >= 16 && m >= 4 && m <= 9) {
    const e = live[Math.floor(r() * live.length)];
    const targets = S.buildings.filter((b) => b.kind === 'granary' || b.kind === 'field' || b.kind === 'keep');
    targets.sort((a, b) => Math.hypot(a.x - e.x, a.y - e.y) - Math.hypot(b.x - e.x, b.y - e.y));
    const t = targets[Math.floor(r() * Math.min(3, targets.length))];
    const n = 3 + 2 * S.year + Math.floor(r() * 3);
    if (S.papers > 0) { S.papers--; S.raidIn = 7 * Math.max(4, 8 - S.year); note(S, 'A flock set out, read Pike\u2019s papers nailed to the eyrie post, and went elsewhere.', 'good', 'coin'); S.log[S.log.length - 1].hero = 'pike'; return; }
    S.foes.push({ id: S.unitId++, kind: 'augers', n, x: e.x + 0.5, y: e.y + 0.5, ox: e.x + 0.5, oy: e.y + 0.5, target: t.id, from: e.id });
    S.raidIn = 7 * Math.max(4, 8 - S.year) + Math.floor(r() * 2) * 7;
    const eta = Math.ceil(Math.hypot(t.x - e.x, t.y - e.y) / FOES.augers.speed);
    const fox = bonus(S, 'watch') > 0;
    if (fox) { note(S, `The Fox: \u201c${n} Augers have left their eyrie. They\u2019re after the ${BUILDINGS[t.kind].levels[t.level].name.toLowerCase()}, about ${eta} days out.\u201d`, 'hero', 'alarm'); S.log[S.log.length - 1].hero = 'fox'; S.foes[S.foes.length - 1].warned = true; }
    S.totals.flocks = (S.totals.flocks || 0) + 1;
  }
  // The Processed drift in from the east in the gray months, from year one's Ashfall.
  if (m >= 6 && m <= 10 && r() < 0.12 + 0.03 * S.year && !S.foes.some((f) => f.kind === 'processed') && (S.totals.groups || 0) < 2 + S.year) {
    S.totals.groups = (S.totals.groups || 0) + 1;
    const y = Math.floor(r() * MAP_H);
    const x = MAP_W - 1;
    S.foes.push({ id: S.unitId++, kind: 'processed', n: 2 + Math.floor(r() * 3) + Math.floor(S.year / 2), x, y, ox: x, oy: y });
  }
  // Wolves: in deep winter from the second year, a pack comes out of the nearest woods for a pasture.
  const folds = S.buildings.filter((b) => b.kind === 'pasture' && b.work <= 0);
  if (WINTER_MONTHS.includes(m) && S.year >= 2 && folds.length && !S.foes.some((f) => f.kind === 'wolves') && r() < WOLVES.chance) {
    const t = folds[Math.floor(r() * folds.length)];
    let best = null;
    for (let y = 0; y < MAP_H; y++) for (let x = 0; x < MAP_W; x++) if (tileAt(S, x, y) === 'forest' && !inReach(S, x, y)) { const d = Math.hypot(x - t.x, y - t.y); if (d >= 5 && (!best || d < best.d)) best = { x, y, d }; }
    if (best) S.foes.push({ id: S.unitId++, kind: 'wolves', n: 3 + Math.floor(r() * 2) + Math.floor(S.year / 3), x: best.x, y: best.y, ox: best.x, oy: best.y, target: t.id });
  }
}
export const WOLVES = { chance: 0.3 };


// ---------- hero tasks, the falling star and the harvest fair ----------
// Each settled hero asks one deed a year. Progress counts from when it was asked. All drafts.
export const TASKS = {
  erwin: { text: 'Arm a band with iron or better.', goal: 1, count: (S) => S.bands.filter((b) => (b.gear && b.gear.arms) >= 2).length, reward: { crowns: 120, ore: 20 }, done: 'Good iron in good hands. Take this for the next batch.' },
  pike: { text: 'Hold 600 crowns at once.', goal: 600, count: (S) => Math.round(S.crowns), base: false, reward: { papers: 1 }, done: 'Here: papers that say a flock already raided you this season. The next one will turn away.' },
  fox: { text: 'Drive off two flocks of Augers.', goal: 2, count: (S) => S.life.turned, reward: { crowns: 140 }, done: 'Two flocks, two nests\\u2019 worth of shiny things. I took the liberty.' },
  simonus: { text: 'Hold a feast at the keep.', goal: 1, count: (S) => S.life.feasts, reward: { fair: 4 }, done: 'They\\u2019re still singing in the lanes. I\\u2019ll keep them at it a while.' },
  gideon: { text: 'Bring in 150 timber.', goal: 150, count: (S) => S.totals.timber, reward: { grain: 80, crowns: 60 }, done: 'The forest gave plenty this year. So did the hunt.' },
  gerren: { text: 'Bring six gray wanderers home.', goal: 6, count: (S) => S.life.brought, reward: { heal: 1, crowns: 80 }, done: 'Six names remembered. That is worth more than I can give you, but here is something.' },
};
function offerTasks(S) {
  for (const h of HERO_ORDER) {
    if (!S.heroes[h] || !TASKS[h]) continue;
    const t = S.tasks[h];
    if (t && t.year === S.year) continue;
    const T = TASKS[h];
    S.tasks[h] = { year: S.year, base: T.base === false ? 0 : T.count(S), done: false };
    note(S, `${HEROES[h].name} asks: ${T.text}`, 'hero');
    S.log[S.log.length - 1].hero = h;
  }
}
export function taskProgress(S, h) {
  const t = S.tasks && S.tasks[h], T = TASKS[h];
  if (!t || !T) return null;
  return { text: T.text, goal: T.goal, n: Math.max(0, Math.min(T.goal, T.count(S) - t.base)), done: t.done, year: t.year };
}
function checkTasks(S) {
  for (const h of Object.keys(S.tasks || {})) {
    const t = S.tasks[h], T = TASKS[h];
    if (!T || t.done || t.year !== S.year || !S.heroes[h]) continue;
    if (T.count(S) - t.base < T.goal) continue;
    t.done = true;
    const R = T.reward;
    if (R.crowns) { S.crowns += R.crowns; clampCrowns(S); }
    if (R.ore) S.ore = (S.ore || 0) + R.ore;
    if (R.grain) { S.grain += R.grain; clampGrain(S); }
    if (R.papers) S.papers = (S.papers || 0) + 1;
    if (R.fair) S.fairWeeks = (S.fairWeeks || 0) + R.fair;
    if (R.heal) for (const b of S.bands) b.hp = 100;
    S.life.tasks = (S.life.tasks || 0) + 1;
    const won = Object.entries(R).filter(([k, v]) => typeof v === 'number' && ['crowns', 'ore', 'grain'].includes(k));
    note(S, `${HEROES[h].name}: \u201c${T.done}\u201d${won.length ? ` (${effectsText(won)})` : ''}`, 'hero', 'title', `${h}-task`);
    S.log[S.log.length - 1].hero = h;
  }
}
// The falling star: once in a campaign, from the second year, on a gray-season night. It lands on open ground,
// and a band that reaches the crater brings back star-iron for one set of blades.
export const STAR = { from: 2, chance: 0.08 };
function starWatch(S) {
  const m = monthOf(S);
  if (S.star || S.starUsed || S.year < STAR.from || m < 6 || m > 10) return;
  const r = rng(S.seed * 41 + S.year * 97 + S.day);
  if (r() > STAR.chance) return;
  const k = keepOf(S), spots = [];
  for (let y = 1; y < MAP_H - 1; y++) for (let x = 1; x < MAP_W - 1; x++) { const t = tileAt(S, x, y), d = Math.hypot(x - k.x, y - k.y); if ((t === 'grass' || t === 'hill') && d >= 5 && d <= 12 && !buildingAt(S, x, y) && !withered(S, x, y)) spots.push([x, y]); }
  if (!spots.length) return;
  const [x, y] = spots[Math.floor(r() * spots.length)];
  S.star = { id: S.unitId++, x, y, taken: false, day: S.day };
  S.scenes.push({ kind: 'star' });
  note(S, 'A star fell in the night and struck the land within sight of the keep. Something glints in the crater. Send a band to bring it back.', 'warn', 'title');
}
function starReached(S, b) {
  if (!S.star || S.star.taken) return;
  S.star.taken = true; S.starIron = 1;
  note(S, `${b.name} brought back a lump of star-iron, still warm. A smithy row can forge it into blades for one band.`, 'good', 'eyrie');
}
// The harvest fair, on the first Restday of Graymarch: folk show their trades, the best of each is honored and
// learns from it, everyone works a little beside the best, and the Reach is gladder for a month.
function harvestFair(S) {
  if (S.fairYear === S.year || monthOf(S) !== 7 || S.people < 15) return;
  S.fairYear = S.year;
  const winners = [];
  for (const t of TRADE_ORDER) {
    const all = (S.folk || []).filter((p) => !p.band && p.trade === t);
    if (all.length < 2) continue;
    all.sort((a, c) => (c.xp[t] || 0) - (a.xp[t] || 0));
    const w = all[0];
    for (const p of all) gain(S, p, t, p === w ? 10 : 3);
    winners.push({ trade: t, name: w.name, id: w.id });
  }
  S.fairWeeks = (S.fairWeeks || 0) + 4;
  S.totals.fairs = (S.totals.fairs || 0) + 1;
  S.scenes.push({ kind: 'fair', year: S.year, winners });
  note(S, `The harvest fair: ${winners.length ? `${winners.length} trades showed their best` : 'games and dancing on the green'}. Folk are gladder for a month.`, 'good', 'feast');
}
// A peddler's cart comes up the road each Greenrise with three offers. Wares and prices are drafts.
export const PEDLAR = {
  grain: { name: 'Sell grain', text: 'The peddler buys 100 grain for 60 crowns.', give: { grain: 100 }, get: { crowns: 60 }, need: 250 },
  ore: { name: 'Iron ore', text: '16 ore from a mine in the west.', cost: { crowns: 80 }, get: { ore: 16 } },
  timber: { name: 'Seasoned timber', text: '60 timber, ready to build with.', cost: { crowns: 50 }, get: { timber: 60 } },
  stone: { name: 'Cut stone', text: '50 cut stone off the back of the cart.', cost: { crowns: 60 }, get: { stone: 50 } },
  seed: { name: 'Western seed', text: 'Fields bring in a tenth more for the rest of this year.', cost: { crowns: 90 }, v: 0.1 },
  tonic: { name: 'Keeper\u2019s tonic', text: 'Every band is mended at once, and folk are a little gladder.', cost: { crowns: 70 } },
};
export const PEDLAR_ORDER = ['grain', 'ore', 'timber', 'stone', 'seed', 'tonic'];
export const pedlarCost = (k) => ({ crowns: 0, timber: 0, ...(PEDLAR[k].cost || {}) });
export function pedlarWhyNot(S, k) {
  const P = PEDLAR[k]; if (!P) return 'Not on the cart.';
  if (P.need && S.grain < P.need) return `Keep at least ${P.need} grain to sell.`;
  if (!canAfford(S, pedlarCost(k))) return 'Not enough in the stores.';
  if (k === 'tonic' && !S.bands.some((b) => b.hp < 100)) return 'Every band is already whole.';
  if (k === 'seed' && S.seedYear === S.year) return 'Already sown this year.';
  return null;
}
export function pedlarBuy(S, k) {
  if (pedlarWhyNot(S, k)) return false;
  const P = PEDLAR[k];
  pay(S, pedlarCost(k));
  if (P.give) S.grain -= P.give.grain;
  if (P.get) for (const [r, n] of Object.entries(P.get)) S[r] = (S[r] || 0) + n;
  if (k === 'seed') S.seedYear = S.year;
  if (k === 'tonic') { for (const b of S.bands) b.hp = 100; S.mood = Math.min(100, S.mood + 5); }
  S.totals.pedlar = (S.totals.pedlar || 0) + 1;
  note(S, `Bought from the peddler: ${P.name.toLowerCase()}${P.get ? ` (${effectsText(Object.entries(P.get))})` : ''}.`, 'good', 'coin');
  return true;
}
function pedlarWatch(S) {
  if (S.pedlarYear === S.year || monthOf(S) !== 1 || S.people < 14) return;
  S.pedlarYear = S.year;
  const r = rng(S.seed * 61 + S.year * 17), pool = PEDLAR_ORDER.slice(), offers = [];
  while (offers.length < 3 && pool.length) offers.push(pool.splice(Math.floor(r() * pool.length), 1)[0]);
  S.scenes.push({ kind: 'pedlar', year: S.year, offers });
  note(S, 'A peddler\u2019s cart has come up the road from the west.', 'good', 'cart');
}

// ---------- petitions at the keep ----------
// Milestone 18 (draft): once a month, in the second week, one of the folk brings the lord a petition. Each has two
// or three answers, and one more that only a lord of the right calling can give. Answering is worth experience.
// The petitions, answers and numbers are all drafts.
export const PETITIONS = {
  roof: { trade: 'hand', title: 'A roof fell in', text: 'Last night\u2019s wind took half the thatch off a cottage. The family is sleeping in the byre.', when: (S) => S.buildings.some((b) => b.kind === 'cottage' && b.work <= 0),
    answers: [
      { label: 'Pay to mend it', cost: { crowns: 15, timber: 10 }, mood: 3, mend: 'cottage', said: 'The cottage is mended, and the family is grateful.' },
      { label: 'Let them mend it', mood: -3, said: 'The family patched the roof themselves. They grumble about it.' },
      { cls: 'mason', label: 'Mend it with your own hands', mood: 6, mend: 'cottage', said: 'The lord climbed up with the thatchers. The whole Reach heard of it.' },
    ] },
  boundary: { trade: 'farm', title: 'A quarrel over a field', text: 'Two families both say the strip between their fields is theirs. Neither will plow it until it is settled.', when: (S) => S.buildings.filter((b) => b.kind === 'field').length >= 2,
    answers: [
      { label: 'Split it between them', mood: 2, said: 'Each family got half. Neither is happy, but both are plowing.' },
      { label: 'Give it to the elder family', mood: -2, crowns: 10, said: 'The elder family paid a fee and took the strip. The younger family is sore.' },
      { cls: 'steward', label: 'Find it in the old ledgers', mood: 5, xp: 4, said: 'The old ledgers showed the true line. Both families shook hands.' },
    ] },
  wedding: { trade: 'farm', title: 'A wedding', text: 'Two of the folk are to be married on Restday. They ask whether the keep might give them something to celebrate with.', when: (S) => S.people >= 14,
    answers: [
      { label: 'Give a cask and a feast', cost: { crowns: 10, grain: 15 }, mood: 6, said: 'The wedding went on until dawn. Spirits are high.' },
      { label: 'Send your good wishes', mood: 1, said: 'The couple thanked the lord for the kind words.' },
    ] },
  stranger: { trade: 'hand', title: 'A stranger at the gate', text: 'A traveler with a pack and a good pair of hands asks to stay in the Reach.', when: (S) => beds(S) > S.people,
    answers: [
      { label: 'Welcome them', people: 1, said: 'The stranger has a bed and a trade now.' },
      { label: 'Send them on west', said: 'The traveler went on down the road.' },
    ] },
  tithe: { trade: 'farm', title: 'A lighter tithe', text: 'The farmers say the year has been hard. They ask the keep to take less this once.', when: (S) => S.mood < 60,
    answers: [
      { label: 'Forgive a week\u2019s tithe', cost: { crowns: 20 }, mood: 6, said: 'The farmers kept their coin this week. They speak well of the keep.' },
      { label: 'The tithe stands', mood: -4, said: 'The tithe was taken as usual. There is muttering in the fields.' },
      { cls: 'steward', label: 'Let them pay in grain', grain: 25, mood: 4, said: 'The farmers paid in grain instead of coin, and the granaries are fuller for it.' },
    ] },
  hunt: { trade: 'hunt', title: 'Leave to hunt', text: 'Some of the folk ask leave to hunt deer in the woods beyond the dashed line.', when: (S) => S.tiles.includes('forest'),
    answers: [
      { label: 'Let them hunt', grain: 20, mood: 2, said: 'The hunters came back with venison for the stores.' },
      { label: 'Keep the woods quiet', said: 'The woods were left alone.' },
      { cls: 'woodward', label: 'Lead the hunt', grain: 40, mood: 4, xp: 4, said: 'The lord led the hunt. The stores have twice the venison.' },
    ] },
  smith: { trade: 'smith', title: 'A traveling smith', text: 'A smith on the road offers a cart of iron for the Reach, if the price is right.', when: (S) => S.year >= 1 && S.people >= 16,
    answers: [
      { label: 'Buy the iron', cost: { crowns: 40 }, ore: 12, said: 'The smith left 12 ore at the keep.' },
      { label: 'Not today', said: 'The smith went on to the next Reach.' },
      { cls: 'marshal', label: 'Ask for blades for the bands', cost: { crowns: 40 }, heal: true, ore: 6, said: 'The smith sharpened every band\u2019s blades and left some iron besides.' },
    ] },
  dance: { trade: 'hand', title: 'A dance on the green', text: 'The young folk want a dance on the green when the evenings are long.', when: (S) => [2, 3, 4].includes(monthOf(S)),
    answers: [
      { label: 'Allow it, with ale', cost: { grain: 10 }, mood: 4, said: 'The dance went on under the lanterns.' },
      { label: 'Not while there is work', mood: -2, said: 'The green stayed quiet.' },
    ] },
  quarry: { trade: 'stone', title: 'An old wall', text: 'The quarrymen found a fallen wall from before the Reach was lost. They could cart its stone in, or leave it standing as it is.', when: (S) => S.buildings.some((b) => b.kind === 'quarry'),
    answers: [
      { label: 'Cart the stone in', stone: 30, said: 'The old wall\u2019s stone is in the yard.' },
      { label: 'Leave it standing', mood: 2, said: 'The old wall stands. The folk like that something old is left.' },
      { cls: 'mason', label: 'Cut it properly', stone: 55, said: 'Cut by a master, the old wall gave more good stone.' },
    ] },
};
export const PETITION_ORDER = Object.keys(PETITIONS);
export function petitionAnswers(S, id) {
  const P = PETITIONS[id]; if (!P) return [];
  return P.answers.map((a, i) => ({ ...a, i, mine: !a.cls || (S.lord && S.lord.cls === a.cls) })).filter((a) => a.mine);
}
export function petitionWhyNot(S, id, i) {
  const a = PETITIONS[id] && PETITIONS[id].answers[i];
  if (!a) return 'No such answer.';
  if (a.cls && (!S.lord || S.lord.cls !== a.cls)) return `Only a ${LORD_CLASSES[a.cls].name.toLowerCase()} can.`;
  const c = a.cost || {};
  if (S.crowns < (c.crowns || 0) || S.timber < (c.timber || 0) || (S.stone || 0) < (c.stone || 0) || S.grain < (c.grain || 0)) return 'Not enough in the stores.';
  return '';
}
// What an answer costs and brings, in numbers (Eric 28 Dec: every choice shows its costs and gains).
// Each entry is [what, amount]; what is a resource (crowns, timber, stone, grain, ore, mood, people) or a word.
export function answerEffects(a, S = null) {
  const out = [], c = a.cost || {};
  for (const k of ['crowns', 'timber', 'stone', 'grain']) if (c[k]) out.push([k, -c[k]]);
  for (const k of ['crowns', 'timber', 'stone', 'grain', 'ore', 'people']) if (a[k]) out.push([k, a[k]]);
  if (a.mood) out.push(['mood', a.mood]);
  if (a.heal) out.push(['Every band healed', 0]);
  if (a.mend) out.push([`The most worn ${BUILDINGS[a.mend].name.toLowerCase()} mended`, 0]);
  out.push(['lordxp', 4 + (a.xp || 0)]);
  return out;
}
const RES_WORD = { crowns: 'crowns', timber: 'timber', stone: 'stone', grain: 'grain', ore: 'ore', mood: 'content', people: 'folk', lordxp: 'experience for your lord' };
export const effectsText = (list) => list.map(([k, n]) => (RES_WORD[k] ? `${n > 0 ? '+' : '\u2212'}${Math.abs(n)} ${RES_WORD[k]}` : k)).join(', ');
export function petitionAnswer(S, id, i) {
  if (petitionWhyNot(S, id, i)) return false;
  const a = PETITIONS[id].answers[i], c = a.cost || {};
  const before = { grain: S.grain, people: S.people };
  S.crowns -= c.crowns || 0; S.timber -= c.timber || 0; S.stone = (S.stone || 0) - (c.stone || 0); S.grain -= c.grain || 0;
  if (a.crowns) S.crowns += a.crowns;
  if (a.grain) S.grain = Math.min(store(S) || S.grain + a.grain, S.grain + a.grain);
  if (a.stone) S.stone = (S.stone || 0) + a.stone;
  if (a.ore) S.ore = (S.ore || 0) + a.ore;
  if (a.mood) S.mood = Math.max(0, Math.min(100, S.mood + a.mood));
  if (a.people && beds(S) > S.people) { S.people += a.people; S.totals.arrived += a.people; }
  if (a.heal) for (const b of S.bands) b.hp = 100;
  if (a.mend) { const b = S.buildings.filter((o) => o.kind === a.mend && o.work <= 0).sort((x, y) => x.cond - y.cond)[0]; if (b) { b.cond = 100; b.burnt = false; } }
  // the note gives what actually changed (a full granary takes less grain than was offered)
  const got = answerEffects(a).map(([k, n]) => (k === 'grain' && n > 0 ? [k, S.grain - before.grain + (c.grain || 0)] : k === 'people' ? [k, S.people - before.people] : [k, n])).filter(([k, n]) => !RES_WORD[k] || n !== 0);
  note(S, `${a.said} (${effectsText(got)})`, a.mood < 0 ? 'info' : 'good', a.mood < 0 ? 'sad' : 'coin');
  S.totals.petitions = (S.totals.petitions || 0) + 1;
  lordXp(S, 4 + (a.xp || 0));
  return true;
}
// Milestone 20 (drafts): the Highsun tourney. Once a year, in the second week of Highsun, bands from other
// Reaches ride in to test yours. Choose one band to enter: three bouts, each harder, nobody killed. Each
// bout won brings crowns, and the champions bring the whole Reach glad hearts and a win for the band.
export const TOURNEY = { month: 3, base: 16, perYear: 4, rounds: [0.75, 1.05, 1.4], prize: [40, 80, 150], mood: 8,
  rivals: ['The Saltmere Hooks', 'The Cresswall Pikes', 'The Ashenmoor Wardens', 'The Narrows Lancers', 'The Holdfast Shields', 'The Thornbury Bows'] };
export const tourneyPower = (S, i) => (TOURNEY.base + TOURNEY.perYear * (S.year - 1)) * TOURNEY.rounds[i];
function tourneyWatch(S) {
  if (monthOf(S) !== TOURNEY.month || S.day % DAYS_PER_MONTH < 7 || S.tourneyYear === S.year || S.phase !== 'play') return;
  if (!S.bands.some((b) => b.train <= 0)) return;
  if ((S.scenes || []).some((x) => x.kind === 'tourney')) return;
  S.tourneyYear = S.year;
  S.scenes.push({ kind: 'tourney', year: S.year });
  note(S, 'Bands from other Reaches have ridden in for the Highsun tourney.', 'good', 'horn');
}
export function tourneyRivals(S) {
  const r = rng(S.seed * 53 + S.year * 7), pool = TOURNEY.rivals.slice(), out = [];
  for (let i = 0; i < 3; i++) out.push(pool.splice(Math.floor(r() * pool.length), 1)[0]);
  return out;
}
// The chance a band wins each bout, and of winning all three: each bout's roll is the band's strength
// times 0.85 to 1.15 against the rival's, so near-equal strengths are a close call.
export function tourneyOdds(S, b) {
  const bp = bandPower(S, b), each = TOURNEY.rounds.map((_, i) => Math.max(0, Math.min(1, (1.15 - tourneyPower(S, i) / Math.max(0.01, bp)) / 0.3)));
  let all = 1, crowns = 0, reach = 1; for (let i = 0; i < each.length; i++) { reach *= each[i]; crowns += reach * TOURNEY.prize[i]; } all = reach;
  return { power: bp, each, all, crowns: Math.round(crowns) };
}
export const oddsWord = (p) => (p >= 0.95 ? 'sure' : p >= 0.65 ? 'likely' : p >= 0.35 ? 'a close call' : p > 0.05 ? 'unlikely' : 'no chance');
// Enter one band: every bout is fought now and written down for the battle scenes. Returns bouts won.
export function enterTourney(S, b) {
  if (!b || b.train > 0 || S.tourneyDone === S.year) return -1;
  S.tourneyDone = S.year;
  const r = rng(S.seed * 97 + S.year * 31 + b.id), names = tourneyRivals(S);
  let won = 0, crowns = 0;
  for (let i = 0; i < TOURNEY.rounds.length; i++) {
    const snap = battleOpen(S, [b]);
    const bp = bandPower(S, b) * (0.85 + r() * 0.3), op = tourneyPower(S, i);
    const win = bp >= op;
    b.hp = Math.max(20, b.hp - Math.round((win ? 10 : 20) * bandHurt(b)));
    const n0 = BAND.men + i * 2;
    battleClose(S, 'tourney', 'band', { x: b.x, y: b.y }, snap, n0, win ? 0 : Math.max(1, Math.round(n0 * (1 - bp / op))), win);
    const B = S.battles[S.battles.length - 1]; B.rival = names[i]; B.round = i + 1;
    if (!win) break;
    won++; crowns += TOURNEY.prize[i];
  }
  if (crowns) { S.crowns += crowns; clampCrowns(S); }
  if (won === TOURNEY.rounds.length) { S.mood = Math.min(100, S.mood + TOURNEY.mood); b.wins = (b.wins || 0) + 1; lordXp(S, 20); note(S, `${b.name} are champions of the Highsun tourney, and bring home ${crowns} crowns (+${TOURNEY.mood} content).`, 'good', 'won'); }
  else if (won) note(S, `${b.name} won ${won} ${won === 1 ? 'bout' : 'bouts'} at the tourney, and ${crowns} crowns.`, 'good', 'coin');
  else note(S, `${b.name} were beaten in the first bout of the tourney. There is always next Highsun.`, 'info');
  S.scenes = (S.scenes || []).filter((x) => x.kind !== 'tourney');
  return won;
}
export function skipTourney(S) { S.tourneyDone = S.year; S.scenes = (S.scenes || []).filter((x) => x.kind !== 'tourney'); note(S, 'The Reach watched the tourney from the side this year.', 'info'); }
function petitionWatch(S) {
  if (!S.lord || !S.lord.made || S.people < 10 || S.phase !== 'play') return;
  const m = monthOf(S), dm = S.day % DAYS_PER_MONTH;
  const key = S.year * 12 + m;
  if (dm < 7 || S.petitionAt === key || (S.scenes || []).some((x) => x.kind === 'petition')) return;
  if (!S.petitionsSeen || S.petitionsSeen.year !== S.year) S.petitionsSeen = { year: S.year, ids: [] };
  const pool = PETITION_ORDER.filter((id) => !S.petitionsSeen.ids.includes(id) && PETITIONS[id].when(S));
  if (!pool.length) return;
  const r = rng(S.seed * 71 + key * 13);
  const id = pool[Math.floor(r() * pool.length)];
  S.petitionAt = key; S.petitionsSeen.ids.push(id);
  const folk = (S.folk || []).filter((p) => !p.band);
  const who = folk.length ? folk[Math.floor(r() * folk.length)].name : 'One of the folk';
  S.scenes.push({ kind: 'petition', id, who, year: S.year });
}
function weeklyWonders(S) {
  pedlarWatch(S);
  petitionWatch(S);
  tourneyWatch(S);
  if (!S.seen.bridge && bridgeBuilt(S) && S.tiles.includes('ford')) { S.seen.bridge = true; note(S, 'The woodcutters have put a timber bridge over the ford. Bands walk worn paths a quarter faster too.', 'good', 'built'); }
  firesWeekly(S);
  if (monthOf(S) === 0 || S.day < 7 || Object.keys(S.heroes).some((h) => !S.tasks[h] || S.tasks[h].year !== S.year)) offerTasks(S);
  checkTasks(S);
  starWatch(S);
  harvestFair(S);
  if (S.fairWeeks > 0) S.fairWeeks--;
}

// Saving and loading. A broken or foreign save gives null, and the caller starts fresh.
export function snapshot(S) { return JSON.stringify(S); }
export function restore(text) {
  try {
    const S = JSON.parse(text);
    if (!S || S.v !== 1 || !Array.isArray(S.tiles) || S.tiles.length !== MAP_W * MAP_H || !Array.isArray(S.buildings)) return null;
    for (const b of S.buildings) {
      if (!BUILDINGS[b.kind] || !BUILDINGS[b.kind].levels[b.level]) return null;
      if (!Number.isFinite(b.x) || !Number.isFinite(b.y) || !Number.isFinite(b.work)) return null;
    }
    if (!keepOf(S) || !TAX[S.tax] || !Number.isFinite(S.day) || !Number.isFinite(S.people)) return null;
    for (const k of ['crowns', 'timber', 'grain', 'mood']) if (!Number.isFinite(S[k])) return null;
    if (!['play', 'yearEnd', 'lost'].includes(S.phase)) return null;
    S.log ||= []; S.seen ||= {}; S.totals = { ...freshTotals(), ...(S.totals || {}) };
    if (!Number.isFinite(S.stone)) S.stone = 0;
    if (!Number.isFinite(S.ore)) S.ore = 0;
    if (!Array.isArray(S.relics)) S.relics = []; S.relics = S.relics.filter((r) => RELICS[r]);
    if (!S.tasks || typeof S.tasks !== 'object') S.tasks = {};
    if (S.star && !Number.isFinite(S.star.x)) S.star = null; if (S.star === undefined) S.star = null;
    for (const k of ['starIron', 'fairYear', 'fairWeeks', 'papers', 'pedlarYear', 'seedYear', 'floodYear', 'petitionAt', 'tourneyYear', 'tourneyDone', 'battleId']) if (!Number.isFinite(S[k])) S[k] = 0;
    if (!MAPS[S.map]) S.map = 'vale';
    // v0.22: worn ways and battle reports. An older Reach keeps its paths, already worn to tracks.
    if (!S.wear || typeof S.wear !== 'object') { S.wear = {}; for (const key of pathTiles(S)) S.wear[key] = WEAR.track; }
    if (!Array.isArray(S.battles)) S.battles = [];
    for (const b of S.bands || []) { if (b.hero && (!HERO_BATTLE[b.hero] || !S.heroes || !S.heroes[b.hero])) b.hero = null; if (b.hero === undefined) b.hero = null; }
    if (!S.lord || typeof S.lord !== 'object' || !LORD_CLASSES[S.lord.cls]) S.lord = lordFor(S);
    else { const d = newLord(); for (const k of Object.keys(d)) if (S.lord[k] == null) S.lord[k] = d[k]; }
    if (!Number.isFinite(S.feastWeeks)) S.feastWeeks = 0;
    if (!Number.isFinite(S.feastSeason)) S.feastSeason = -1;
    for (const b of S.buildings) if (!Number.isFinite(b.cond)) b.cond = 100;
    if (!S.heroes || typeof S.heroes !== 'object') S.heroes = {};
    for (const h of Object.keys(S.heroes)) if (!HEROES[h]) delete S.heroes[h];
    S.arrivals = Array.isArray(S.arrivals) ? S.arrivals.filter((a) => a && HEROES[a.hero]) : [];
    if (!Number.isFinite(S.heroSay)) S.heroSay = 0;
    for (const k of ['bands', 'foes', 'eyries', 'wither']) if (!Array.isArray(S[k])) S[k] = [];
    if (!Number.isFinite(S.raidIn)) S.raidIn = 0;
    if (!Number.isFinite(S.unitId)) S.unitId = 1;
    if (!S.eyries.length && !S.wither.length) setupThreats(S);
    if (!Array.isArray(S.holds)) setupHolds(S);
    if (!Array.isArray(S.towers)) setupTowers(S);
    for (const h of S.holds) if (!RELICS[h.relic]) { const left = RELIC_ORDER.filter((k) => !S.holds.some((o) => o.relic === k)); h.relic = left[h.id % left.length]; }
    if (!ROADS[S.road]) S.road = null;
    if (!Number.isInteger(S.title) || !TITLES[S.title]) S.title = 0;
    S.scenes = Array.isArray(S.scenes) ? S.scenes.filter((x) => x && ['title', 'won', 'relic', 'star', 'fair', 'pedlar'].includes(x.kind)) : [];
    S.life = { ...freshLife(), ...(S.life || {}) };
    S.won = !!S.won;
    S.bands = S.bands.filter((b) => Number.isFinite(b.x) && Number.isFinite(b.men));
    if (!Array.isArray(S.folk)) S.folk = [];
    S.folk = S.folk.filter((p) => p && Number.isFinite(p.id) && p.xp && typeof p.xp === 'object');
    for (const p of S.folk) { for (const t of TRADE_ORDER) if (!Number.isFinite(p.xp[t])) p.xp[t] = 0; if (!TRADES[p.trade] && p.trade !== 'idle') p.trade = 'idle'; }
    for (const b of S.bands) {
      if (!CALLINGS[b.calling]) b.calling = 'farmhands';
      const g = b.gear && typeof b.gear === 'object' ? b.gear : {};
      b.gear = {}; for (const k of GEAR_ORDER) b.gear[k] = Math.max(0, Math.min(GEAR[k].tiers.length - 1, Number.isInteger(g[k]) ? g[k] : 0));
      if (!Number.isFinite(b.wins)) b.wins = 0;
    }
    S.foes = S.foes.filter((f) => Number.isFinite(f.x) && ['augers', 'processed'].includes(f.kind));
    syncFolk(S);
    S.dayFrac = 0;
    return S;
  } catch { return null; }
}

// Save files, for moving a Reach to another device. The file is plain JSON with a header that says
// which game and which file format it is, so another Wellon game's file is turned away politely.
export const FILE_GAME = 'wellon-lost-reach';
export const FILE_FORMAT = 1;
export function exportFile(S, now = new Date()) {
  const { logCount, ...state } = S; void logCount;
  return JSON.stringify({ game: FILE_GAME, format: FILE_FORMAT, version: VERSION, savedAt: now.toISOString(),
    summary: { year: S.year, date: dateText(S), people: S.people }, state });
}
export function fileName(S) {
  return `lost-reach-year${S.year}-${MONTHS[monthOf(S)].toLowerCase()}-day${dayOfMonth(S)}.json`;
}
// Reads a save file. Gives { ok: true, state } or { ok: false, why } in words a player can act on.
export function importFile(text) {
  if (typeof text !== 'string' || text.length > 2e6) return { ok: false, why: 'That file is too large to be a save from this game.' };
  let f;
  try { f = JSON.parse(text); } catch { return { ok: false, why: "That file isn't a saved Reach. It couldn't be read." }; }
  if (!f || typeof f !== 'object') return { ok: false, why: "That file isn't a saved Reach." };
  if (f.game !== FILE_GAME) return { ok: false, why: f.game ? 'That save is from another game, not The Lost Reach.' : "That file isn't a saved Reach." };
  if (!Number.isInteger(f.format) || f.format > FILE_FORMAT) return { ok: false, why: 'That save comes from a newer version of the game. Update the game on this device first.' };
  const state = restore(JSON.stringify(f.state));
  if (!state) return { ok: false, why: 'That save is damaged, so it was not loaded.' };
  return { ok: true, state, savedAt: f.savedAt || null };
}
