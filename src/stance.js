// Stance presets and formulas.
// Angles: + means the toe turns toward the nose, − toward the tail.
// Sources: Burton (stance angles, goofy vs regular), Red Bull (binding angles),
// Jones (find your stance), Decathlon (binding angle guide), Backcountry (sizing).

export const STEP = 3; // bindings adjust in 3° increments (Red Bull)
export const ANGLE_MIN = -30;
export const ANGLE_MAX = 30;

export const STYLES = {
  allMountain: {
    label: 'All-mountain',
    front: 15,
    back: -6,
    widthOffset: 0,
    note: 'A slight duck. Carves well and still lets you ride switch.',
  },
  park: {
    label: 'Park',
    front: 15,
    back: -15,
    widthOffset: 1.5,
    note: 'Mirrored duck. Riding forward and switch feel the same.',
  },
  freeride: {
    label: 'Freeride',
    front: 18,
    back: 0,
    widthOffset: -1,
    note: 'Front foot forward, back foot square. Drives the nose through carves and powder.',
  },
};

export const STYLE_KEYS = Object.keys(STYLES);

export const HEIGHT_MIN = 140;
export const HEIGHT_MAX = 205;

/** Stance width in cm: about 31% of rider height, wider for park, narrower for freeride. */
export function stanceWidthCm(heightCm, style) {
  const raw = heightCm * 0.31 + (STYLES[style]?.widthOffset ?? 0);
  const clamped = Math.min(64, Math.max(44, raw));
  return Math.round(clamped * 2) / 2;
}

export function clampAngle(a) {
  return Math.min(ANGLE_MAX, Math.max(ANGLE_MIN, a));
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
