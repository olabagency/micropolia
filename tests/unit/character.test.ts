import { describe, expect, it } from 'vitest';
import {
  AVATAR_LAYERS,
  AVATAR_OPTIONS,
  DEFAULT_AVATAR,
  parseAvatar,
  randomAvatar,
  withBody,
  AVATAR_GROUPS,
} from '../../src/features/character/avatar';
import { characterErrorKey } from '../../src/features/character/format';
import { fr } from '../../src/i18n/fr';

describe('avatar', () => {
  it('tire toujours des choix autorisés, aux deux bornes du hasard', () => {
    for (const value of [0, 0.999999]) {
      const avatar = randomAvatar(() => value);
      expect(parseAvatar(avatar)).toEqual(avatar);
    }
  });

  it('adapte coiffure et barbe au sexe choisi', () => {
    const bearded = { ...DEFAULT_AVATAR, facialHair: 'beard' as const };
    expect(withBody(bearded, 'female')).toMatchObject({ body: 'female', facialHair: 'none' });
    expect(withBody(bearded, 'female').hair).toBe('bob');
    expect(withBody(bearded, 'male')).toBe(bearded);
    for (const value of [0, 0.5, 0.999999]) {
      expect(randomAvatar(() => value, 'female')).toMatchObject({
        body: 'female',
        facialHair: 'none',
      });
    }
  });

  it('range chaque couche dans un seul groupe de l’éditeur', () => {
    expect(Object.values(AVATAR_GROUPS).flat().sort()).toEqual([...AVATAR_LAYERS].sort());
  });

  it('remplace les valeurs inconnues venues du serveur', () => {
    expect(parseAvatar({})).toEqual(DEFAULT_AVATAR);
    expect(parseAvatar(null)).toEqual(DEFAULT_AVATAR);
    expect(parseAvatar({ hair: 'crown', eyes: 'narrow' })).toEqual({
      ...DEFAULT_AVATAR,
      eyes: 'narrow',
    });
  });

  it('a un libellé français pour chaque couche et chaque choix', () => {
    for (const layer of AVATAR_LAYERS) {
      expect(fr.avatar.layers[layer]).toBeTruthy();
      expect(Object.keys(fr.avatar.options[layer]).sort()).toEqual(
        [...AVATAR_OPTIONS[layer]].sort(),
      );
    }
  });
});

describe('affichage du personnage', () => {
  it('masque les erreurs inconnues du serveur', () => {
    expect(characterErrorKey('name_taken')).toBe('character.errors.name_taken');
    expect(characterErrorKey('relation "x" does not exist')).toBe('character.errors.unknown');
  });
});
