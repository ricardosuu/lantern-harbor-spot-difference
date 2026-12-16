// Procedural harbor renderer. drawScene paints one 560x430 picture; when
// side is 'right', every difference kind in the level is applied, so the two
// pictures differ exactly where the level data says they do.
import { SCENE_W, SCENE_H } from './levels.js';

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function circle(c, x, y, r, fill) {
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { c.fillStyle = fill; c.fill(); }
}
function poly(c, pts, fill) {
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  if (fill) { c.fillStyle = fill; c.fill(); }
}
function rect(c, x, y, w, h, fill) { c.fillStyle = fill; c.fillRect(x, y, w, h); }
function rrect(c, x, y, w, h, r, fill) {
  c.beginPath(); c.roundRect(x, y, w, h, r);
  if (fill) { c.fillStyle = fill; c.fill(); }
}
function line(c, x1, y1, x2, y2, stroke, w = 2) {
  c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2);
  c.strokeStyle = stroke; c.lineWidth = w; c.lineCap = 'round'; c.stroke();
}
function glow(c, x, y, r, color) {
  const g = c.createRadialGradient(x, y, 2, x, y, r);
  g.addColorStop(0, color); g.addColorStop(1, 'rgba(255,210,120,0)');
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
}

const LANTERN_T = [0.07, 0.26, 0.5, 0.68, 0.86];
const LANTERN_COLORS = ['#ff7a59', '#ffc857', '#ff8fab', '#ffd166', '#ff7a59'];
function lanternPoint(t) {
  const x = 140 + 316 * t;
  const y = 132 + 10 * t + 26 * Math.sin(Math.PI * t);
  return { x, y, cx: x, cy: y + 15 };
}

function drawSky(c, level, has, time) {
  const p = level.palette;
  const g = c.createLinearGradient(0, 0, 0, 320);
  g.addColorStop(0, p.skyTop); g.addColorStop(0.55, p.skyMid); g.addColorStop(1, p.skyLow);
  rect(c, 0, 0, SCENE_W, 320, g);
  const rand = rng(1234);
  for (let i = 0; i < 90; i++) {
    const x = rand() * SCENE_W, y = rand() * 210, r = 0.7 + rand() * 1.5;
    const tw = 0.55 + 0.45 * Math.sin(time * 1.7 + i * 1.3);
    c.globalAlpha = (0.35 + rand() * 0.6) * tw;
    circle(c, x, y, r, '#eaf4ff');
  }
  c.globalAlpha = 1;
  if (has('starExtra')) {
    glow(c, 152, 58, 30, 'rgba(255,240,180,0.55)');
    poly(c, [[152, 38], [157, 53], [172, 58], [157, 63], [152, 78], [147, 63], [132, 58], [147, 53]], '#fff3b0');
    circle(c, 152, 58, 5, '#ffffff');
  }
  // Moon, with its two possible changes.
  const moonR = has('moonSmall') ? 17 : 27;
  glow(c, 472, 68, 62, 'rgba(255,244,200,0.35)');
  circle(c, 472, 68, moonR, '#fdf3cf');
  circle(c, 463, 60, moonR * 0.18, '#e8d9a8');
  circle(c, 481, 78, moonR * 0.13, '#e8d9a8');
  if (has('moonCrescent')) circle(c, 488, 58, 24, p.skyTop);
  // Clouds.
  c.fillStyle = 'rgba(190,215,245,0.16)';
  for (const [x, y, s] of [[120, 52, 1], [330, 40, 0.8], [520, 130, 0.7], [250, 108, 0.55]]) {
    c.beginPath();
    c.ellipse(x, y, 46 * s, 13 * s, 0, 0, Math.PI * 2);
    c.ellipse(x + 28 * s, y + 4 * s, 34 * s, 10 * s, 0, 0, Math.PI * 2);
    c.ellipse(x - 30 * s, y + 5 * s, 30 * s, 9 * s, 0, 0, Math.PI * 2);
    c.fill();
  }
  // Gulls: three on the left picture, one may be gone on the right.
  const gulls = [[228, 76], [302, 56], [384, 88]];
  c.strokeStyle = '#dbeafe'; c.lineWidth = 2.4; c.lineCap = 'round';
  gulls.forEach(([x, y], i) => {
    if (i === 0 && has('gullMissing')) return;
    const flap = Math.sin(time * 3 + i * 2) * 3;
    c.beginPath();
    c.moveTo(x - 13, y + flap); c.quadraticCurveTo(x - 4, y - 6, x, y);
    c.quadraticCurveTo(x + 4, y - 6, x + 13, y + flap);
    c.stroke();
  });
  // Distant hills.
  poly(c, [[0, 268], [90, 224], [190, 256], [300, 218], [420, 252], [560, 226], [560, 320], [0, 320]], p.hillFar);
  poly(c, [[0, 292], [120, 258], [260, 286], [400, 260], [560, 288], [560, 320], [0, 320]], p.hill);
}

