import { describe, expect, it } from 'vitest';
import { rankProgress } from '../../src/features/citizenship/Hud';
import { RANKS } from '../../src/features/citizenship/ranks';
import {
  LEVELS,
  OBJECTIVES,
  diffProgress,
  type CitizenshipState,
  type LevelKey,
  type ObjectiveKey,
} from '../../src/features/citizenship/state';
import { fr } from '../../src/i18n/fr';

const state = (done: ObjectiveKey[], level: LevelKey): CitizenshipState => ({
  points: done.length,
  total_points: OBJECTIVES.length,
  level: LEVELS.indexOf(level) + 1,
  level_key: level,
  next_level_key: null,
  next_min_points: null,
  objectives: OBJECTIVES.map((key) => ({
    key,
    points: 1,
    completed_at: done.includes(key) ? '2150-12-01T10:00:00Z' : null,
  })),
});

describe('célébrations', () => {
  it('ne fête rien à la première visite, mais retient l’état', () => {
    const progress = diffProgress(null, state(['job', 'earn'], 'resident'));
    expect(progress.objectives).toEqual([]);
    expect(progress.level).toBeNull();
    expect(progress.seen).toEqual({ done: ['job', 'earn'], level: 'resident' });
  });

  it('fête les objectifs nouveaux et le nouveau rang, une seule fois', () => {
    const seen = { done: ['job'], level: 'newcomer' as LevelKey };
    const progress = diffProgress(seen, state(['job', 'earn', 'housing'], 'resident'));
    expect(progress.objectives).toEqual(['earn', 'housing']);
    expect(progress.level).toBe('resident');
    const again = diffProgress(progress.seen, state(['job', 'earn', 'housing'], 'resident'));
    expect(again.objectives).toEqual([]);
    expect(again.level).toBeNull();
  });

  it('ne fête pas un rang qui baisse ou reste le même', () => {
    const seen = { done: ['job'], level: 'citizen' as LevelKey };
    expect(diffProgress(seen, state(['job'], 'resident')).level).toBeNull();
    expect(diffProgress(seen, state(['job'], 'citizen')).level).toBeNull();
  });
});

describe('rangs', () => {
  it('donne une couleur, une icône et un nom à chaque rang', () => {
    for (const level of LEVELS) {
      expect(RANKS[level].icon).toBeDefined();
      expect(Object.keys(fr.citizenship.levels)).toContain(level);
    }
  });

  it('calcule la progression vers le rang suivant', () => {
    expect(rankProgress(0, 2)).toBe(0);
    expect(rankProgress(1, 2)).toBe(50);
    expect(rankProgress(5, 2)).toBe(100);
    expect(rankProgress(7, null)).toBe(100);
  });
});
