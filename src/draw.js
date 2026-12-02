// Drawing a room, its warm air and the glider, in room units.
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
  ctx.strokeStyle = 'rgba(80,60,40,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(p.x + 14, p.y - 8); ctx.lineTo(p.x + p.w / 2, p.y - 30); ctx.lineTo(p.x + p.w - 14, p.y - 8);
  ctx.stroke();
  fillR(ctx, p.x - 12, p.y - 12, p.w + 24, p.h + 24, 6, '#b8862f');
  fillR(ctx, p.x - 6, p.y - 6, p.w + 12, p.h + 12, 4, '#e2b55a');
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
  }

  if (room.painting) drawPainting(ctx, room.painting, picture, t);

  // Ceiling and floor
  ctx.fillStyle = room.trim;
  ctx.fillRect(0, 0, W, CEIL);
  ctx.fillStyle = room.floor;
  ctx.fillRect(0, FLOOR, W, H - FLOOR);
  ctx.fillStyle = 'rgba(0,0,0,0.08)';
  for (let x = 0; x < W; x += 120) ctx.fillRect(x, FLOOR, 3, H - FLOOR);
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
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
  for (const th of room.things) drawThing(ctx, th, t);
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

function drawThing(ctx, th, t) {
  const { x, y, w, h } = th;
  switch (th.kind) {
    case 'bench':
      fillR(ctx, x, y, w, 22, 6, '#7a4e2d');
      fillR(ctx, x + 10, y + 18, 14, h - 18, 3, '#5e3b21');
      fillR(ctx, x + w - 24, y + 18, 14, h - 18, 3, '#5e3b21');
      fillR(ctx, x + 20, y - 26, 44, 28, 6, '#e07a5f'); // a hat left on it
      fillR(ctx, x + 12, y - 4, 60, 8, 4, '#c8654c');
      break;
    case 'plant':
    case 'ball':
      if (th.kind === 'ball') {
        ctx.fillStyle = '#e94f4f';
        ctx.beginPath(); ctx.arc(x + w / 2, y + h / 2, w / 2, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.arc(x + w / 2, y + h / 2, w / 2 - 3, -0.6, 0.9); ctx.stroke();
        break;
      }
      fillR(ctx, x + w * 0.15, y + h * 0.55, w * 0.7, h * 0.45, 8, '#c9653d');
      ctx.fillStyle = '#4f9d5d';
      for (let i = 0; i < 5; i++) {
        const a = -Math.PI / 2 + (i - 2) * 0.45 + Math.sin(t * 1.5 + i) * 0.04;
        ctx.beginPath();
        ctx.ellipse(x + w / 2 + Math.cos(a) * h * 0.22, y + h * 0.5 + Math.sin(a) * h * 0.3, 10, h * 0.25, a + Math.PI / 2, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    case 'table':
      fillR(ctx, x, y, w, 20, 5, '#b5651d');
      fillR(ctx, x + 12, y + 16, 14, h - 16, 3, '#8b4c16');
      fillR(ctx, x + w - 26, y + 16, 14, h - 16, 3, '#8b4c16');
      fillR(ctx, x + 40, y - 30, 40, 30, 8, '#ffffff'); // a cup
      fillR(ctx, x + 120, y - 16, 70, 16, 8, '#f2c14e'); // a plate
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
    case 'lamp': {
      ctx.strokeStyle = '#555'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(x + w / 2, CEIL); ctx.lineTo(x + w / 2, y); ctx.stroke();
      ctx.fillStyle = '#e9c46a';
      ctx.beginPath();
      ctx.moveTo(x + w * 0.25, y); ctx.lineTo(x + w * 0.75, y);
      ctx.lineTo(x + w, y + h); ctx.lineTo(x, y + h); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,240,170,0.9)';
      ctx.beginPath(); ctx.arc(x + w / 2, y + h, 9, 0, Math.PI); ctx.fill();
      break;
    }
    case 'mobile': {
      ctx.strokeStyle = '#777'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x + w / 2, CEIL); ctx.lineTo(x + w / 2, y); ctx.stroke();
      const sway = Math.sin(t * 1.2) * 0.15;
      ctx.save(); ctx.translate(x + w / 2, y); ctx.rotate(sway);
      ctx.fillStyle = '#7b6cc4'; ctx.fillRect(-w / 2, 0, w, 4);
      ctx.fillStyle = '#ffd24a';
      for (const sx of [-w / 2 + 6, w / 2 - 6]) {
        ctx.beginPath(); ctx.moveTo(sx, 4); ctx.lineTo(sx, h - 14); ctx.stroke();
        star(ctx, sx, h - 8, 10);
      }
      ctx.restore();
      break;
    }
    case 'sofa':
      fillR(ctx, x, y + 20, w, h - 30, 16, '#5b8fb9');
      fillR(ctx, x - 6, y + 40, 26, h - 40, 10, '#4b7aa0');
      fillR(ctx, x + w - 20, y + 40, 26, h - 40, 10, '#4b7aa0');
      fillR(ctx, x + 20, y, w - 40, 40, 12, '#6fa3cc');
      fillR(ctx, x + 30, y + 20, 34, 30, 8, '#f2a65a'); // cushion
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
    case 'bed':
      fillR(ctx, x, y + 30, w, h - 50, 10, '#f1f1f6');
      fillR(ctx, x, y + 50, w, h - 70, 10, '#9fb4e6');
      fillR(ctx, x - 10, y - 10, 20, h + 10, 6, '#6c74a3');
      fillR(ctx, x + w - 10, y + 20, 20, h - 20, 6, '#6c74a3');
      fillR(ctx, x + 16, y + 12, 60, 26, 12, '#ffffff'); // pillow
      fillR(ctx, x + 20, y + h - 22, 12, 22, 3, '#4d5486');
      fillR(ctx, x + w - 32, y + h - 22, 12, 22, 3, '#4d5486');
      break;
    case 'wardrobe':
      fillR(ctx, x, y, w, h, 8, '#a47551');
      ctx.strokeStyle = '#7c5434'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(x + w / 2, y + 10); ctx.lineTo(x + w / 2, y + h - 30); ctx.stroke();
      fillR(ctx, x + w / 2 - 14, y + h * 0.45, 6, 30, 3, '#f2d29b');
      fillR(ctx, x + w / 2 + 8, y + h * 0.45, 6, 30, 3, '#f2d29b');
      fillR(ctx, x + 20, y - 40, 50, 40, 6, '#d9b38c'); // a box on top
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
