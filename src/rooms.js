// The rooms of the house, in the order the glider flies through them.
// Units are the room's own (1000 wide, 750 tall; floor at 680, ceiling at 40).
// Each room is entered on the left and left through the door on the right.
//
// vents: warm air rising from the floor. power is how hard it pushes,
//   reach how high it goes, w how wide.
// painting: a blank framed picture on the wall; tap it to paint it.
// things: furniture to fly around. kind picks the drawing; x, y, w, h is the
//   box it fills, and also what the glider bumps into (boxOf in physics.js
//   trims the empty corners of round things). The drawing should fill the box
//   and stay inside it, so what looks solid is solid.

export const ROOMS = [
  {
    name: 'Hall',
    painting: { x: 290, y: 120, w: 150, h: 112 },
    wall: '#f4e1c1', stripe: '#ecd3ab', floor: '#b97f4f', trim: '#8a5a37',
    door: { top: 120, bottom: 435 },
    start: { x: 90, y: 210 },
    vents: [{ x: 520, w: 180, power: 430, reach: 620 }],
    things: [
      { kind: 'bench', x: 230, y: 610, w: 170, h: 70 },
      { kind: 'plant', x: 790, y: 560, w: 70, h: 120 },
    ],
    window: { x: 640, y: 120, w: 140, h: 170 },
  },
  {
    name: 'Kitchen',
    painting: { x: 580, y: 110, w: 130, h: 98 },
    wall: '#dcefe3', stripe: '#cfe6d7', floor: '#c9a477', trim: '#6f8f7b',
    door: { top: 100, bottom: 345 },
    start: { x: 90, y: 200 },
    vents: [
      { x: 260, w: 160, power: 430, reach: 620 },
      { x: 690, w: 160, power: 470, reach: 640 },
    ],
    things: [
      { kind: 'table', x: 380, y: 540, w: 220, h: 140 },
      { kind: 'fridge', x: 790, y: 330, w: 110, h: 350 },
      { kind: 'lamp', x: 455, y: 160, w: 70, h: 44 },
    ],
    window: { x: 330, y: 230, w: 130, h: 150 },
  },
  {
    name: 'Living room',
    painting: { x: 320, y: 100, w: 140, h: 105 },
    wall: '#f7dbd6', stripe: '#f0cbc4', floor: '#a7714a', trim: '#9b5f55',
    door: { top: 150, bottom: 435 },
    start: { x: 90, y: 210 },
    vents: [
      { x: 300, w: 170, power: 450, reach: 640 },
      { x: 700, w: 170, power: 450, reach: 620 },
    ],
    things: [
      { kind: 'sofa', x: 60, y: 570, w: 150, h: 110 },
      { kind: 'shelf', x: 480, y: 330, w: 90, h: 350 },
      { kind: 'plant', x: 840, y: 580, w: 60, h: 100 },
    ],
    window: { x: 140, y: 150, w: 120, h: 160 },
  },
  {
    name: 'Bedroom',
    painting: { x: 520, y: 100, w: 150, h: 112 },
    wall: '#dfe4f6', stripe: '#d2d9f0', floor: '#b48a63', trim: '#6c74a3',
    door: { top: 90, bottom: 325 },
    start: { x: 90, y: 200 },
    vents: [
      { x: 220, w: 160, power: 450, reach: 640 },
      { x: 610, w: 160, power: 490, reach: 660 },
    ],
    things: [
      { kind: 'bed', x: 310, y: 580, w: 220, h: 100 },
      { kind: 'wardrobe', x: 730, y: 265, w: 120, h: 415 },
      { kind: 'mobile', x: 390, y: 150, w: 70, h: 50 },
    ],
    window: { x: 330, y: 240, w: 140, h: 150 },
  },
  {
    name: 'Playroom',
    painting: { x: 170, y: 110, w: 140, h: 105 },
    wall: '#fbefc4', stripe: '#f5e3a6', floor: '#9fb7c9', trim: '#c08a2e',
    door: { top: 110, bottom: 375 },
    start: { x: 90, y: 200 },
    vents: [
      { x: 210, w: 150, power: 440, reach: 620 },
      { x: 520, w: 150, power: 470, reach: 650 },
      { x: 830, w: 150, power: 440, reach: 600 },
    ],
    things: [
      { kind: 'blocks', x: 330, y: 420, w: 80, h: 260 },
      { kind: 'blocks', x: 650, y: 360, w: 80, h: 320 },
      { kind: 'ball', x: 90, y: 610, w: 70, h: 70 },
    ],
    window: { x: 420, y: 130, w: 130, h: 140 },
  },
];
