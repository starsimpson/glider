// The game: touch the left or right half of the screen to glide that way.
import { W, H, makeGlider, step } from './physics.js';
import { ROOMS } from './rooms.js';
import { drawRoom, drawGlider, star } from './draw.js';
import * as sound from './sound.js';
import { openPainter, isOpen } from './painter.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

// ---- screen layout -------------------------------------------------------
let cw = 0, ch = 0, dpr = 1, scale = 1, ox = 0, oy = 0;
function resize() {
  dpr = Math.min(2, window.devicePixelRatio || 1);
  cw = window.innerWidth;
  ch = window.innerHeight;
  canvas.width = Math.round(cw * dpr);
  canvas.height = Math.round(ch * dpr);
  canvas.style.width = cw + 'px';
  canvas.style.height = ch + 'px';
  scale = Math.min(cw / W, ch / H);
  ox = (cw - W * scale) / 2;
  oy = (ch - H * scale) / 2;
}
window.addEventListener('resize', resize);
resize();

// ---- touch input: which half is held -----------------------------------
const held = new Map(); // pointerId -> -1 | 1, in the order pressed
function input() {
  let last = 0;
  for (const side of held.values()) last = side;
  return last;
}
canvas.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  sound.wake();
  if (isOpen()) return;
  if (tappedPainting(e)) { paint(); return; }
  held.delete(e.pointerId);
  held.set(e.pointerId, e.clientX < cw / 2 ? -1 : 1);
  if (state === 'wait') { state = 'fly'; sound.start(); }
});
canvas.addEventListener('pointermove', (e) => {
  if (held.has(e.pointerId)) held.set(e.pointerId, e.clientX < cw / 2 ? -1 : 1);
});
for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) {
  canvas.addEventListener(ev, (e) => held.delete(e.pointerId));
}
// Arrow keys do the same, for trying it out on a laptop.
const KEYS = { ArrowLeft: -1, ArrowRight: 1 };
window.addEventListener('keydown', (e) => {
  const side = KEYS[e.key];
  if (!side || isOpen()) return;
  e.preventDefault();
  if (e.repeat) return;
  sound.wake();
  held.delete(e.key);
  held.set(e.key, side);
  if (state === 'wait') { state = 'fly'; sound.start(); }
});
window.addEventListener('keyup', (e) => held.delete(e.key));
window.addEventListener('blur', () => held.clear());
for (const ev of ['gesturestart', 'contextmenu', 'touchmove']) {
  document.addEventListener(ev, (e) => e.preventDefault(), { passive: false });
}

// ---- paintings on the wall ----------------------------------------------
// One per room, kept in this browser so they're still there next time.
const SAVE = 'glider-paintings';
const pictures = new Map(); // room name -> canvas or image
try {
  const saved = JSON.parse(localStorage.getItem(SAVE) || '{}');
  for (const [name, url] of Object.entries(saved)) {
    const img = new Image();
    img.onload = () => pictures.set(name, img);
    img.src = url;
  }
} catch { /* nothing saved yet */ }

function savePicture(name, pic) {
  pictures.set(name, pic);
  try {
    const saved = JSON.parse(localStorage.getItem(SAVE) || '{}');
    saved[name] = pic.toDataURL('image/png');
    localStorage.setItem(SAVE, JSON.stringify(saved));
  } catch { /* storage full: it stays on the wall until the page is closed */ }
}

function tappedPainting(e) {
  const p = room.painting;
  if (!p || slide || state === 'crash') return false;
  const x = (e.clientX - ox) / scale, y = (e.clientY - oy) / scale;
  const m = 20; // a little extra room around the frame for small fingers
  return x > p.x - m && x < p.x + p.w + m && y > p.y - m && y < p.y + p.h + m;
}

function paint() {
  held.clear();
  const forRoom = room;
  openPainter(pictures.get(forRoom.name), (pic) => {
    savePicture(forRoom.name, pic);
    sound.arrive();
  });
}

// ---- game state ----------------------------------------------------------
let roomIndex = 0;
let room = ROOMS[0];
let g = makeGlider(room);
let state = 'wait'; // wait | fly | crash | arrive
let timer = 0;
let time = 0;
let done = 0; // rooms flown through this time round the house
let banner = { text: room.name, small: '', age: 0 };
let crashAt = null;
let slide = null; // { from, to, gx0, gy0, facing }
const sparks = [];

