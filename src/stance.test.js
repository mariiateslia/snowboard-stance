import { describe, expect, it } from 'vitest';
import { clampAngle, formatAngle, formatHeight, formatLength, mountBindings, recommend, stanceType, stanceWidthCm, STYLES } from './stance.js';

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

describe('recommend', () => {
  const pick = (r) => [r.front, r.back];
  it('scales angles with level', () => {
    expect(pick(recommend('allMountain', 'beginner'))).toEqual([15, -3]);
    expect(pick(recommend('allMountain', 'intermediate'))).toEqual([15, -6]);
    expect(pick(recommend('allMountain', 'advanced'))).toEqual([18, -9]);
  });
  it('keeps beginners away from extreme angles', () => {
    for (const style of Object.keys(STYLES)) {
      const r = recommend(style, 'beginner');
      expect(Math.abs(r.front)).toBeLessThanOrEqual(15);
      expect(Math.abs(r.back)).toBeLessThanOrEqual(12);
    }
  });
  it('applies focus on top', () => {
    expect(pick(recommend('freeride', 'intermediate', 'switch'))).toEqual([18, -18]);
    expect(pick(recommend('allMountain', 'intermediate', 'spins'))).toEqual([15, -9]);
    expect(pick(recommend('allMountain', 'beginner', 'rails'))).toEqual([15, -15]);
    expect(recommend('park', 'intermediate', 'rails').widthAdj).toBe(1.5);
    expect(pick(recommend('allMountain', 'advanced', 'carving'))).toEqual([27, 12]);
  });
  it('sets back for powder and explains every choice', () => {
    const r = recommend('freeride', 'intermediate', 'powder');
    expect(r.setbackCm).toBe(2.5);
    expect(r.notes).toHaveLength(3);
    expect(recommend('park', 'beginner').notes).toHaveLength(2);
  });
});

describe('mountBindings', () => {
  it('snaps each binding to real insert rows', () => {
    const m = mountBindings(52.5);
    expect([m.front.centerCm, m.back.centerCm]).toEqual([26, 26]);
    expect(m.front.rows).toEqual([3, 5]);
    expect(m.widthCm).toBe(52);
    expect(m.setbackCm).toBe(0);
  });
  it('sets back on the inserts and stays on the board', () => {
    const m = mountBindings(52, 2.5);
    expect([m.front.centerCm, m.back.centerCm]).toEqual([24, 28]);
    expect(m.setbackCm).toBe(2);
    expect(mountBindings(80).widthCm).toBe(64);
    expect(mountBindings(30).front.rows).toEqual([1, 3]);
  });
});
