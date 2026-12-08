// How the glider moves. No drawing here, so it can be tested on its own.
//
// A room is W × H units. The glider always sinks a little. Warm air rising
// from a floor vent pushes it up: strongest just above the vent, fading to
// nothing at the vent's `reach`. Holding a side glides that way (faster, and
// sinking a bit faster too); letting go slows to a gentle drift.

export const W = 1000;
export const H = 750;
export const CEIL = 40;    // underside of the ceiling
export const FLOOR = 680;  // top of the floor
export const WALL = 30;    // thickness of the side walls

export const T = {
  gravity: 107,      // sinking pull when drifting
  glideGravity: 122, // a little more when gliding to a side
  drag: 1.6,         // air resistance on up/down speed
  glide: 190,        // sideways speed while a side is held
  drift: 35,         // sideways speed when nothing is held
  turn: 2.3,         // how quickly sideways speed changes
  maxRise: 220,
  radius: 12,        // the glider's size for bumping into things
};

export function makeGlider(room) {
  return { x: room.start.x, y: room.start.y, vx: T.drift, vy: 0, facing: 1, tilt: 0, lift: 0 };
}

// Upward push of warm air at a point.
export function liftAt(room, x, y) {
  let lift = 0;
  for (const v of room.vents) {
    const half = v.w / 2;
    const dx = Math.abs(x - v.x);
    if (dx >= half) continue;
    const side = Math.min(1, (half - dx) / 30); // soft edges
    const height = Math.max(0, 1 - (FLOOR - y) / v.reach);
    lift += v.power * side * height;
  }
  return lift;
}

function hits(x, y, r, b) {
  const cx = Math.max(b.x, Math.min(x, b.x + b.w));
  const cy = Math.max(b.y, Math.min(y, b.y + b.h));
  return (x - cx) ** 2 + (y - cy) ** 2 < r * r;
}

// Things with rounded or slanted corners bump a little inside their box
// [each side, top], so the empty corners don't count.
const INSET = { plant: [8, 10], ball: [9, 8], lamp: [8, 0], mobile: [6, 5] };

export function boxOf(thing) {
  const [dx, dy] = INSET[thing.kind] || [0, 0];
  return { x: thing.x + dx, y: thing.y + dy, w: thing.w - 2 * dx, h: thing.h - dy };
}

// Moves the glider by dt seconds. input is -1 (left), 0 or 1 (right).
// Returns null, 'crash' (floor or furniture) or 'exit' (out the door).
export function step(g, input, room, dt) {
  if (input) g.facing = input;
  const target = input ? input * T.glide : g.facing * T.drift;
  g.vx += (target - g.vx) * Math.min(1, T.turn * dt);

  g.lift = liftAt(room, g.x, g.y);
  const grav = input ? T.glideGravity : T.gravity;
  g.vy += (grav - g.lift - T.drag * g.vy) * dt;
  if (g.vy < -T.maxRise) g.vy = -T.maxRise;

  g.x += g.vx * dt;
  g.y += g.vy * dt;

  const want = Math.atan2(g.vy, Math.abs(g.vx) + 80);
  g.tilt += (want - g.tilt) * Math.min(1, 6 * dt);

  const r = T.radius;
  if (g.y < CEIL + r) { g.y = CEIL + r; if (g.vy < 0) g.vy = 0; }

  if (g.x < WALL + r) { g.x = WALL + r; g.vx = Math.abs(g.vx) * 0.3; }

  const wallX = W - WALL;
  const door = room.door;
  if (g.x + r > wallX) {
    const inDoor = g.y - r >= door.top && g.y + r <= door.bottom;
    if (g.x > wallX) {
      // Already in the doorway: the frame keeps it in, gently.
      g.y = Math.max(door.top + r, Math.min(door.bottom - r, g.y));
      if (g.x > W + r * 2) return 'exit';
    } else if (!inDoor) {
      g.x = wallX - r;
      g.vx = -Math.abs(g.vx) * 0.3;
    }
  }

  if (g.y + r > FLOOR) return 'crash';
  for (const t of room.things) if (hits(g.x, g.y, r, boxOf(t))) return 'crash';
  return null;
}
