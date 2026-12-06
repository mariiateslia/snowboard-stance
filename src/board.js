import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// A snowboard built in code, in metres: x runs tail → nose, y is up, z runs heel edge → toe edge.
export const BOARD = {
  length: 1.56,
  waist: 0.25, // width at the waist
  tipWidth: 0.292, // width at the contact points
  contact: 0.6, // |x| of the contact points
  thickness: 0.011,
  kick: 0.05, // nose / tail rise
};

const STATIONS = 140;
const ACROSS = 10;

function halfWidth(x) {
  const { length, waist, tipWidth, contact } = BOARD;
  const half = length / 2;
  const ax = Math.abs(x);
  if (ax <= contact) {
    // sidecut: an arc between the contact points
    const t = ax / contact;
    return (waist + (tipWidth - waist) * t * t) / 2;
  }
  // rounded nose / tail: quarter ellipse from the contact point to the tip
  const u = (ax - contact) / (half - contact);
  return (tipWidth / 2) * Math.sqrt(Math.max(0, 1 - Math.pow(u, 2.2)));
}

function rise(x) {
  const { length, contact, kick } = BOARD;
  const ax = Math.abs(x);
  if (ax <= contact) return 0;
  const u = (ax - contact) / (length / 2 - contact);
  return kick * u * u;
}

function surface(yOffset, flip) {
  const pos = [];
  const idx = [];
  const half = BOARD.length / 2;
  for (let i = 0; i <= STATIONS; i++) {
    const x = -half + (BOARD.length * i) / STATIONS;
    const w = Math.max(halfWidth(x), 0.0005);
    const y = rise(x) + yOffset;
    for (let j = 0; j <= ACROSS; j++) {
      const z = -w + (2 * w * j) / ACROSS;
      pos.push(x, y, z);
    }
  }
  const row = ACROSS + 1;
  for (let i = 0; i < STATIONS; i++) {
    for (let j = 0; j < ACROSS; j++) {
      const a = i * row + j, b = a + 1, c = a + row, d = c + 1;
      if (flip) idx.push(a, b, c, b, d, c);
      else idx.push(a, c, b, b, c, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function sidewall() {
  const pos = [];
  const idx = [];
  const half = BOARD.length / 2;
  const outline = [];
  for (let i = 0; i <= STATIONS; i++) {
    const x = -half + (BOARD.length * i) / STATIONS;
    outline.push([x, Math.max(halfWidth(x), 0.0005)]);
  }
  const loop = [...outline.map(([x, w]) => [x, w]), ...outline.slice().reverse().map(([x, w]) => [x, -w])];
  loop.forEach(([x, z]) => {
    const y = rise(x);
    pos.push(x, y, z, x, y + BOARD.thickness, z);
  });
  const n = loop.length;
  for (let i = 0; i < n; i++) {
    const a = i * 2, b = a + 1, c = ((i + 1) % n) * 2, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

export function createBoardGeometries() {
  const top = surface(BOARD.thickness, true);
  const base = mergeGeometries([surface(0, false), sidewall()]);
  return { top, base };
}

import { INSERT_ROWS_CM } from './stance.js';

/** Insert holes: 2 across (4 cm apart), a row every 2 cm, around each foot. */
export function insertPositions() {
  const pts = [];
  for (const cm of INSERT_ROWS_CM) {
    for (const z of [-0.02, 0.02]) pts.push([cm / 100, z], [-cm / 100, z]);
  }
  return pts;
}

/** The four holes a binding centred at `centerCm` screws into, on the given end (+1 / −1). */
export function usedInserts(side, centerCm) {
  const pts = [];
  for (const cm of [centerCm - 2, centerCm + 2]) {
    for (const z of [-0.02, 0.02]) pts.push([(side * cm) / 100, z]);
  }
  return pts;
}

export const TOP_Y = BOARD.thickness;
