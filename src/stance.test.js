import { describe, expect, it } from 'vitest';
import { clampAngle, formatAngle, formatHeight, formatLength, stanceType, stanceWidthCm, STYLES } from './stance.js';

describe('presets', () => {
  it('match the sourced starting points', () => {
    expect([STYLES.allMountain.front, STYLES.allMountain.back]).toEqual([15, -6]);
    expect([STYLES.park.front, STYLES.park.back]).toEqual([15, -15]);
    expect([STYLES.freeride.front, STYLES.freeride.back]).toEqual([18, 0]);
  });
});

describe('stanceWidthCm', () => {
  it('scales with height and rounds to 0.5 cm', () => {
    expect(stanceWidthCm(170, 'allMountain')).toBe(52.5);
    expect(stanceWidthCm(170, 'park')).toBe(54);
    expect(stanceWidthCm(170, 'freeride')).toBe(51.5);
  });
  it('stays inside a realistic range', () => {
    expect(stanceWidthCm(100, 'freeride')).toBe(44);
    expect(stanceWidthCm(260, 'park')).toBe(64);
  });
});

describe('formatting', () => {
  it('signs angles with a real minus', () => {
    expect(formatAngle(15)).toBe('+15°');
    expect(formatAngle(-6)).toBe('−6°');
    expect(formatAngle(0)).toBe('0°');
  });
  it('formats lengths and heights', () => {
    expect(formatLength(52.5, 'cm')).toBe('52.5 cm');
    expect(formatLength(53, 'cm')).toBe('53 cm');
    expect(formatLength(53.34, 'in')).toBe('21 in');
    expect(formatHeight(178, 'in')).toBe('5′10″');
  });
  it('names the stance and clamps angles', () => {
    expect(stanceType(15, -6)).toBe('Duck stance');
    expect(stanceType(21, 6)).toBe('Forward stance');
    expect(stanceType(18, 0)).toBe('Positive / zero');
    expect(clampAngle(42)).toBe(30);
  });
});