function burst(x, y, n, colors) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 120 + Math.random() * 380;
    sparks.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 200,
      life: 1.2 + Math.random() * 0.8, age: 0, r: 8 + Math.random() * 10,
      color: colors[i % colors.length], spin: Math.random() * 6,
    });
  }
}

function update(dt) {
  time += dt;
  banner.age += dt;
  for (let i = sparks.length - 1; i >= 0; i--) {
    const s = sparks[i];
    s.age += dt;
    s.vy += 500 * dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    if (s.age > s.life) sparks.splice(i, 1);
  }

  if (state === 'wait') {
    g.y = room.start.y + Math.sin(time * 2.2) * 6;
    g.tilt = Math.sin(time * 2.2 + 1) * 0.06;
    return;
  }

  if (state === 'fly') {
    const e = step(g, input(), room, dt);
    if (e === 'crash') {
      state = 'crash';
      timer = 0;
      crashAt = { x: g.x, y: g.y };
      sound.bump();
    } else if (e === 'exit') {
      startSlide();
    }
    return;
  }

  if (state === 'crash') {
    timer += dt;
    g.y += 40 * dt;
    if (timer > 1.1) {
      g = makeGlider(room);
      state = 'wait';
    }
    return;
  }

  if (state === 'arrive') {
    timer += dt;
    if (timer >= SLIDE) finishSlide();
  }
}

const SLIDE = 1.1;
function startSlide() {
  const next = (roomIndex + 1) % ROOMS.length;
  slide = { from: room, to: ROOMS[next], gx0: g.x, gy0: g.y, facing: g.facing };
  roomIndex = next;
  room = ROOMS[next];
  state = 'arrive';
  timer = 0;
  done++;
}

function finishSlide() {
  slide = null;
  g = makeGlider(room);
  state = 'wait';
  const cx = ox + W * scale * 0.5, cy = oy + H * scale * 0.35;
  if (roomIndex === 0) {
    banner = { text: 'Yay!', small: 'All the way through the house!', age: 0 };
    burst(cx, cy, 90, ['#ffd24a', '#e76f51', '#2a9d8f', '#9c89b8', '#ffffff']);
    sound.home();
    done = 0;
  } else {
    banner = { text: room.name, small: '', age: 0 };
    burst(cx, cy, 40, ['#ffd24a', '#ffe58a', '#ffffff']);
    sound.arrive();
  }
}

// ---- drawing --------------------------------------------------------------
function ease(p) { return p < 0.5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2; }

function draw() {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  // around the room: sky above, grass below
  const sky = ctx.createLinearGradient(0, 0, 0, ch);
  sky.addColorStop(0, '#bfe6fb');
  sky.addColorStop(0.75, '#e8f6fd');
  sky.addColorStop(1, '#bfe3b4');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, cw, ch);
  if (oy > 40) {
    // a roof over the house when there is room for one
    ctx.fillStyle = '#c0504d';
    ctx.beginPath();
    ctx.moveTo(ox - 20, oy + 4);
    ctx.lineTo(ox + W * scale / 2, Math.max(8, oy - Math.min(oy - 8, W * scale * 0.28)));
    ctx.lineTo(ox + W * scale + 20, oy + 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#9ccf8b';
    ctx.fillRect(0, oy + H * scale - 2, cw, ch);
  }

  ctx.save();
  ctx.translate(ox, oy);
  ctx.scale(scale, scale);
  ctx.beginPath();
  ctx.rect(0, 0, W, H);
  ctx.clip();

  if (slide) {
    const p = ease(Math.min(1, timer / SLIDE));
    const cam = p * W;
    ctx.save(); ctx.translate(-cam, 0); drawRoom(ctx, slide.from, time, pictures.get(slide.from.name)); ctx.restore();
    ctx.save(); ctx.translate(W - cam, 0); drawRoom(ctx, slide.to, time, pictures.get(slide.to.name)); ctx.restore();
    // the glider flies across the gap into the new room
    const q = Math.min(1, timer / SLIDE);
    const gx = slide.gx0 + (W + slide.to.start.x - slide.gx0) * q;
    const gy = slide.gy0 + (slide.to.start.y - slide.gy0) * q;
    drawGlider(ctx, { x: gx - cam, y: gy, facing: 1, tilt: -0.1 });
  } else {
    drawRoom(ctx, room, time, pictures.get(room.name));
    if (state === 'crash') {
      const p = Math.min(1, timer / 1.1);
      ctx.fillStyle = `rgba(255,255,255,${0.7 * (1 - p)})`;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(crashAt.x + Math.cos(a) * p * 50, crashAt.y + Math.sin(a) * p * 30, 14 * (1 - p) + 4, 0, Math.PI * 2);
        ctx.fill();
      }
      drawGlider(ctx, g, { spin: p * 5, alpha: 1 - p, scale: 1 - p * 0.4 });
    } else {
      drawGlider(ctx, g);
    }
  }
  ctx.restore();

  drawProgress();
  drawHints();
  drawBanner();
  drawSparks();
}

