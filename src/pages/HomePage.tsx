import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useMyCharacters } from '../features/character/queries';
import { GuideBanner } from '../components/shell/GuideBanner';
import { CityExplorer } from '../features/city/CityExplorer';
import { WalletPill } from '../features/economy/EconomyPage';
import { useEconomy } from '../features/economy/queries';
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

  if (!character) return null; // CharacterGate garantit qu'il existe.
  return (
    <div className="grid gap-6">
      <GuideBanner />
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-3xl break-words" data-plain>
            {t('home.greeting', { name: character.first_name })}
          </h1>
          <p className="mt-1 text-muted">{t('home.age', { age: character.age })}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <HomeWallet characterId={character.id} />
        </div>
      </header>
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