function drawLighthouse(c, level, has, time) {
  // Beam first, behind everything else in the foreground.
  if (!has('beamOff')) {
    const flicker = 0.16 + 0.03 * Math.sin(time * 0.9);
    const g = c.createLinearGradient(110, 108, 340, 105);
    g.addColorStop(0, `rgba(255,226,150,${flicker + 0.14})`);
    g.addColorStop(1, 'rgba(255,226,150,0)');
    poly(c, [[112, 100], [342, 58], [342, 152], [112, 118]], g);
  }
  // Rock.
  poly(c, [[38, 322], [66, 296], [140, 296], [166, 322]], '#1c2b3a');
  poly(c, [[58, 322], [84, 304], [128, 304], [148, 322]], '#26394d');
  // Tower with bands; the middle band is a possible difference.
  const bands = [
    [126, 162, '#f3ead8'], [162, 198, '#c94f5e'],
    [198, 234, has('stripePurple') ? '#7b4bb7' : '#f3ead8'],
    [234, 270, '#c94f5e'], [270, 312, '#f3ead8'],
  ];
  for (const [y1, y2, col] of bands) {
    const t1 = (y1 - 126) / 186, t2 = (y2 - 126) / 186;
    poly(c, [
      [86 - 8 * t1, y1], [114 + 8 * t1, y1],
      [114 + 8 * t2, y2], [86 - 8 * t2, y2],
    ], col);
  }
  rect(c, 94, 246, 12, 20, '#5b3a2e'); // door
  circle(c, 100, 182, 5, '#ffe9a8');   // tower window
  // Gallery and lamp room.
  rect(c, 78, 120, 44, 8, '#24344a');
  rect(c, 84, 92, 32, 30, '#2b3f5c');
  const lampCol = has('lampTeal') ? '#2dd4bf' : '#ffd166';
  glow(c, 100, 107, 34, has('lampTeal') ? 'rgba(45,212,191,0.5)' : 'rgba(255,209,102,0.55)');
  circle(c, 100, 107, 10, lampCol);
  circle(c, 100, 107, 4.5, '#fffbe6');
  line(c, 84, 92, 84, 122, '#16263c', 3); line(c, 116, 92, 116, 122, '#16263c', 3);
  poly(c, [[80, 92], [100, 72], [120, 92]], '#8a3b4d');
  circle(c, 100, 70, 3.5, '#ffd166');
}

function drawHouse(c, x, wallY, w, wall, roof, peakY) {
  rect(c, x, wallY, w, 312 - wallY, wall);
  poly(c, [[x - 8, wallY + 2], [x + w / 2, peakY], [x + w + 8, wallY + 2]], roof);
  rect(c, x + w - 20, peakY + 8, 10, 22, '#4a3a34'); // chimney
}
function window_(c, x, y, lit, round = false) {
  if (round) {
    circle(c, x, y, 13, '#3a2b22');
    circle(c, x, y, 10, lit ? '#ffd98a' : '#16263c');
    line(c, x - 10, y, x + 10, y, '#3a2b22', 2);
    line(c, x, y - 10, x, y + 10, '#3a2b22', 2);
  } else {
    rrect(c, x - 11, y - 13, 22, 26, 3, '#3a2b22');
    rrect(c, x - 8, y - 10, 16, 20, 2, lit ? '#ffd98a' : '#16263c');
    line(c, x, y - 10, x, y + 10, '#3a2b22', 2);
    line(c, x - 8, y, x + 8, y, '#3a2b22', 2);
  }
  if (lit) glow(c, x, y, 26, 'rgba(255,205,110,0.35)');
}

