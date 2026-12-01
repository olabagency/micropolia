import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Card } from '../components/ui';
import { AvatarImage } from '../features/character/AvatarImage';
import { parseAvatar } from '../features/character/avatar';
import { useMyCharacters } from '../features/character/queries';
import { Progress } from '../features/citizenship/Progress';
import { useCitizenship } from '../features/citizenship/queries';
import { OBJECTIVE_LINKS, remaining } from '../features/citizenship/state';
import { CityExplorer } from '../features/city/CityExplorer';
import { NeedsPanel } from '../features/needs/NeedsPanel';
import { WalletPill } from '../features/economy/EconomyPage';
import { useEconomy } from '../features/economy/queries';
import { formatCityDate } from '../lib/cityDate';
import { useNow } from '../lib/useNow';

export function HomePage() {
  const { t } = useTranslation();
  const characters = useMyCharacters();
  const character = characters.data?.[0];
  const now = useNow();
  const birthday = character?.next_birthday_at;

  // Quand le personnage prend un an, on redemande son âge au serveur.
  const refetch = characters.refetch;
  const due = birthday !== undefined && Date.parse(birthday) <= now;
  useEffect(() => {
    if (due) void refetch();
  }, [due, refetch]);

  const citizenship = useCitizenship(character?.id).data;

  if (!character) return null; // CharacterGate garantit qu'il existe.
  const avatar = parseAvatar(character.avatar);
  return (
    <div className="grid gap-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-3xl break-words">
            {t('home.greeting', { name: character.first_name })}
          </h1>
          <p className="mt-1 text-muted">{t('home.age', { age: character.age })}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <p className="inline-flex min-h-11 items-center rounded-full bg-card px-4 text-sm font-semibold shadow-card">
            {formatCityDate(new Date(now))}
          </p>
          <HomeWallet characterId={character.id} />
        </div>
      </header>
      {citizenship && remaining(citizenship).length > 0 && (
        <Card>
          <section aria-labelledby="first-steps" className="grid gap-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 id="first-steps" className="text-xl">
                {t('citizenship.homeTitle')}
              </h2>
              <Link to="/objectifs" className="font-semibold text-link underline">
                {t('citizenship.seeAll')}
              </Link>
            </div>
            <Progress state={citizenship} />
            <ul className="grid gap-2 sm:grid-cols-3">
              {remaining(citizenship)
                .slice(0, 3)
                .map((objective) => (
                  <li key={objective.key}>
                    <Link
                      to={OBJECTIVE_LINKS[objective.key]}
                      className="block min-h-14 rounded-control border border-field-line p-3"
                    >
                      <span className="block font-semibold">
                        {t(`citizenship.objectives.${objective.key}.title`)}
                      </span>
                      <span className="block text-sm text-muted">
                        {t(`citizenship.objectives.${objective.key}.how`)}
                      </span>
                    </Link>
                  </li>
                ))}
            </ul>
          </section>
        </Card>
      )}
      <section aria-labelledby="city-title" className="grid gap-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="city-title" className="text-xl">
            {t('city.title')}
          </h2>
          <Link
            to="/plan"
            className="inline-flex min-h-11 items-center font-semibold text-link underline"
          >
            {t('city.open')}
          </Link>
        </div>
        <CityExplorer interactive={false} className="h-[300px] sm:h-[400px]" />
      </section>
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
    </div>
  );
}

function HomeWallet({ characterId }: { characterId: string }) {
  const economy = useEconomy(characterId);
  if (!economy.data) return null;
  return (
    <Link to="/centre-commercial" className="rounded-full">
      <WalletPill cents={economy.data.balance_cents} />
    </Link>
  );
}
