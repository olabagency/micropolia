/** Choix d'apparence. La même liste est contrôlée par le serveur (private.avatar_options). */
export const AVATAR_OPTIONS = {
  body: ['male', 'female'],
  build: ['slim', 'average', 'strong'],
  skin: ['porcelain', 'peach', 'sand', 'honey', 'amber', 'bronze', 'cocoa', 'ebony'],
  underwearColor: ['black', 'white', 'grey', 'navy', 'burgundy', 'teal', 'violet', 'pink'],
  face: ['oval', 'round', 'square', 'pointed'],
  details: ['none', 'blush', 'freckles', 'mole'],
  nose: ['small', 'straight', 'wide'],
  mouth: ['smile', 'grin', 'neutral', 'smirk', 'full'],
  brows: ['soft', 'straight', 'arched', 'thick'],
  eyes: ['almond', 'round', 'narrow', 'soft'],
  eyeColor: ['brown', 'hazel', 'green', 'blue', 'grey', 'black', 'violet'],
  hair: [
    'swept',
    'short',
    'buzz',
    'curly',
    'afro',
    'bob',
    'long',
    'wavy',
    'ponytail',
    'bun',
    'none',
  ],
  hairColor: [
    'black',
    'darkBrown',
    'brown',
    'chestnut',
    'blond',
    'platinum',
    'red',
    'silver',
    'blue',
    'violet',
    'pink',
  ],
  facialHair: ['none', 'stubble', 'mustache', 'goatee', 'beard'],
  glasses: ['none', 'round', 'rectangle', 'bold'],
  accessory: ['none', 'studs', 'hoops', 'necklace'],
  background: ['lilac', 'sky', 'mint', 'peach', 'rose'],
} as const;

export type AvatarLayer = keyof typeof AVATAR_OPTIONS;
export type Avatar = { [L in AvatarLayer]: (typeof AVATAR_OPTIONS)[L][number] };

export const AVATAR_LAYERS = Object.keys(AVATAR_OPTIONS) as AvatarLayer[];

/** Regroupement des couches dans l'éditeur. */
export const AVATAR_GROUPS = {
  body: ['body', 'build', 'skin', 'underwearColor'],
  face: ['face', 'details', 'nose', 'mouth'],
  eyes: ['eyes', 'eyeColor', 'brows'],
  hair: ['hair', 'hairColor', 'facialHair'],
  extras: ['glasses', 'accessory', 'background'],
} as const satisfies Record<string, readonly AvatarLayer[]>;

export type AvatarGroup = keyof typeof AVATAR_GROUPS;

export const DEFAULT_AVATAR: Avatar = {
  body: 'male',
  build: 'average',
  skin: 'peach',
  underwearColor: 'black',
  face: 'oval',
  details: 'none',
  nose: 'small',
  mouth: 'smile',
  brows: 'soft',
  eyes: 'almond',
  eyeColor: 'brown',
  hair: 'swept',
  hairColor: 'darkBrown',
  facialHair: 'none',
  glasses: 'none',
  accessory: 'none',
  background: 'lilac',
};

const FEMALE_HAIR: Avatar['hair'][] = ['bob', 'long', 'wavy', 'ponytail', 'bun', 'curly', 'afro'];
const MALE_HAIR: Avatar['hair'][] = ['swept', 'short', 'buzz', 'curly', 'afro', 'none'];

/** Change de silhouette en adaptant la coiffure et la pilosité par défaut. */
export function withBody(avatar: Avatar, body: Avatar['body']): Avatar {
  if (avatar.body === body) return avatar;
  const usual = body === 'female' ? FEMALE_HAIR : MALE_HAIR;
  return {
    ...avatar,
    body,
    hair: usual.includes(avatar.hair) ? avatar.hair : usual[0]!,
    facialHair: body === 'female' ? 'none' : avatar.facialHair,
  };
}

export function randomAvatar(random: () => number = Math.random, body?: Avatar['body']): Avatar {
  const pick = <T>(list: readonly T[]) => list[Math.floor(random() * list.length)]!;
  const avatar = Object.fromEntries(
    AVATAR_LAYERS.map((layer) => [layer, pick<string>(AVATAR_OPTIONS[layer])]),
  ) as Avatar;
  if (body) avatar.body = body;
  avatar.hair = pick(avatar.body === 'female' ? FEMALE_HAIR : MALE_HAIR);
  if (avatar.body === 'female') avatar.facialHair = 'none';
  return avatar;
}

/** Lit un avatar venu du serveur ; remplace toute valeur inconnue par celle par défaut. */
export function parseAvatar(value: unknown): Avatar {
  const source = (typeof value === 'object' && value !== null ? value : {}) as Record<
    string,
    unknown
  >;
  return Object.fromEntries(
    AVATAR_LAYERS.map((layer) => {
      const options: readonly string[] = AVATAR_OPTIONS[layer];
      const choice = source[layer];
      const valid = typeof choice === 'string' && options.includes(choice);
      return [layer, valid ? choice : DEFAULT_AVATAR[layer]];
    }),
  ) as Avatar;
}