function drawProgress() {
  // one star per room; gold once flown through
  const n = ROOMS.length;
  const r = Math.max(12, Math.min(20, 16 * scale));
  const gap = r * 2.8;
  const y = oy > 60 ? oy + H * scale + Math.min(50, (ch - oy - H * scale) / 4) : oy + 20 * scale;
  const x0 = cw / 2 - ((n - 1) * gap) / 2;
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = i < done ? '#ffc93c' : 'rgba(255,255,255,0.6)';
    star(ctx, x0 + i * gap, y, r);
    ctx.strokeStyle = 'rgba(120,90,40,0.5)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

function arrow(x, y, dir, size, alpha) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = 'rgba(70,80,110,0.6)';
  ctx.lineWidth = 4;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(size, 0);
  ctx.lineTo(0, -size * 0.8);
  ctx.lineTo(0, -size * 0.35);
  ctx.lineTo(-size * 0.8, -size * 0.35);
  ctx.lineTo(-size * 0.8, size * 0.35);
  ctx.lineTo(0, size * 0.35);
  ctx.lineTo(0, size * 0.8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawHints() {
  const now = input();
  // Upright, there is empty grass under the house: put the arrows there, big,
  // instead of over the furniture.
  const below = ch - oy - H * scale;
  const onGrass = below > 180;
  const size = onGrass ? Math.min(80, below * 0.3) : Math.min(70, cw * 0.06);
  const y = onGrass ? oy + H * scale + below * 0.6 : ch / 2;
  const pulse = state === 'wait' ? 0.55 + 0.35 * Math.sin(time * 4) : onGrass ? 0.5 : 0.25;
  for (const dir of [-1, 1]) {
    if (now === dir) {
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(dir < 0 ? 0 : cw / 2, 0, cw / 2, ch);
    }
    const edge = onGrass ? cw * 0.2 : size * 1.3;
    const x = dir < 0 ? edge : cw - edge;
    arrow(x, y, dir, size, now === dir ? 0.9 : pulse);
  }
}

function drawBanner() {
  const life = 2.6;
  if (banner.age > life) return;
  const a = Math.min(1, banner.age * 4, (life - banner.age) * 2);
  const size = Math.round(Math.min(110, cw * 0.1));
  // below the ceiling, centred, where it won't sit on the glider's start
  const y = oy + H * scale * 0.47; // mid-room, clear of the paintings
  ctx.save();
  ctx.globalAlpha = a;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `800 ${size}px ui-rounded, "SF Pro Rounded", system-ui, sans-serif`;
  ctx.lineWidth = size * 0.14;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#ffffff';
  ctx.fillStyle = '#3a3f63';
  const bob = (1 - Math.min(1, banner.age * 3)) * 30;
  ctx.strokeText(banner.text, cw / 2, y - bob);
  ctx.fillText(banner.text, cw / 2, y - bob);
  if (banner.small) {
    ctx.font = `700 ${Math.round(size * 0.36)}px ui-rounded, system-ui, sans-serif`;
    ctx.lineWidth = size * 0.07;
    ctx.strokeText(banner.small, cw / 2, y + size * 0.8);
    ctx.fillText(banner.small, cw / 2, y + size * 0.8);
  }
  ctx.restore();
}

function drawSparks() {
  for (const s of sparks) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - s.age / s.life);
    ctx.fillStyle = s.color;
    ctx.translate(s.x, s.y);
    ctx.rotate(s.spin * s.age);
    star(ctx, 0, 0, s.r);
    ctx.restore();
  }
}

// ---- main loop: physics in small fixed steps -----------------------------
let last = performance.now();
let acc = 0;
const DT = 1 / 120;
function frame(now) {
  acc += Math.min(0.1, (now - last) / 1000);
  last = now;
  if (isOpen()) acc = 0; // the game waits while a picture is being painted
  while (acc >= DT) { update(DT); acc -= DT; }
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
document.addEventListener('visibilitychange', () => {
  last = performance.now();
  held.clear();
});

// For checking the game from the browser's console while developing.
window.glider = { get state() { return state; }, get room() { return room.name; }, get g() { return g; } };

if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
