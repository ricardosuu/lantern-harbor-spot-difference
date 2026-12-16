import { LEVELS, SCENE_W, SCENE_H } from './levels.js';
import { drawScene } from './render.js';
import { sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);

const state = {
  mode: 'menu', // menu | playing | clear | over | victory
  levelIndex: 0,
  found: new Set(),
  score: 0,
  lives: 5,
  hints: 3,
  elapsed: 0,
  startedAt: 0,
  message: 'Click a difference in either picture.',
  messageUntil: 0,
  hintId: null,
  hintUntil: 0,
  wrong: null, // {x,y,side,until}
  sparks: [],
  cursor: { x: 280, y: 215, side: 'left', visible: false },
  bonus: 0,
  shotFreeze: false,
};
let buttons = [];
let layout = null;
let W = 1280, H = 800;

function level() { return LEVELS[state.levelIndex]; }
function remaining() { return level().diffs.length - state.found.size; }
function now() { return performance.now() / 1000; }

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  W = window.innerWidth; H = window.innerHeight;
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const header = 122, footer = 58, gap = 22, margin = 24;
  const scale = Math.min((W - margin * 2 - gap) / 2 / SCENE_W, (H - header - footer) / SCENE_H);
  const pw = SCENE_W * scale, ph = SCENE_H * scale;
  const x0 = (W - pw * 2 - gap) / 2;
  const y0 = header + Math.max(0, (H - header - footer - ph) / 2);
  layout = {
    scale, pw, ph, header, footer,
    left: { x: x0, y: y0 },
    right: { x: x0 + pw + gap, y: y0 },
  };
}
window.addEventListener('resize', resize);
resize();

function say(text) { statusEl.textContent = text; }
function toast(text, seconds = 3.2) {
  state.message = text;
  state.messageUntil = now() + seconds;
  say(text);
}

function startLevel(index, keepScore = true) {
  state.levelIndex = Math.max(0, Math.min(LEVELS.length - 1, index));
  state.found = new Set();
  state.lives = 5;
  state.hints = 3;
  state.elapsed = 0;
  state.startedAt = now();
  state.hintId = null;
  state.wrong = null;
  state.sparks = [];
  state.bonus = 0;
  if (!keepScore) state.score = 0;
  state.mode = 'playing';
  toast(`${level().name} — find ${level().diffs.length} differences. ${level().blurb}`, 4.5);
}

function finishLevel() {
  const goal = level().timeGoal;
  state.bonus = Math.max(0, Math.round(goal - state.elapsed)) * 5 + state.lives * 40;
  state.score += state.bonus;
  state.mode = state.levelIndex >= LEVELS.length - 1 ? 'victory' : 'clear';
  sfx.clear();
  say(state.mode === 'victory' ? 'You cleared every harbor.' : 'Level clear.');
}

function checkPoint(sceneX, sceneY, side) {
  if (state.mode !== 'playing') return;
  const hit = level().diffs.find(
    (d) => !state.found.has(d.id) && Math.hypot(d.x - sceneX, d.y - sceneY) <= d.r + 8,
  );
  if (hit) {
    state.found.add(hit.id);
    state.score += 100;
    if (state.hintId === hit.id) state.hintId = null;
    for (let i = 0; i < 16; i++) {
      state.sparks.push({
        x: hit.x, y: hit.y, side,
        vx: (Math.random() - 0.5) * 130, vy: -Math.random() * 110 - 20,
        born: now(), life: 0.75 + Math.random() * 0.4,
      });
    }
    sfx.found();
    if (remaining() === 0) { toast(`Found it — ${hit.label}. Harbor complete!`); finishLevel(); }
    else toast(`Found it — ${hit.label}. ${remaining()} still to find.`);
  } else {
    // Clicking an already-found difference is free; anything else costs a life.
    const already = level().diffs.some(
      (d) => state.found.has(d.id) && Math.hypot(d.x - sceneX, d.y - sceneY) <= d.r + 8,
    );
    if (already) { toast('You already found that one.'); return; }
    state.lives -= 1;
    state.score = Math.max(0, state.score - 25);
    state.wrong = { x: sceneX, y: sceneY, side, until: now() + 0.9 };
    sfx.wrong();
    if (state.lives <= 0) {
      state.mode = 'over';
      sfx.over();
      say('Out of lives.');
    } else {
      toast(`Not there — ${state.lives} ${state.lives === 1 ? 'life' : 'lives'} left.`);
    }
  }
}

function useHint() {
  if (state.mode !== 'playing') return;
  const left = level().diffs.filter((d) => !state.found.has(d.id));
  if (!left.length) return;
  if (state.hints <= 0) { toast('No hints left this level.'); return; }
  state.hints -= 1;
  state.score = Math.max(0, state.score - 50);
  const pick = left[Math.floor(Math.random() * left.length)];
  state.hintId = pick.id;
  state.hintUntil = now() + 2.6;
  sfx.hint();
  toast('The amber ring shows where to look…', 2.6);
}