function drawHouses(c, level, has) {
  const p = level.palette;
  drawHouse(c, 188, 232, 90, p.houseA, p.roof, 200);
  drawHouse(c, 288, 244, 88, p.houseB, p.roofB, 214);
  drawHouse(c, 386, 236, 80, p.houseC, p.roof, 206);
  window_(c, 216, 264, !has('windowDark'));
  window_(c, 252, 264, true);
  rect(c, 226, 286, 16, 26, '#4a3226'); circle(c, 238, 300, 2, '#ffd166');
  window_(c, 312, 262, true);
  window_(c, 352, 262, true);
  window_(c, 406, 266, true);
  window_(c, 444, 266, true, has('windowRound'));
  rect(c, 416, 288, 16, 24, '#4a3226'); circle(c, 428, 301, 2, '#ffd166');
  // Market awning over house B's stall (always there, colour may change).
  const awn = has('awningOrange') ? '#f59e0b' : '#2a9d8f';
  for (let i = 0; i < 6; i++) {
    poly(c, [
      [294 + i * 13, 276], [307 + i * 13, 276],
      [310 + i * 13, 294], [291 + i * 13, 294],
    ], i % 2 ? '#f6ead2' : awn);
  }
  rect(c, 296, 294, 72, 18, '#5b4232');
  for (let i = 0; i < 5; i++) circle(c, 306 + i * 14, 292, 5, ['#ff8fab', '#ffc857', '#8ecae6', '#b8f1cc', '#ffb703'][i]);
  if (level.weather === 'market') {
    // Bunting between the roofs.
    c.strokeStyle = 'rgba(240,230,210,0.7)'; c.lineWidth = 1.6;
    c.beginPath(); c.moveTo(196, 222); c.quadraticCurveTo(330, 252, 462, 224); c.stroke();
    const cols = ['#ff8fab', '#ffc857', '#8ecae6', '#b8f1cc'];
    for (let i = 0; i < 9; i++) {
      const t = 0.06 + i * 0.11;
      const x = 196 + 266 * t, y = 222 + 2 * t * (1 - t) * 30 + 2 * t;
      poly(c, [[x - 6, y], [x + 6, y], [x, y + 12]], cols[i % 4]);
    }
  }
}

function drawLanterns(c, level, has, time) {
  c.strokeStyle = 'rgba(20,30,45,0.9)'; c.lineWidth = 2;
  c.beginPath();
  for (let i = 0; i <= 24; i++) {
    const t = i / 24, { x, y } = lanternPoint(t);
    if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
  }
  c.stroke();
  LANTERN_T.forEach((t, i) => {
    if (i === 2 && has('lanternMissing')) return;
    const { x, y, cx, cy } = lanternPoint(t);
    const sway = Math.sin(time * 1.4 + i * 1.7) * 1.6;
    let col = LANTERN_COLORS[i];
    if (i === 1 && has('lanternBlue')) col = '#38bdf8';
    line(c, x, y, cx + sway, cy - 11, '#16263c', 2);
    glow(c, cx + sway, cy, 30, 'rgba(255,205,110,0.4)');
    c.beginPath(); c.ellipse(cx + sway, cy, 11, 13, 0, 0, Math.PI * 2);
    c.fillStyle = col; c.fill();
    c.strokeStyle = 'rgba(90,40,20,0.55)'; c.lineWidth = 1.2;
    for (const dx of [-6, 0, 6]) {
      c.beginPath(); c.ellipse(cx + sway + dx * 0.4, cy, Math.abs(dx) * 0.7 + 2, 13, 0, 0, Math.PI * 2); c.stroke();
    }
    rect(c, cx + sway - 5, cy - 15, 10, 4, '#7c4a21');
    rect(c, cx + sway - 5, cy + 12, 10, 4, '#7c4a21');
    line(c, cx + sway, cy + 16, cx + sway, cy + 23, '#c94f5e', 2.4);
  });
}

