# Glider

A paper glider drifting through the rooms of a house. Warm air rises from
the heating vents in the floor; ride it up, glide over the furniture, and
fly out through the glowing door into the next room.

Made for a young child on an iPad: there are no buttons and nothing to read
in order to play.

## Playing

- **Touch the right half of the screen** to glide right, **the left half**
  to glide left. Let go and the glider slows to a gentle drift.
- The glider always sinks a little. **Wait in the warm air** (the wavy
  orange stream above a vent) to rise. The higher it goes, the weaker the
  warm air gets, so each vent carries it only so high.
- On a laptop, the **← and → arrow keys** do the same as touching each side.
- Touching the floor or the furniture just puffs and puts the glider back at
  the start of the room. Nothing is lost.
- **A thick dark outline means "bump"**: the furniture and the floor have
  one. Windows, pictures and cords are pale and can be flown straight past.
  The walls and ceiling are safe to touch.
- Through the door there's a chime, stars, and the next room's name.
  Each room flown through lights a star; after the last room, the house
  starts again.
- **Every room has a blank picture on the wall** (with a little brush in
  the corner). Tap it and the game stops while an easel opens: paint with a
  finger, pick colours and brush sizes, ↩︎ to undo, the bin to start again,
  and the green ✓ to hang the picture back up. Paintings stay on the wall,
  saved in this browser, so they're still there next time.

There are five rooms: Hall, Kitchen, Living room, Bedroom and Playroom.

## Running it

There is no build step and there are no libraries. The files in this folder
are the game.

```bash
npm run serve
```

Then open http://localhost:8001. Tests (the physics, and a search that
checks every room can actually be flown through):

```bash
npm test
```

### On an iPad (tested for iPad Pro 2017, Safari)

Put it on GitHub Pages (or any https host), open it in Safari, and use
Share → *Add to Home Screen*. It then opens full screen like an app and works
offline after the first visit. It plays in either orientation.

For a quick test from this Mac: `npm run serve`, then on the iPad open
`http://<this-mac's-name>.local:8001`.

## How it's made

- `src/physics.js` — how the glider moves: gravity, drag, warm air
  (`liftAt`), walls, the door and bumping into things. No drawing, so it can
  be tested on its own.
- `src/rooms.js` — the rooms, as plain data: where the vents are and how
  strong, where the furniture is, the door's height. Change a number and
  reload; `npm test` says whether the room can still be flown through.
- `src/draw.js` — everything drawn, in room units (1000 × 750).
- `src/painter.js` — the easel for painting the pictures on the walls.
- `src/sound.js` — a few tones made with Web Audio (no sound files).
- `src/main.js` — touch input, the game's states (waiting, flying, bump,
  arriving) and the screen layout.
- `sw.js` — keeps a copy for offline use. It asks the network first (with
  `cache: 'no-cache'`), so changes show up straight away. Bump `CACHE` when
  adding files.