// ---------- drawing helpers ----------
function rr(x, y, w, h, r, fill, stroke) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke(); }
}
function text(str, x, y, size, color, align = 'left', weight = 700) {
  ctx.font = `${weight} ${size}px system-ui, "Segoe UI", sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillStyle = color; ctx.fillText(str, x, y);
}
function button(id, label, x, y, w, h, primary = false) {
  buttons.push({ id, x, y, w, h });
  rr(x, y, w, h, 12, primary ? '#f5b942' : 'rgba(23,52,86,0.92)', primary ? '#ffe1a0' : '#3d6ea5');
  text(label, x + w / 2, y + h / 2 + 1, 17, primary ? '#402a05' : '#eaf4ff', 'center', 800);
}
function fmtTime(sec) {
  const s = Math.floor(sec);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function drawBackground(t) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#0a1e3c'); g.addColorStop(1, '#050f20');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(220,238,255,0.5)';
  for (let i = 0; i < 60; i++) {
    const x = (i * 173.3) % W, y = (i * 97.7) % 110;
    ctx.globalAlpha = 0.25 + 0.35 * Math.abs(Math.sin(t + i));
    ctx.beginPath(); ctx.arc(x, y, 1.3, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawHud(t) {
  const lv = level();
  text('🏮 Lantern Harbor', 26, 34, 30, '#ffe9b8', 'left', 900);
  text('Spot the Difference', 27, 64, 16, '#9fc3e8', 'left', 600);
  text(lv.name, 26, 94, 17, '#eaf4ff', 'left', 800);

  // The big remaining counter, dead centre.
  const rem = remaining();
  const pillW = 330;
  rr(W / 2 - pillW / 2, 14, pillW, 82, 20, 'rgba(10,32,60,0.95)', '#f5b942');
  text(String(rem), W / 2 - 92, 56, 58, '#ffd166', 'center', 900);
  text(rem === 1 ? 'DIFFERENCE' : 'DIFFERENCES', W / 2 + 58, 40, 21, '#ffffff', 'center', 900);
  text('STILL TO FIND', W / 2 + 58, 68, 17, '#9fc3e8', 'center', 800);
  // Found dots under the pill.
  const total = lv.diffs.length;
  for (let i = 0; i < total; i++) {
    const x = W / 2 + (i - (total - 1) / 2) * 30;
    ctx.beginPath(); ctx.arc(x, 110, 9, 0, Math.PI * 2);
    ctx.fillStyle = i < state.found.size ? '#3ddc84' : 'rgba(255,255,255,0.18)';
    ctx.fill();
    if (i < state.found.size) text('✓', x, 111, 12, '#06351c', 'center', 900);
  }

  const rx = W - 26;
  text(`Score ${state.score}`, rx, 30, 22, '#ffffff', 'right', 900);
  text(`⏱ ${fmtTime(state.elapsed)}`, rx, 60, 19, '#cfe6ff', 'right', 800);
  let hearts = '';
  for (let i = 0; i < 5; i++) hearts += i < state.lives ? '♥' : '♡';
  text(hearts, rx, 88, 21, '#ff7a90', 'right', 900);
  text(`Found ${state.found.size} of ${total}`, rx, 112, 15, '#9fc3e8', 'right', 700);
  void t;
}

function drawMarkers(t) {
  const { scale, left, right } = layout;
  for (const origin of [left, right]) {
    for (const d of level().diffs) {
      const x = origin.x + d.x * scale, y = origin.y + d.y * scale;
      if (state.found.has(d.id)) {
        const r = Math.max(20, d.r * scale * 0.92);
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.strokeStyle = '#3ddc84'; ctx.lineWidth = 4.5; ctx.stroke();
        ctx.beginPath(); ctx.arc(x, y, r + 6, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(61,220,132,0.35)'; ctx.lineWidth = 3; ctx.stroke();
        ctx.beginPath(); ctx.arc(x + r * 0.72, y - r * 0.72, 13, 0, Math.PI * 2);
        ctx.fillStyle = '#3ddc84'; ctx.fill();
        text('✓', x + r * 0.72, y - r * 0.72 + 1, 16, '#06351c', 'center', 900);
      } else if (state.hintId === d.id && t < state.hintUntil) {
        const r = Math.max(24, d.r * scale) + Math.sin(t * 7) * 5;
        ctx.save();
        ctx.setLineDash([9, 7]);
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.strokeStyle = '#ffb703'; ctx.lineWidth = 4; ctx.stroke();
        ctx.restore();
      }
    }
  }
  if (state.wrong && t < state.wrong.until) {
    const origin = state.wrong.side === 'left' ? left : right;
    const x = origin.x + state.wrong.x * scale, y = origin.y + state.wrong.y * scale;
    ctx.strokeStyle = '#ff5964'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - 14, y - 14); ctx.lineTo(x + 14, y + 14);
    ctx.moveTo(x + 14, y - 14); ctx.lineTo(x - 14, y + 14);
    ctx.stroke();
  }
  // Sparkles.
  state.sparks = state.sparks.filter((s) => t - s.born < s.life);
  for (const s of state.sparks) {
    const origin = s.side === 'left' ? left : right;
    const age = t - s.born;
    const x = origin.x + (s.x + s.vx * age) * scale;
    const y = origin.y + (s.y + s.vy * age + 160 * age * age) * scale;
    ctx.globalAlpha = Math.max(0, 1 - age / s.life);
    ctx.beginPath(); ctx.arc(x, y, 3.4, 0, Math.PI * 2);
    ctx.fillStyle = '#ffe9a8'; ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Keyboard lantern cursor, mirrored on both pictures.
  if (state.cursor.visible && state.mode === 'playing') {
    for (const origin of [left, right]) {
      const x = origin.x + state.cursor.x * scale, y = origin.y + state.cursor.y * scale;
      ctx.beginPath(); ctx.arc(x, y, 17, 0, Math.PI * 2);
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.6; ctx.stroke();
      ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2);
      ctx.fillStyle = '#ffd166'; ctx.fill();
    }
  }
}

function drawFooter() {
  const y = H - 30;
  const msg = state.message;
  text(msg, 26, y, 17, '#d9ecff', 'left', 650);
  const bw = 150, gap = 12;
  button('hint', `💡 Hint (${state.hints})`, W - 26 - bw * 2 - gap, H - 50, bw, 40);
  button('restart', '↻ Restart', W - 26 - bw, H - 50, bw, 40);
}

function overlayPanel(title, lines, actions) {
  ctx.fillStyle = 'rgba(3,10,22,0.62)';
  ctx.fillRect(0, 0, W, H);
  const pw = Math.min(620, W - 60), ph = 300 + actions.length * 8;
  const x = (W - pw) / 2, y = (H - ph) / 2;
  rr(x, y, pw, ph, 24, 'rgba(10,32,60,0.97)', '#f5b942');
  text(title, W / 2, y + 56, 38, '#ffe9b8', 'center', 900);
  lines.forEach((ln, i) => text(ln, W / 2, y + 106 + i * 30, 18, '#d9ecff', 'center', 650));
  const bw = 240;
  actions.forEach((a, i) => {
    button(a.id, a.label, W / 2 - bw / 2, y + ph - 76 - (actions.length - 1 - i) * 60, bw, 50, i === 0);
  });
}

function draw(t) {
  buttons = [];
  drawBackground(t);
  const animT = state.shotFreeze ? 12.3 : t;
  drawScene(ctx, layout.left.x, layout.left.y, layout.scale, level(), 'left', animT);
  drawScene(ctx, layout.right.x, layout.right.y, layout.scale, level(), 'right', animT);
  text('ORIGINAL', layout.left.x + 14, layout.left.y + 20, 14, 'rgba(255,255,255,0.85)', 'left', 900);
  text('CHANGED', layout.right.x + 14, layout.right.y + 20, 14, 'rgba(255,233,184,0.95)', 'left', 900);
  drawMarkers(t);
  drawHud(t);
  drawFooter();

  if (state.mode === 'menu') {
    overlayPanel('🏮 Lantern Harbor', [
      'Two harbor pictures, side by side — but not quite identical.',
      'Click every difference in either picture. Wrong clicks cost a life.',
      'Three harbors await: 5, then 6, then 7 differences.',
      'Mouse, or arrow keys + Space.  H = hint · R = restart',
    ], [
      { id: 'start', label: '▶  Start Level 1' },
      { id: 'start2', label: 'Start Level 2 · Market Quay' },
      { id: 'start3', label: 'Start Level 3 · Storm Cove' },
    ]);
  } else if (state.mode === 'clear') {
    overlayPanel('🎉 Harbor Clear!', [
      `${level().short} complete in ${fmtTime(state.elapsed)}.`,
      `Time & lives bonus: +${state.bonus}`,
      `Score so far: ${state.score}`,
      `Next: ${LEVELS[state.levelIndex + 1].name}`,
    ], [{ id: 'next', label: '▶  Next Harbor' }]);
  } else if (state.mode === 'victory') {
    overlayPanel('🏆 Master of the Harbor!', [
      'You found every difference in all three harbors.',
      `Final score: ${state.score}`,
      `Last harbor time: ${fmtTime(state.elapsed)}`,
    ], [{ id: 'again', label: '▶  Play Again' }]);
  } else if (state.mode === 'over') {
    overlayPanel('🌫 Out of Lives', [
      `The fog rolls in over ${level().short}…`,
      `${remaining()} ${remaining() === 1 ? 'difference' : 'differences'} still hiding.`,
      `Score: ${state.score}`,
    ], [
      { id: 'retry', label: '↻  Try This Harbor Again' },
      { id: 'menu', label: 'Back to Menu' },
    ]);
  }
}

function frame() {
  const t = now();
  if (state.mode === 'playing' && !state.shotFreeze) state.elapsed = t - state.startedAt;
  draw(t);
  requestAnimationFrame(frame);
}

// ---------- input ----------
function handleButton(id) {
  sfx.click();
  if (id === 'start') startLevel(0, false);
  else if (id === 'start2') startLevel(1, false);
  else if (id === 'start3') startLevel(2, false);
  else if (id === 'next') startLevel(state.levelIndex + 1, true);
  else if (id === 'again') startLevel(0, false);
  else if (id === 'retry') startLevel(state.levelIndex, true);
  else if (id === 'menu') { state.mode = 'menu'; }
  else if (id === 'hint') useHint();
  else if (id === 'restart') startLevel(state.levelIndex, state.mode !== 'menu');
}

canvas.addEventListener('pointerdown', (e) => {
  const x = e.clientX, y = e.clientY;
  for (const b of [...buttons].reverse()) {
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) { handleButton(b.id); return; }
  }
  if (state.mode !== 'playing') return;
  for (const [side, origin] of [['left', layout.left], ['right', layout.right]]) {
    const sx = (x - origin.x) / layout.scale;
    const sy = (y - origin.y) / layout.scale;
    if (sx >= 0 && sx <= SCENE_W && sy >= 0 && sy <= SCENE_H) {
      state.cursor = { x: sx, y: sy, side, visible: state.cursor.visible };
      checkPoint(sx, sy, side);
      return;
    }
  }
});

window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  const step = e.shiftKey ? 28 : 12;
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  if (k.startsWith('arrow') || ['w', 'a', 's', 'd'].includes(k)) {
    state.cursor.visible = true;
    if (k === 'arrowleft' || k === 'a') state.cursor.x -= step;
    if (k === 'arrowright' || k === 'd') state.cursor.x += step;
    if (k === 'arrowup' || k === 'w') state.cursor.y -= step;
    if (k === 'arrowdown' || k === 's') state.cursor.y += step;
    state.cursor.x = Math.max(0, Math.min(SCENE_W, state.cursor.x));
    state.cursor.y = Math.max(0, Math.min(SCENE_H, state.cursor.y));
  } else if (k === ' ' || k === 'enter') {
    if (state.mode === 'menu') startLevel(0, false);
    else if (state.mode === 'clear') startLevel(state.levelIndex + 1, true);
    else if (state.mode === 'victory') startLevel(0, false);
    else if (state.mode === 'over') startLevel(state.levelIndex, true);
    else { state.cursor.visible = true; checkPoint(state.cursor.x, state.cursor.y, state.cursor.side); }
  } else if (k === 'h') useHint();
  else if (k === 'r') startLevel(state.levelIndex, state.mode !== 'menu');
  else if (k === 'm') state.mode = 'menu';
  else if (k === 'tab') { e.preventDefault(); state.cursor.side = state.cursor.side === 'left' ? 'right' : 'left'; state.cursor.visible = true; }
});

// ---------- screenshot presets (?shot=1..4): real gameplay states ----------
function applyShot(n) {
  const presets = {
    1: { level: 0, found: ['moon', 'sail'], score: 200, lives: 5, hints: 3, elapsed: 42,
         msg: 'Found it — the big sail turned coral. 3 still to find.' },
    2: { level: 1, found: ['stripe', 'cat', 'buoy'], score: 640, lives: 4, hints: 2, elapsed: 78,
         msg: 'Found it — the pier cat wandered off. 3 still to find.' },
    3: { level: 2, found: ['beam', 'flag'], score: 980, lives: 5, hints: 2, elapsed: 96,
         msg: 'Found it — the lighthouse beam went out. 5 still to find.', hint: 'lantern' },
    4: { level: 0, found: ['lamp', 'lantern', 'window'], score: 300, lives: 4, hints: 3, elapsed: 65,
         msg: 'Found it — a harbor lantern is missing. 2 still to find.' },
  };
  const p = presets[n] || presets[1];
  startLevel(p.level, false);
  state.found = new Set(p.found);
  state.score = p.score;
  state.lives = p.lives;
  state.hints = p.hints;
  state.elapsed = p.elapsed;
  state.shotFreeze = true;
  state.message = p.msg;
  if (p.hint) { state.hintId = p.hint; state.hintUntil = now() + 9999; }
}
if (params.has('shot')) applyShot(Number(params.get('shot')) || 1);

requestAnimationFrame(frame);