function drawPierProps(c, level, has) {
  const p = level.palette;
  rect(c, 128, 306, 424, 12, p.pier);
  rect(c, 128, 306, 424, 3, '#5b4632');
  for (let x = 140; x < 545; x += 36) rect(c, x, 318, 7, 26, '#2b2019');
  // Crates, and possibly an extra barrel in front of them.
  rrect(c, 142, 284, 30, 24, 3, '#8a623d');
  rrect(c, 170, 290, 26, 18, 3, '#75522f');
  line(c, 142, 284, 172, 308, '#5f4126', 2); line(c, 172, 284, 142, 308, '#5f4126', 2);
  if (has('barrelExtra')) {
    rrect(c, 156, 272, 24, 36, 7, '#9a5b33');
    rect(c, 156, 282, 24, 4, '#4a3226'); rect(c, 156, 296, 24, 4, '#4a3226');
    c.beginPath(); c.ellipse(168, 272, 12, 4, 0, 0, Math.PI * 2); c.fillStyle = '#b5723f'; c.fill();
  }
  // The pier cat, sitting and watching the boats.
  if (!has('catMissing')) {
    c.fillStyle = '#101826';
    c.beginPath(); c.ellipse(480, 296, 13, 15, 0, 0, Math.PI * 2); c.fill();
    circle(c, 480, 278, 10, '#101826');
    poly(c, [[472, 272], [474, 260], [479, 270]], '#101826');
    poly(c, [[481, 270], [487, 260], [489, 272]], '#101826');
    c.strokeStyle = '#101826'; c.lineWidth = 4; c.lineCap = 'round';
    c.beginPath(); c.moveTo(492, 306); c.quadraticCurveTo(508, 300, 504, 286); c.stroke();
    circle(c, 476, 278, 1.8, '#ffd166'); circle(c, 484, 278, 1.8, '#ffd166');
  }
}

function drawBoat(c, opts) {
  const { hullX, hullY, hullW, mastX, sailTop, sailCol, flagCol, bob } = opts;
  const y = hullY + bob;
  line(c, mastX, sailTop - 8 + bob, mastX, y, '#3a2b22', 3.4);
  // Main sail and jib.
  poly(c, [[mastX + 5, sailTop + bob], [mastX + 5, y - 4], [mastX + hullW * 0.46, y - 4]], sailCol);
  poly(c, [[mastX - 5, sailTop + 16 + bob], [mastX - 5, y - 4], [mastX - hullW * 0.34, y - 4]], '#e8dcc0');
  if (opts.striped) {
    c.save();
    c.beginPath();
    c.moveTo(mastX + 5, sailTop + bob); c.lineTo(mastX + 5, y - 4); c.lineTo(mastX + hullW * 0.46, y - 4);
    c.closePath(); c.clip();
    for (let i = 0; i < 4; i++) rect(c, mastX + 2, sailTop + 8 + i * 15 + bob, hullW * 0.5, 7, '#c94f5e');
    c.restore();
  }
  // Flag at the masthead.
  poly(c, [[mastX, sailTop - 8 + bob], [mastX + 24, sailTop - 3 + bob], [mastX, sailTop + 3 + bob]], flagCol);
  // Hull.
  poly(c, [[hullX, y], [hullX + hullW, y], [hullX + hullW - 16, y + 20], [hullX + 16, y + 20]], opts.hullCol);
  rect(c, hullX, y, hullW, 5, '#f0e2c4');
  circle(c, mastX - hullW * 0.22, y + 11, 4, '#ffd98a');
  circle(c, mastX + hullW * 0.2, y + 11, 4, '#ffd98a');
}

