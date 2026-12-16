// Level data for Lantern Harbor. Scene space is 560 x 430 logical units;
// the renderer draws the same harbor twice and, on the right-hand picture,
// applies each difference listed here. A difference is therefore pure data:
// a kind the renderer understands, the point a player clicks, and a radius.
export const SCENE_W = 560;
export const SCENE_H = 430;

export const LEVELS = [
  {
    name: 'Level 1 · Lantern Harbor',
    short: 'Lantern Harbor',
    blurb: 'A calm night. Five things have quietly changed.',
    timeGoal: 120,
    palette: {
      skyTop: '#0b2347', skyMid: '#173d6e', skyLow: '#2a5d8a',
      hill: '#122f4d', hillFar: '#1a4066',
      waterTop: '#123c63', waterLow: '#071d36',
      houseA: '#274b73', houseB: '#31597f', houseC: '#224365',
      roof: '#7c3548', roofB: '#5d4a7a',
      pier: '#3a2b22',
    },
    weather: 'calm',
    diffs: [
      { id: 'moon',    kind: 'moonCrescent',   x: 472, y: 68,  r: 36, label: 'the moon turned into a crescent' },
      { id: 'lamp',    kind: 'lampTeal',       x: 100, y: 108, r: 32, label: 'the lighthouse lamp turned teal' },
      { id: 'lantern', kind: 'lanternMissing', x: 298, y: 178, r: 32, label: 'a harbor lantern is missing' },
      { id: 'sail',    kind: 'sailCoral',      x: 366, y: 322, r: 44, label: 'the big sail turned coral' },
      { id: 'window',  kind: 'windowDark',     x: 216, y: 264, r: 26, label: 'a lit window went dark' },
    ],
  },
  {
    name: 'Level 2 · Market Quay',
    short: 'Market Quay',
    blurb: 'Market night on the quay. Six changes hide in the bustle.',
    timeGoal: 150,
    palette: {
      skyTop: '#1c1b4d', skyMid: '#33265f', skyLow: '#5a3d7d',
      hill: '#241f4a', hillFar: '#322a5e',
      waterTop: '#2b2a63', waterLow: '#120f33',
      houseA: '#3d3468', houseB: '#4a3a72', houseC: '#352c5e',
      roof: '#8a3b5e', roofB: '#2e6f73',
      pier: '#33241f',
    },
    weather: 'market',
    diffs: [
      { id: 'stripe', kind: 'stripePurple',  x: 100, y: 208, r: 36, label: 'a lighthouse stripe turned purple' },
      { id: 'awning', kind: 'awningOrange',  x: 330, y: 284, r: 38, label: 'the market awning turned orange' },
      { id: 'sailb',  kind: 'sailBStriped',  x: 186, y: 352, r: 40, label: 'the little sail gained stripes' },
      { id: 'cat',    kind: 'catMissing',    x: 480, y: 294, r: 30, label: 'the pier cat wandered off' },
      { id: 'gull',   kind: 'gullMissing',   x: 228, y: 76,  r: 32, label: 'a gull flew away' },
      { id: 'buoy',   kind: 'buoyYellow',    x: 505, y: 374, r: 30, label: 'the buoy turned yellow and black' },
    ],
  },
  {
    name: 'Level 3 · Storm Cove',
    short: 'Storm Cove',
    blurb: 'Wind, rain and a restless sea. Seven changes, sharper eyes.',
    timeGoal: 180,
    palette: {
      skyTop: '#06182e', skyMid: '#0e2c44', skyLow: '#1d4a5e',
      hill: '#0a2438', hillFar: '#12344c',
      waterTop: '#0e3a52', waterLow: '#041826',
      houseA: '#1d3d57', houseB: '#254a63', houseC: '#18334c',
      roof: '#5e2f3d', roofB: '#3d5a6e',
      pier: '#2b2019',
    },
    weather: 'storm',
    diffs: [
      { id: 'moon',    kind: 'moonSmall',    x: 472, y: 68,  r: 36, label: 'the moon shrank' },
      { id: 'beam',    kind: 'beamOff',      x: 212, y: 102, r: 46, label: 'the lighthouse beam went out' },
      { id: 'lantern', kind: 'lanternBlue',  x: 222, y: 169, r: 30, label: 'a lantern turned blue' },
      { id: 'window',  kind: 'windowRound',  x: 444, y: 266, r: 28, label: 'a square window turned round' },
      { id: 'flag',    kind: 'flagPurple',   x: 358, y: 266, r: 26, label: 'the mast flag turned purple' },
      { id: 'barrel',  kind: 'barrelExtra',  x: 168, y: 296, r: 32, label: 'an extra barrel appeared' },
      { id: 'star',    kind: 'starExtra',    x: 152, y: 58,  r: 30, label: 'a bright new star appeared' },
    ],
  },
];
