import { Shuffle } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../../components/ui';
import { BACKGROUNDS, EYE_COLORS, HAIR_COLORS, SKINS, UNDERWEAR_COLORS } from './art/palette';
import {
  AVATAR_GROUPS,
  AVATAR_OPTIONS,
  randomAvatar,
  type Avatar,
  type AvatarGroup,
  type AvatarLayer,
} from './avatar';
import { AvatarImage, type VIEWS } from './AvatarImage';

type Colors = Record<string, string>;
const colors = <T,>(source: Record<string, T>, read: (value: T) => string): Colors =>
  Object.fromEntries(Object.entries(source).map(([key, value]) => [key, read(value)]));

/** Les couches de couleur montrent une pastille ; les autres, un aperçu cadré. */
const SWATCHES: Partial<Record<AvatarLayer, Colors>> = {
  skin: colors(SKINS, (tone) => tone.fill),
  hairColor: colors(HAIR_COLORS, (tone) => tone.fill),
  eyeColor: EYE_COLORS,
  underwearColor: colors(UNDERWEAR_COLORS, (tone) => tone.fill),
  background: colors(BACKGROUNDS, ([from]) => from),
};

const THUMBNAILS: Partial<Record<AvatarLayer, keyof typeof VIEWS>> = {
  build: 'full',
  hair: 'hair',
  accessory: 'portrait',
};

const GROUPS = Object.keys(AVATAR_GROUPS) as AvatarGroup[];

/** Le sexe se choisit à l'étape d'identité ; la barbe n'est proposée qu'aux hommes. */
const layersFor = (group: AvatarGroup, body: Avatar['body']): AvatarLayer[] =>
  AVATAR_GROUPS[group].filter(
    (layer) => layer !== 'body' && (layer !== 'facialHair' || body === 'male'),
  );

type Props = { value: Avatar; onChange: (avatar: Avatar) => void };

export function AvatarEditor({ value, onChange }: Props) {
  const { t } = useTranslation();
  const [group, setGroup] = useState<AvatarGroup>('body');
  const [selected, setSelected] = useState<AvatarLayer>('build');
  const layers = layersFor(group, value.body);
  const layer = layers.includes(selected) ? selected : layers[0]!;
  const swatches = SWATCHES[layer];
  const label = (key: string) => t(`avatar.options.${layer}.${key}` as never) as string;

  return (
    <div className="grid gap-5 md:grid-cols-[minmax(0,260px)_minmax(0,1fr)] md:items-start">
      <div className="grid gap-3 md:sticky md:top-4">
        <AvatarImage
          avatar={value}
          label={t('avatar.preview')}
          className="mx-auto aspect-[4/11] h-[26rem] max-w-full rounded-card md:h-[min(40rem,calc(100dvh-7rem))]"
        />
        <Button variant="secondary" onClick={() => onChange(randomAvatar(Math.random, value.body))}>
          <Shuffle aria-hidden size={18} />
          {t('avatar.random')}
        </Button>
      </div>

      <div className="grid min-w-0 content-start gap-4">
        <div role="group" aria-label={t('avatar.groupsLabel')} className="flex flex-wrap gap-2">
          {GROUPS.map((name) => (
            <button
              key={name}
              type="button"
              aria-pressed={group === name}
              onClick={() => {
                setGroup(name);
                setSelected(layersFor(name, value.body)[0]!);
              }}
              className="min-h-11 rounded-full border border-line px-4 text-sm font-semibold aria-pressed:border-transparent aria-pressed:bg-brand aria-pressed:text-white"
            >
              {t(`avatar.groups.${name}`)}
            </button>
          ))}
        </div>

        <div
          role="group"
          aria-label={t('avatar.layersLabel')}
          className="flex flex-wrap gap-x-1 border-b border-line"
        >
          {layers.map((name) => (
            <button
              key={name}
              type="button"
              aria-pressed={layer === name}
              onClick={() => setSelected(name)}
              className="min-h-11 border-b-4 border-transparent px-3 text-sm font-semibold text-muted aria-pressed:border-link aria-pressed:text-link"
            >
              {t(`avatar.layers.${name}`)}
            </button>
          ))}
        </div>

        <fieldset>
          <legend className="sr-only">{t(`avatar.layers.${layer}`)}</legend>
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
            {AVATAR_OPTIONS[layer].map((option) => (
              <label
                key={option}
                className="grid cursor-pointer content-start justify-items-center gap-1.5 rounded-control border-2 border-line p-2 text-center text-xs font-semibold has-checked:border-link has-checked:bg-memoire-tint has-checked:text-memoire-text has-focus-visible:outline-3 has-focus-visible:outline-link"
              >
                <input
                  type="radio"
                  className="sr-only"
                  name={`avatar-${layer}`}
                  value={option}
                  checked={value[layer] === option}
                  onChange={() => onChange({ ...value, [layer]: option } as Avatar)}
                />
                {swatches ? (
                  <span
                    aria-hidden
                    className="size-11 rounded-full border border-field-line"
                    style={{ backgroundColor: swatches[option] }}
                  />
                ) : (
                  <AvatarImage
                    avatar={{ ...value, [layer]: option } as Avatar}
                    view={THUMBNAILS[layer] ?? 'face'}
                    className={`rounded-[10px] ${layer === 'build' ? 'h-40' : 'aspect-square w-full max-w-24'}`}
                  />
                )}
                {label(option)}
              </label>
            ))}
          </div>
        </fieldset>
      </div>
    </div>
  );
}
