import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ROOMS } from '../src/rooms.js';
import { makeGlider, step, liftAt, T, FLOOR } from '../src/physics.js';

// Search for a way through: every 0.4 s choose left, right or let go.
// Returns how many distinct ways of flying reached the door (0 = impossible).
function search(room) {
  const dt = 1 / 120, seg = 48;
  let frontier = [makeGlider(room)];
  const seen = new Set();
  let wins = 0;
  for (let depth = 0; depth < 100 && frontier.length; depth++) {
    const next = [];
    for (const g0 of frontier) {
      for (const input of [1, 0, -1]) {
        const g = { ...g0 };
        let e = null;
        for (let i = 0; i < seg && !e; i++) e = step(g, input, room, dt);
        if (e === 'exit') { wins++; continue; }
        if (e) continue;
        const key = [Math.round(g.x / 15), Math.round(g.y / 15), Math.round(g.vx / 40), Math.round(g.vy / 40), g.facing].join();
        if (seen.has(key)) continue;
        seen.add(key);
        next.push(g);
      }
    }
    frontier = next;
  }
  return wins;
}

for (const room of ROOMS) {
  test(`${room.name} can be flown through`, () => {
    const wins = search(room);
    console.log(`${room.name}: ${wins} ways through`);
    assert.ok(wins > 0);
  });

  test(`${room.name}: the start is clear and the glider waits safely`, () => {
    const g = makeGlider(room);
    assert.equal(step(g, 0, room, 1 / 120), null);
  });
}

test('warm air is strongest just above a vent and gone above its reach', () => {
  const room = { vents: [{ x: 500, w: 160, power: 400, reach: 500 }] };
  assert.ok(liftAt(room, 500, FLOOR - 10) > liftAt(room, 500, FLOOR - 300));
  assert.equal(liftAt(room, 500, FLOOR - 600), 0);
  assert.equal(liftAt(room, 700, FLOOR - 10), 0);
});

test('without warm air the glider sinks to the floor', () => {
  const room = { start: { x: 100, y: 200 }, vents: [], things: [], door: { top: 0, bottom: 0 } };
  const g = makeGlider(room);
  let e = null;
  for (let i = 0; i < 120 * 20 && !e; i++) e = step(g, 0, room, 1 / 120);
  assert.equal(e, 'crash');
  assert.ok(T.radius > 0);
});
