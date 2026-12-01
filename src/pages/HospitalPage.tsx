import { useTranslation } from 'react-i18next';
import { Card, ErrorMessage } from '../components/ui';
import { useMyCharacters } from '../features/character/queries';
import { Gauge } from '../features/needs/NeedsPanel';
import { Planned } from '../features/places/Planned';
import { PlaceHero } from '../features/places/PlaceHero';
import { useHealthState } from '../features/places/queries';

/** Hôpital : le bilan de santé du personnage. Les soins viendront ensuite. */
export function HospitalPage() {
  const characterId = useMyCharacters().data?.[0]?.id;
  if (!characterId) return null; // CharacterGate garantit qu'il existe.
  return <Hospital characterId={characterId} />;
}

function Hospital({ characterId }: { characterId: string }) {
  const { t } = useTranslation();
  const state = useHealthState(characterId);
  const weakest = state.data?.needs.filter((need) => need.low).sort((a, b) => a.value - b.value)[0];

  return (
    <div className="grid max-w-3xl gap-5">
      <PlaceHero placeKey="hospital" />
      <Card>
        <section aria-labelledby="checkup-title" className="grid gap-3">
          <h2 id="checkup-title" className="text-xl">
            {t('hospital.checkup')}
          </h2>
          {state.isError && <ErrorMessage>{t('needs.loadError')}</ErrorMessage>}
          {state.isPending && (
            <p role="status" className="text-muted">
              {t('common.loading')}
            </p>
          )}
          {state.data && (
            <>
              <p role="status" className="font-semibold">
                {weakest ? t(`needs.low.${weakest.key}`) : t('hospital.allGood')}
              </p>
              <ul className="grid grid-cols-3 gap-3 sm:grid-cols-5">
                {state.data.needs.map((need) => (
                  <Gauge key={need.key} need={need} />
                ))}
              </ul>
            </>
          )}
        </section>
      </Card>
      <Planned placeKey="hospital" />
    </div>
  );
}