function drawWater(c, level, has, time) {
  const p = level.palette;
  const g = c.createLinearGradient(0, 312, 0, SCENE_H);
  g.addColorStop(0, p.waterTop); g.addColorStop(1, p.waterLow);
  rect(c, 0, 312, SCENE_W, SCENE_H - 312, g);
  // Shimmering reflections under moon, lamp and lanterns.
  const shimmer = (x, col, w) => {
    for (let i = 0; i < 9; i++) {
      const yy = 320 + i * 12;
      const len = w * (0.5 + 0.5 * Math.abs(Math.sin(i * 2.1 + time * 1.3)));
      c.globalAlpha = 0.34 - i * 0.03;
      rrect(c, x - len / 2 + Math.sin(time * 1.6 + i) * 3, yy, len, 3, 2, col);
    }
    c.globalAlpha = 1;
  };
  shimmer(472, '#f7e7b0', 44);
  shimmer(100, has('lampTeal') ? '#5eead4' : '#ffd98a', 34);
  LANTERN_T.forEach((t, i) => {
    if (i === 2 && has('lanternMissing')) return;
    shimmer(lanternPoint(t).cx, LANTERN_COLORS[i], 20);
  });
  // Wavelets, livelier in the storm.
  const rand = rng(77);
  c.strokeStyle = 'rgba(190,225,255,0.35)'; c.lineWidth = 2; c.lineCap = 'round';
  const n = level.weather === 'storm' ? 46 : 28;
  for (let i = 0; i < n; i++) {
    const x = rand() * 540 + 8, y = 322 + rand() * 100, len = 12 + rand() * 22;
    const lift = level.weather === 'storm' ? Math.sin(time * 3 + i) * 2.4 : Math.sin(time * 1.5 + i) * 1.2;
    c.beginPath(); c.moveTo(x, y + lift);
    c.quadraticCurveTo(x + len / 2, y - 3 + lift, x + len, y + lift); c.stroke();
  }
  // Boats.
  drawBoat(c, {
    hullX: 292, hullY: 358, hullW: 120, mastX: 345, sailTop: 282,
    sailCol: has('sailCoral') ? '#ff7a59' : '#f6ead2',
    flagCol: has('flagPurple') ? '#8b5cf6' : '#e63950',
    hullCol: '#7c3548', bob: Math.sin(time * 1.3) * 2,
  });
  drawBoat(c, {
    hullX: 112, hullY: 386, hullW: 116, mastX: 168, sailTop: 322,
    sailCol: '#dbeafe', striped: has('sailBStriped'),
    flagCol: '#2a9d8f', hullCol: '#24506e', bob: Math.sin(time * 1.6 + 2) * 2,
  });
  // Buoy.
  const by = 374 + Math.sin(time * 2) * 2.5;
  const buoyA = has('buoyYellow') ? '#facc15' : '#e63950';
  const buoyB = has('buoyYellow') ? '#1f2937' : '#f6ead2';
  poly(c, [[492, by + 16], [518, by + 16], [512, by - 8], [498, by - 8]], buoyA);
  rect(c, 496, by + 2, 18, 7, buoyB);
  line(c, 505, by - 8, 505, by - 20, '#3a2b22', 3);
  circle(c, 505, by - 23, 4.5, '#ffd166');
  glow(c, 505, by - 23, 16, 'rgba(255,209,102,0.45)');
  if (level.weather === 'storm') {
    c.strokeStyle = 'rgba(200,225,255,0.4)'; c.lineWidth = 1.6;
    const rain = rng(99);
    for (let i = 0; i < 70; i++) {
      const x = (rain() * 600 + time * 90) % 580 - 10;
      const y = (rain() * 430 + time * 260) % 440;
      line(c, x, y, x - 5, y + 13, 'rgba(200,225,255,0.35)', 1.5);
    }
  }
}

export function drawScene(c, ox, oy, scale, level, side, time) {
  const kinds = new Set(level.diffs.map((d) => d.kind));
  const has = (kind) => side === 'right' && kinds.has(kind);
  c.save();
  c.translate(ox, oy);
  c.scale(scale, scale);
  c.beginPath(); c.rect(0, 0, SCENE_W, SCENE_H); c.clip();
  drawSky(c, level, has, time);
  drawLighthouse(c, level, has, time);
  drawHouses(c, level, has);
  drawLanterns(c, level, has, time);
  drawPierProps(c, level, has);
  drawWater(c, level, has, time);
  c.restore();
  // Frame.
  c.save();
  c.strokeStyle = 'rgba(255,209,102,0.75)'; c.lineWidth = 3;
  c.beginPath(); c.roundRect(ox, oy, SCENE_W * scale, SCENE_H * scale, 14); c.stroke();
  c.restore();
}
