// The painting easel: a big white canvas, colours, brush sizes, undo,
// clear, and a green tick to hang the picture back on the wall.
// Everything is a picture or a colour, so no reading is needed.

export const PW = 640; // size of a painting in pixels (4:3, like the frames)
export const PH = 480;

const COLORS = ['#222222', '#e63946', '#f4a261', '#ffd24a', '#57b65d', '#3a86ff', '#8e5cc4', '#f28fb8', '#8b5a2b', '#ffffff'];
const SIZES = [6, 16, 36];

let root, canvas, ctx, onDone = null;
let color = COLORS[1], size = SIZES[1];
let drawing = null; // { id, x, y }
const undo = [];

function el(tag, cls, parent, html) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html) e.innerHTML = html;
  if (parent) parent.appendChild(e);
  return e;
}

function build() {
  root = el('div', 'painter', document.body);
  root.hidden = true;
  const colors = el('div', 'p-colors', root);
  const middle = el('div', 'p-middle', root);
  const tools = el('div', 'p-tools', root);

  const frame = el('div', 'p-frame', middle);
  canvas = el('canvas', 'p-canvas', frame);
  canvas.width = PW;
  canvas.height = PH;
  ctx = canvas.getContext('2d');

  for (const c of COLORS) {
    const b = el('button', 'p-color', colors);
    b.style.background = c;
    b.setAttribute('aria-label', 'Colour');
    b.addEventListener('click', () => { color = c; refresh(); });
    b.dataset.color = c;
  }
  for (const s of SIZES) {
    const b = el('button', 'p-size', tools);
    const dot = el('span', '', b);
    dot.style.width = dot.style.height = Math.round(8 + s * 0.8) + 'px';
    b.dataset.size = s;
    b.setAttribute('aria-label', 'Brush size');
    b.addEventListener('click', () => { size = s; refresh(); });
  }
  const undoBtn = el('button', 'p-tool', tools, '↩︎');
  undoBtn.setAttribute('aria-label', 'Undo');
  undoBtn.addEventListener('click', () => {
    const prev = undo.pop();
    if (prev) ctx.putImageData(prev, 0, 0);
  });
  const clearBtn = el('button', 'p-tool', tools, '🗑️');
  clearBtn.setAttribute('aria-label', 'Start again');
  clearBtn.addEventListener('click', () => { remember(); blank(); });
  const done = el('button', 'p-done', tools, '✓');
  done.setAttribute('aria-label', 'Hang it on the wall');
  done.addEventListener('click', close);

  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('pointermove', move);
  for (const ev of ['pointerup', 'pointercancel']) canvas.addEventListener(ev, up);
  window.addEventListener('resize', () => { if (!root.hidden) fit(); });
}

function refresh() {
  for (const b of root.querySelectorAll('.p-color')) b.classList.toggle('on', b.dataset.color === color);
  for (const b of root.querySelectorAll('.p-size')) {
    b.classList.toggle('on', +b.dataset.size === size);
    b.firstChild.style.background = color === '#ffffff' ? '#dddddd' : color;
  }
}

function blank() {
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, PW, PH);
}

function remember() {
  undo.push(ctx.getImageData(0, 0, PW, PH));
  if (undo.length > 20) undo.shift();
}

function at(e) {
  const r = canvas.getBoundingClientRect();
  return { x: ((e.clientX - r.left) / r.width) * PW, y: ((e.clientY - r.top) / r.height) * PH };
}

function down(e) {
  e.preventDefault();
  if (drawing) return; // one finger paints at a time
  canvas.setPointerCapture?.(e.pointerId);
  remember();
  const p = at(e);
  drawing = { id: e.pointerId, ...p };
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(p.x, p.y, size / 2, 0, Math.PI * 2);
  ctx.fill();
}

function move(e) {
  if (!drawing || e.pointerId !== drawing.id) return;
  const events = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
  ctx.strokeStyle = color;
  ctx.lineWidth = size;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(drawing.x, drawing.y);
  for (const ev of events.length ? events : [e]) {
    const p = at(ev);
    ctx.lineTo(p.x, p.y);
    drawing.x = p.x;
    drawing.y = p.y;
  }
  ctx.stroke();
}

function up(e) {
  if (drawing && e.pointerId === drawing.id) drawing = null;
}

// Fit the canvas into the space left beside (or under) the buttons.
function fit() {
  canvas.style.width = canvas.style.height = '0px'; // measure the space, not the old canvas
  const mid = root.querySelector('.p-middle').getBoundingClientRect();
  const s = Math.min((mid.width - 40) / PW, (mid.height - 40) / PH);
  canvas.style.width = Math.floor(PW * s) + 'px';
  canvas.style.height = Math.floor(PH * s) + 'px';
}

// Opens the easel with the current picture (or blank). done(canvas) is
// called with the finished painting when the tick is pressed.
export function openPainter(picture, done) {
  if (!root) build();
  onDone = done;
  undo.length = 0;
  drawing = null;
  blank();
  if (picture) ctx.drawImage(picture, 0, 0, PW, PH);
  refresh();
  root.hidden = false;
  fit();
}

export function isOpen() {
  return root && !root.hidden;
}

function close() {
  root.hidden = true;
  drawing = null;
  const copy = document.createElement('canvas');
  copy.width = PW;
  copy.height = PH;
  copy.getContext('2d').drawImage(canvas, 0, 0);
  const cb = onDone;
  onDone = null;
  if (cb) cb(copy);
}
