// Stance presets and formulas.
// Angles: + means the toe turns toward the nose, − toward the tail.
// Sources: Burton (stance angles, goofy vs regular, how to set up a snowboard), Red Bull
// (binding angles), Jones (find your stance, powder setback), Decathlon (binding angle guide),
// Snowboarding Profiles (beginner angles), Backcountry (sizing).

export const STEP = 3; // binding discs turn in 3° notches (Red Bull)
export const ANGLE_MIN = -30;
export const ANGLE_MAX = 30;

export const LEVELS = {
  beginner: {
    label: 'Beginner',
    note: 'Moderate angles feel natural and go easy on your knees while you learn.',
  },
  intermediate: {
    label: 'Intermediate',
    note: 'Classic starting angles. Change one notch at a time as your riding grows.',
  },
  advanced: {
    label: 'Advanced',
    note: 'Bigger angles give more leverage. Go this far only if it feels right.',
  },
};
export const LEVEL_KEYS = Object.keys(LEVELS);

// [front, back] per level. Intermediate values are the classic presets.
export const STYLES = {
  allMountain: {
    label: 'All-mountain',
    angles: { beginner: [15, -3], intermediate: [15, -6], advanced: [18, -9] },
    widthOffset: 0,
    note: 'A slight duck carves well and still lets you ride switch.',
  },
  park: {
    label: 'Park',
    angles: { beginner: [12, -12], intermediate: [15, -15], advanced: [18, -18] },
    widthOffset: 1.5,
    note: 'A mirrored duck feels the same riding forward or switch.',
  },
  freeride: {
    label: 'Freeride',
    angles: { beginner: [15, 0], intermediate: [18, 0], advanced: [21, 6] },
    widthOffset: -1,
    note: 'The front foot drives the nose through carves and soft snow.',
  },
};
for (const s of Object.values(STYLES)) [s.front, s.back] = s.angles.intermediate;
export const STYLE_KEYS = Object.keys(STYLES);

// Optional focus, applied on top of style and level.
export const FOCUS = {
  switch: {
    label: 'Riding switch',
    note: 'Mirrored angles, so riding backwards feels like riding forward.',
    apply: ([f]) => ({ angles: [f, -f] }),
  },
  spins: {
    label: 'Spins & jumps',
    note: 'Toes turned out both ways helps you take off and land in either direction.',
    apply: ([f, b], level) => ({ angles: [f, Math.min(b, level === 'beginner' ? -6 : -9)] }),
  },
  rails: {
    label: 'Rails & butters',
    note: 'A wide, open duck gives room to press the nose and tail.',
    apply: ([f], level) => {
      const a = Math.max(Math.abs(f), level === 'beginner' ? 12 : 15);
      return { angles: [a, -a], widthAdj: 1.5 };
    },
  },
  carving: {
    label: 'Carving',
    note: 'Both feet forward cuts toe drag on deep carves. Riding switch gets harder.',
    apply: (_, level) => ({ angles: { beginner: [18, 3], intermediate: [21, 6], advanced: [27, 12] }[level], widthAdj: -1 }),
  },
  powder: {
    label: 'Powder',
    note: 'Bindings set back toward the tail keep the nose up in deep snow.',
    apply: (_, level) => ({
      angles: { beginner: [15, 0], intermediate: [18, 3], advanced: [21, 6] }[level],
      setbackCm: { beginner: 2, intermediate: 2.5, advanced: 4 }[level],
    }),
  },
};
export const FOCUS_KEYS = Object.keys(FOCUS);

export const HEIGHT_MIN = 140;
export const HEIGHT_MAX = 205;

/** Stance width in cm: about 31% of rider height, adjusted for style and focus. */
export function stanceWidthCm(heightCm, style, extra = 0) {
  const raw = heightCm * 0.31 + (STYLES[style]?.widthOffset ?? 0) + extra;
  const clamped = Math.min(64, Math.max(44, raw));
  return Math.round(clamped * 2) / 2;
}

// 4x4 insert pattern: two holes across the board, a row every 2 cm,
// from 20 to 34 cm out from the centre on each side. Row 1 is the one nearest the centre.
export const INSERT_ROWS_CM = [20, 22, 24, 26, 28, 30, 32, 34];
const DISC_MIN = INSERT_ROWS_CM[1];
const DISC_MAX = INSERT_ROWS_CM.at(-2);

/**
 * Snaps both bindings onto real inserts. A disc's screws sit 4 cm apart, so a binding centred
 * at c uses the rows at c − 2 and c + 2. `front`/`back` give the centre (cm from the board centre)
 * and the two rows, counted from the centre. Width and setback are what you actually get.
 */
export function mountBindings(widthCm, setbackCm = 0) {
  const place = (target) => {
    const c = Math.min(DISC_MAX, Math.max(DISC_MIN, Math.round(target / 2) * 2));
    return { centerCm: c, rows: [INSERT_ROWS_CM.indexOf(c - 2) + 1, INSERT_ROWS_CM.indexOf(c + 2) + 1] };
  };
  const front = place(widthCm / 2 - setbackCm);
  const back = place(widthCm / 2 + setbackCm);
  return { front, back, widthCm: front.centerCm + back.centerCm, setbackCm: (back.centerCm - front.centerCm) / 2 };
}

export function clampAngle(a) {
  return Math.min(ANGLE_MAX, Math.max(ANGLE_MIN, a));
}

/** Starting setup for a style, level and optional focus. */
export function recommend(style, level = 'intermediate', focus = null) {
  let angles = STYLES[style].angles[level];
  let widthAdj = 0;
  let setbackCm = 0;
  const notes = [STYLES[style].note, LEVELS[level].note];
  if (focus && FOCUS[focus]) {
    const r = FOCUS[focus].apply(angles, level);
    angles = r.angles;
    widthAdj = r.widthAdj ?? 0;
    setbackCm = r.setbackCm ?? 0;
    notes.push(FOCUS[focus].note);
  }
  return { front: clampAngle(angles[0]), back: clampAngle(angles[1]), widthAdj, setbackCm, notes };
}

/** Duck, forward or positive/zero, from the two angles. */
export function stanceType(front, back) {
  if (back < 0) return 'Duck stance';
  if (back > 0) return 'Forward stance';
  return 'Positive / zero';
}

export function formatAngle(a) {
  if (a === 0) return '0°';
  return `${a > 0 ? '+' : '−'}${Math.abs(a)}°`;
}

export const cmToIn = (cm) => cm / 2.54;

export function formatLength(cm, unit) {
  if (unit === 'in') return `${(Math.round(cmToIn(cm) * 4) / 4).toFixed(2).replace(/\.?0+$/, '')} in`;
  return `${Number.isInteger(cm) ? cm : cm.toFixed(1)} cm`;
}

export function formatHeight(cm, unit) {
  if (unit === 'in') {
    const total = Math.round(cmToIn(cm));
    return `${Math.floor(total / 12)}′${total % 12}″`;
  }
  return `${cm} cm`;
}
