import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Card } from '../../components/ui';
import { useCitizenship } from '../citizenship/queries';
import { NeedsPanel } from '../needs/NeedsPanel';
import { AvatarImage } from './AvatarImage';
import { parseAvatar } from './avatar';
import { useMyCharacters } from './queries';

/** Portrait du personnage, besoins vitaux et actions : tout ce qui concerne sa forme. */
export function VitalsSection() {
  const { t } = useTranslation();
  const character = useMyCharacters().data?.[0];
  const citizenship = useCitizenship(character?.id).data;
  if (!character) return null; // CharacterGate garantit qu'il existe.
  const avatar = parseAvatar(character.avatar);

  return (
    <div className="grid items-start gap-5 md:grid-cols-[minmax(0,260px)_minmax(0,1fr)]">
      {/* Sur mobile, les besoins passent avant le portrait. */}
      <div className="order-2 md:order-1">
        <Card>
          <div className="grid justify-items-center gap-3 text-center">
            <AvatarImage avatar={avatar} className="aspect-[4/11] w-40 rounded-card" />
            <p className="font-title text-xl font-extrabold break-words text-heading">
              {character.first_name} {character.last_name}
            </p>
            <Link
              to="/objectifs"
              className="rounded-full bg-brand px-3 py-1 text-sm font-semibold text-white"
            >
              {citizenship && citizenship.level_key !== 'newcomer'
                ? t(`citizenship.levels.${citizenship.level_key}`)
                : t(`character.level.${avatar.body}`)}
            </Link>
          </div>
        </Card>
      </div>
      <div className="order-1 md:order-2">
        <NeedsPanel characterId={character.id} />
      </div>
    </div>
  );
}
