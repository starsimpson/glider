// Drawing a room, its warm air and the glider, in room units.
//
// One rule for the eye: a thick dark outline means "bump". Furniture and the
// floor have it; windows, pictures and cords are pale and have none.
import { W, H, CEIL, FLOOR, WALL } from './physics.js';

function rrect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function fillR(ctx, x, y, w, h, r, color) {
  rrect(ctx, x, y, w, h, r);
  ctx.fillStyle = color;
  ctx.fill();
}

// A framed picture: blank white until painted (img is a canvas or image).
function drawPainting(ctx, p, img, t) {
  ctx.strokeStyle = 'rgba(80,60,40,0.22)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(p.x + 14, p.y - 8); ctx.lineTo(p.x + p.w / 2, p.y - 30); ctx.lineTo(p.x + p.w - 14, p.y - 8);
  ctx.stroke();
  fillR(ctx, p.x - 8, p.y - 8, p.w + 16, p.h + 16, 5, '#e0cba0');
  fillR(ctx, p.x - 4, p.y - 4, p.w + 8, p.h + 8, 3, '#efe0c0');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(p.x, p.y, p.w, p.h);
  if (img) {
    ctx.drawImage(img, p.x, p.y, p.w, p.h);
  } else {
    // a brush in the corner, gently bobbing, says "paint me"
    ctx.save();
    ctx.translate(p.x + p.w - 26, p.y + p.h - 26 + Math.sin(t * 3) * 3);
    ctx.rotate(-0.7);
    fillR(ctx, -4, -26, 8, 30, 3, '#c98f5a');
    fillR(ctx, -6, 2, 12, 8, 2, '#9aa6ab');
    ctx.fillStyle = '#e76f51';
    ctx.beginPath(); ctx.moveTo(-6, 10); ctx.lineTo(6, 10); ctx.lineTo(0, 24); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = 'rgba(0,0,0,0.06)';
  ctx.fillRect(p.x, p.y, p.w, 4);
}

export function drawRoom(ctx, room, t, picture) {
  // Wall with soft stripes
  ctx.fillStyle = room.wall;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = room.stripe;
  for (let x = 20; x < W; x += 80) ctx.fillRect(x, CEIL, 34, FLOOR - CEIL);

  // Window with sky and a slow cloud
  const win = room.window;
  if (win) {
    fillR(ctx, win.x - 10, win.y - 10, win.w + 20, win.h + 20, 10, '#fff8ec');
    const sky = ctx.createLinearGradient(0, win.y, 0, win.y + win.h);
    sky.addColorStop(0, '#8fcdf0');
    sky.addColorStop(1, '#d6f0fb');
    ctx.save();
    rrect(ctx, win.x, win.y, win.w, win.h, 6);
    ctx.fillStyle = sky;
    ctx.fill();
    ctx.clip();
    const cx = win.x + ((t * 8) % (win.w + 120)) - 60;
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    for (const [dx, dy, r] of [[0, 0, 16], [18, -6, 20], [38, 2, 14]]) {
      ctx.beginPath();
      ctx.arc(cx + dx, win.y + win.h * 0.35 + dy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    ctx.fillStyle = '#fff8ec';
    ctx.fillRect(win.x + win.w / 2 - 4, win.y, 8, win.h);
    ctx.fillRect(win.x, win.y + win.h / 2 - 4, win.w, 8);
    // fade it into the wall: it's far away, nothing to bump into
    ctx.globalAlpha = 0.5;
    fillR(ctx, win.x - 11, win.y - 11, win.w + 22, win.h + 22, 11, room.wall);
    ctx.globalAlpha = 1;
  }

  if (room.painting) drawPainting(ctx, room.painting, picture, t);

  // Ceiling and floor
  ctx.fillStyle = room.trim;
  ctx.fillRect(0, 0, W, CEIL);
  ctx.fillStyle = room.floor;
  ctx.fillRect(0, FLOOR, W, H - FLOOR);
  ctx.fillStyle = 'rgba(0,0,0,0.08)';
  for (let x = 0; x < W; x += 120) ctx.fillRect(x, FLOOR, 3, H - FLOOR);
  // the floor is a bump too, so it gets the same edge as the furniture
  ctx.fillStyle = HALO;
  ctx.fillRect(0, FLOOR - 4, W, 4);
  ctx.fillStyle = EDGE;
  ctx.fillRect(0, FLOOR, W, 6);

  // Side walls: an opening on the left (where we came in) and the door out
  ctx.fillStyle = room.trim;
  ctx.fillRect(0, CEIL, WALL, FLOOR - CEIL);
  ctx.fillRect(W - WALL, CEIL, WALL, FLOOR - CEIL);
  ctx.fillStyle = 'rgba(255,248,236,0.55)';
  ctx.fillRect(W - WALL, room.door.top, WALL, room.door.bottom - room.door.top);
  // a glowing frame so the way out is easy to see
  const glow = 0.55 + 0.25 * Math.sin(t * 3);
  ctx.strokeStyle = `rgba(255,214,90,${glow})`;
  ctx.lineWidth = 8;
  ctx.strokeRect(W - WALL - 4, room.door.top, WALL + 8, room.door.bottom - room.door.top);

  for (const v of room.vents) drawVent(ctx, v, t);
  for (const th of room.things) drawSolid(ctx, th);
}

function drawVent(ctx, v, t) {
  const top = FLOOR - v.reach;
  // warm glow column
  const g = ctx.createLinearGradient(0, FLOOR, 0, top);
  g.addColorStop(0, 'rgba(255,150,60,0.30)');
  g.addColorStop(0.6, 'rgba(255,180,90,0.12)');
  g.addColorStop(1, 'rgba(255,200,120,0)');
  ctx.fillStyle = g;
  ctx.fillRect(v.x - v.w / 2, top, v.w, FLOOR - top);

  // wavy ribbons of rising air
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  for (let k = 0; k < 3; k++) {
    const off = (k - 1) * v.w * 0.28;
    ctx.beginPath();
    for (let y = FLOOR - 8; y > top; y -= 12) {
      const x = v.x + off + Math.sin(y * 0.03 + t * 3 + k * 2) * 9;
      if (y === FLOOR - 8) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = 'rgba(255,140,50,0.22)';
    ctx.stroke();
  }
  // little specks drifting up (where they are depends only on time)
  for (let i = 0; i < 10; i++) {
    const p = ((t * 0.35 + i * 0.1) % 1);
    const y = FLOOR - p * v.reach;
    const x = v.x + Math.sin(i * 7.3 + t * 2 + p * 6) * v.w * 0.35;
    ctx.fillStyle = `rgba(255,120,40,${0.5 * (1 - p)})`;
    ctx.beginPath();
    ctx.arc(x, y, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  // the grille in the floor
  fillR(ctx, v.x - v.w / 2 + 10, FLOOR - 4, v.w - 20, 16, 4, '#6b6b6b');
  ctx.fillStyle = '#3d3d3d';
  for (let x = v.x - v.w / 2 + 20; x < v.x + v.w / 2 - 14; x += 12) ctx.fillRect(x, FLOOR, 5, 9);
}

// ---- furniture -----------------------------------------------------------
const EDGE = '#2b2d42';
const HALO = 'rgba(255,255,255,0.85)';
const PAD = 16;   // space around a thing for its outline
const SHARP = 2;  // sprite pixels per room unit
const sprites = new Map();

function sheet(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.ceil(w * SHARP);
  c.height = Math.ceil(h * SHARP);
  return c;
}

// Draws a thing once, with a dark outline and a light halo around its shape,
// and keeps the picture.
function spriteOf(th) {
  if (sprites.has(th)) return sprites.get(th);
  const w = th.w + PAD * 2, h = th.h + PAD * 2;
  const art = sheet(w, h), a = art.getContext('2d');
  a.scale(SHARP, SHARP);
  a.translate(PAD - th.x, PAD - th.y);
  drawThing(a, th);

  const out = sheet(w, h), o = out.getContext('2d');
  for (const [color, r] of [[HALO, 9], [EDGE, 5]]) {
    const shape = sheet(w, h), s = shape.getContext('2d');
    for (let i = 0; i < 32; i++) {
      const ang = (i / 32) * Math.PI * 2;
      s.drawImage(art, Math.cos(ang) * r * SHARP, Math.sin(ang) * r * SHARP);
    }
    s.globalCompositeOperation = 'source-in';
    s.fillStyle = color;
    s.fillRect(0, 0, shape.width, shape.height);
    o.drawImage(shape, 0, 0);
  }
  o.drawImage(art, 0, 0);
  sprites.set(th, out);
  return out;
}

function drawSolid(ctx, th) {
  const w = th.w + PAD * 2, h = th.h + PAD * 2;
  if (th.kind === 'lamp' || th.kind === 'mobile') {
    // the cord can be flown through, so it stays faint
    ctx.strokeStyle = 'rgba(80,80,90,0.3)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(th.x + th.w / 2, CEIL); ctx.lineTo(th.x + th.w / 2, th.y); ctx.stroke();
  }
  ctx.save();
  ctx.beginPath(); ctx.rect(th.x - PAD, 0, w, FLOOR + 2); ctx.clip(); // stands on the floor
  ctx.drawImage(spriteOf(th), th.x - PAD, th.y - PAD, w, h);
  ctx.restore();
}

// The things themselves. Each fills its box and stays inside it.
function drawThing(ctx, th) {
  const { x, y, w, h } = th;
  switch (th.kind) {
    case 'bench': // a toy chest to sit on
      fillR(ctx, x + 4, y + 10, w - 8, h - 10, 4, '#8f5d38');
      fillR(ctx, x, y, w, 20, 6, '#b0764a');
      fillR(ctx, x + w / 2 - 10, y + 16, 20, 16, 4, '#f2c14e');
      break;
    case 'ball':
      ctx.fillStyle = '#e94f4f';
      ctx.beginPath(); ctx.arc(x + w / 2, y + h / 2, w / 2, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(x + w / 2, y + h / 2, w / 2 - 8, -0.6, 0.9); ctx.stroke();
      break;
    case 'plant':
      fillR(ctx, x + w * 0.1, y + h * 0.55, w * 0.8, h * 0.45, 8, '#c9653d');
      for (let i = 0; i < 5; i++) {
        const a = -Math.PI / 2 + (i - 2) * 0.18;
        ctx.fillStyle = i % 2 ? '#3f8a4f' : '#57a866';
        ctx.beginPath();
        ctx.ellipse(x + w / 2 + (i - 2) * w * 0.12, y + h * 0.33 + Math.abs(i - 2) * h * 0.03, w * 0.17, h * 0.31, a + Math.PI / 2, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    case 'table': // a cloth down to the floor, so there's no gap to fly into
      fillR(ctx, x + 6, y + 8, w - 12, h - 8, 4, '#e8704f');
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      for (let sx = x + 26; sx < x + w - 24; sx += 40) ctx.fillRect(sx, y + 20, 16, h - 20);
      fillR(ctx, x, y, w, 22, 6, '#f08a6b');
      break;
    case 'fridge':
      fillR(ctx, x, y, w, h, 14, '#f4f7f8');
      ctx.strokeStyle = '#c7d0d4'; ctx.lineWidth = 4;
      rrect(ctx, x, y, w, h, 14); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x, y + h * 0.35); ctx.lineTo(x + w, y + h * 0.35); ctx.stroke();
      fillR(ctx, x + 12, y + 30, 8, 50, 4, '#9aa6ab');
      fillR(ctx, x + 12, y + h * 0.35 + 30, 8, 70, 4, '#9aa6ab');
      fillR(ctx, x + 50, y + h * 0.5, 30, 36, 4, '#f6d55c'); // a drawing stuck on it
      break;
    case 'lamp':
      ctx.fillStyle = '#f2b632';
      ctx.beginPath();
      ctx.moveTo(x + w * 0.22, y); ctx.lineTo(x + w * 0.78, y);
      ctx.lineTo(x + w, y + h); ctx.lineTo(x, y + h); ctx.closePath(); ctx.fill();
      fillR(ctx, x + 4, y + h - 8, w - 8, 8, 3, '#fff0aa');
      break;
    case 'mobile': // a hanging cloud with a star on it
      fillR(ctx, x, y + h * 0.4, w, h * 0.6, h * 0.3, '#9d8fe0');
      ctx.fillStyle = '#9d8fe0';
      ctx.beginPath(); ctx.arc(x + w * 0.35, y + h * 0.42, h * 0.36, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(x + w * 0.62, y + h * 0.4, h * 0.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffd24a';
      star(ctx, x + w / 2, y + h * 0.58, 13);
      break;
    case 'sofa':
      fillR(ctx, x + 6, y, w - 12, h, 14, '#6fa3cc');
      fillR(ctx, x + 14, y + 52, w - 28, h - 52, 8, '#5b8fb9');
      fillR(ctx, x, y + 34, 28, h - 34, 10, '#4b7aa0');
      fillR(ctx, x + w - 28, y + 34, 28, h - 34, 10, '#4b7aa0');
      fillR(ctx, x + 36, y + 22, 34, 32, 8, '#f2a65a'); // cushion
      break;
    case 'shelf': {
      fillR(ctx, x, y, w, h, 6, '#8d5b3a');
      const rows = Math.floor(h / 70);
      const colors = ['#e76f51', '#2a9d8f', '#e9c46a', '#8ab17d', '#9c89b8', '#f4a261'];
      for (let r = 0; r < rows; r++) {
        const sy = y + 10 + r * 70;
        ctx.fillStyle = '#6e452a'; ctx.fillRect(x + 6, sy + 56, w - 12, 6);
        let bx = x + 10;
        for (let b = 0; bx < x + w - 18; b++) {
          const bw = 10 + ((r * 3 + b * 5) % 4) * 3;
          const bh = 34 + ((r + b * 7) % 4) * 5;
          ctx.fillStyle = colors[(r * 2 + b) % colors.length];
          ctx.fillRect(bx, sy + 56 - bh, bw, bh);
          bx += bw + 2;
        }
      }
      break;
    }
    case 'bed': // a big puffy blanket, right up to the top of the box
      fillR(ctx, x + 8, y + 4, w - 16, h - 8, 14, '#f1f1f6');
      fillR(ctx, x + 76, y + 4, w - 84, h - 22, 14, '#8ea7e8');
      fillR(ctx, x + 22, y + 14, 50, 28, 12, '#ffffff'); // pillow
      fillR(ctx, x + 8, y + h - 26, w - 16, 26, 4, '#6c74a3');
      fillR(ctx, x, y, 18, h, 6, '#6c74a3');
      fillR(ctx, x + w - 18, y, 18, h, 6, '#6c74a3');
      break;
    case 'wardrobe':
      fillR(ctx, x, y, w, h, 8, '#a47551');
      ctx.strokeStyle = '#7c5434'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(x + w / 2, y + 10); ctx.lineTo(x + w / 2, y + h - 30); ctx.stroke();
      fillR(ctx, x + w / 2 - 14, y + h * 0.45, 6, 30, 3, '#f2d29b');
      fillR(ctx, x + w / 2 + 8, y + h * 0.45, 6, 30, 3, '#f2d29b');
      break;
    case 'blocks': {
      const colors = ['#e63946', '#f4a261', '#2a9d8f', '#457b9d', '#e9c46a'];
      const n = Math.round(h / 52);
      const bh = h / n;
      for (let i = 0; i < n; i++) {
        const shift = ((i * 13) % 3 - 1) * 4;
        fillR(ctx, x + shift, y + h - (i + 1) * bh, w, bh - 3, 6, colors[i % colors.length]);
        ctx.fillStyle = 'rgba(255,255,255,0.8)';
        ctx.font = `bold ${Math.round(bh * 0.5)}px ui-rounded, system-ui, sans-serif`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('ABCDE'[i % 5], x + shift + w / 2, y + h - (i + 0.5) * bh);
      }
      break;
    }
    default:
      fillR(ctx, x, y, w, h, 6, '#999');
  }
}

export function star(ctx, x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * 0.45 : r;
    ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fill();
}

// The paper glider, nose pointing the way it faces.
export function drawGlider(ctx, g, opts = {}) {
  ctx.save();
  ctx.translate(g.x, g.y);
  ctx.scale(g.facing, 1);
  ctx.rotate(g.tilt + (opts.spin || 0));
  // drawn a little bigger than what bumps into things, to be easy to see
  // and forgiving
  const s = 1.25 * (opts.scale || 1);
  ctx.scale(s, s);
  ctx.globalAlpha *= opts.alpha ?? 1;
  // shadow-ish outline for contrast on light walls
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(60,70,90,0.55)';
  ctx.lineWidth = 2;
  // far wing (darker), then body fold, then near wing
  ctx.fillStyle = '#d9e2ec';
  ctx.beginPath(); ctx.moveTo(30, 0); ctx.lineTo(-24, -6); ctx.lineTo(-16, 2); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#c3cfdb';
  ctx.beginPath(); ctx.moveTo(30, 0); ctx.lineTo(-16, 2); ctx.lineTo(-20, 12); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.moveTo(30, 0); ctx.lineTo(-26, -18); ctx.lineTo(-14, 1); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#e07a5f';
  ctx.beginPath(); ctx.moveTo(-6, -8); ctx.lineTo(-20, -15); ctx.lineTo(-17, -9); ctx.closePath(); ctx.fill();
  ctx.restore();
}
