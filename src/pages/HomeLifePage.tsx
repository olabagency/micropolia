import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BedDouble, Building, House, type LucideIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button, Card, ErrorMessage } from '../components/ui';
import { VitalsSection } from '../features/character/VitalsSection';
import { EconomyPage } from '../features/economy/EconomyPage';
import { formatMoney, type EconomyState } from '../features/economy/state';
import {
  housingErrorKey,
  parseHousing,
  type HomeKey,
  type HousingState,
} from '../features/housing/state';
import { minutesLeft } from '../features/needs/state';
import { useEffectsText } from '../features/needs/useEffectsText';
import { requireSupabase } from '../lib/supabase';
import { useNow } from '../lib/useNow';

const ICONS: Record<HomeKey, LucideIcon> = { dorm: BedDouble, studio: House, flat: Building };

type Command =
  | { type: 'move_in'; home: HomeKey; rent: number }
  | { type: 'move_out' }
  | { type: 'pay_rent_debt' }
  | { type: 'rest_at_home' };

export function HomeLifePage() {
  const { t } = useTranslation();
  return (
    <EconomyPage title={t('housing.title')}>
      {(characterId, economy) => <Loader characterId={characterId} economy={economy} />}
    </EconomyPage>
  );
}

function Loader({ characterId, economy }: { characterId: string; economy: EconomyState }) {
  const { t } = useTranslation();
  const housing = useQuery({
    queryKey: ['housing', characterId],
    refetchInterval: 60_000,
    queryFn: async () => {
      const { data, error } = await requireSupabase().rpc('housing_state', {
        p_character_id: characterId,
      });
      if (error) throw error;
      return parseHousing(data);
    },
  });

  if (housing.data) {
    return (
      <Housing
        characterId={characterId}
        balance={economy.balance_cents}
        state={housing.data}
        updatedAt={housing.dataUpdatedAt}
      />
    );
  }
  return housing.isError ? (
    <ErrorMessage>{t('housing.loadError')}</ErrorMessage>
  ) : (
    <p role="status" className="text-muted">
      {t('common.loading')}
    </p>
  );
}

type Props = { characterId: string; balance: number; state: HousingState; updatedAt: number };

function Housing({ characterId, balance, state, updatedAt }: Props) {
  const { t } = useTranslation();
  const effects = useEffectsText();
  const queryClient = useQueryClient();
  const now = Math.max(useNow(), updatedAt);
  const command = useMutation({
    mutationFn: async (next: Command) => {
      const client = requireSupabase();
      const p_character_id = characterId;
      const { error } = await (next.type === 'move_in'
        ? client.rpc('move_in', {
            p_character_id,
            p_housing_key: next.home,
            p_expected_rent: next.rent,
          })
        : client.rpc(next.type, { p_character_id }));
      if (error) throw error;
    },
    onSettled: () =>
      Promise.all(
        ['housing', 'economy', 'character-state', 'citizenship'].map((key) =>
          queryClient.invalidateQueries({ queryKey: [key, characterId] }),
        ),
      ),
  });
  const current = state.homes.find((home) => home.key === state.current);
  const minutes = state.rest_available_at ? minutesLeft(state.rest_available_at, now) : 0;
  const debt = state.debt_cents;

  return (
    <>
      <VitalsSection />
      {command.error && <ErrorMessage>{t(housingErrorKey(command.error.message))}</ErrorMessage>}
      {debt > 0 && (
        <section className="grid gap-3 rounded-card border-2 border-danger bg-danger-tint p-6 text-danger">
          <h2 className="text-xl text-danger">
            {t('housing.debtTitle', { debt: formatMoney(debt) })}
          </h2>
          <p>{t(current ? 'housing.debtWarning' : 'housing.evicted')}</p>
          <Button
            variant="secondary"
            disabled={command.isPending || balance < debt}
            onClick={() => command.mutate({ type: 'pay_rent_debt' })}
          >
            {t(balance < debt ? 'shop.tooExpensive' : 'housing.payDebt')}
          </Button>
        </section>
      )}
      {current ? (
        <section className="grid gap-3 rounded-card bg-brand p-6 text-white shadow-card">
          <h2 className="text-2xl text-white">{t(`housing.homes.${current.key}.name`)}</h2>
          <p>{t('housing.rentNext', { rent: formatMoney(current.daily_rent_cents) })}</p>
          <p>{t('housing.restEffects', { effects: effects(current.effects) })}</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <Button
              variant="secondary"
              disabled={command.isPending || minutes > 0}
              onClick={() => command.mutate({ type: 'rest_at_home' })}
            >
              {minutes > 0 ? t('needs.cooldown', { minutes }) : t('housing.rest')}
            </Button>
            <Button
              variant="secondary"
              disabled={command.isPending}
              onClick={() =>
                window.confirm(t('housing.confirmLeave')) && command.mutate({ type: 'move_out' })
              }
            >
              {t('housing.leave')}
            </Button>
          </div>
        </section>
      ) : (
        <p className="text-muted">{t('housing.choose')}</p>
      )}
      <ul className="grid gap-4 md:grid-cols-3">
        {state.homes.map((home) => {
          const Icon = ICONS[home.key];
          const here = home.key === state.current;
          const poor = balance < home.daily_rent_cents;
          return (
            <li key={home.key}>
              <Card>
                <div className="grid gap-3">
                  <span className="grid size-11 place-items-center rounded-control bg-vie-tint text-vie-text">
                    <Icon aria-hidden size={22} />
                  </span>
                  <h2 className="text-xl">{t(`housing.homes.${home.key}.name`)}</h2>
                  <p className="text-sm text-muted">{t(`housing.homes.${home.key}.body`)}</p>
                  <p className="font-semibold text-economie-text">
                    {t('housing.rent', { rent: formatMoney(home.daily_rent_cents) })}
                  </p>
                  <p className="text-sm">
                    {t('housing.restEffects', { effects: effects(home.effects) })}
                  </p>
                  <Button
                    disabled={command.isPending || here || poor || debt > 0}
                    onClick={() =>
                      command.mutate({
                        type: 'move_in',
                        home: home.key,
                        rent: home.daily_rent_cents,
                      })
                    }
                  >
                    {t(here ? 'housing.here' : poor ? 'shop.tooExpensive' : 'housing.moveIn')}
                  </Button>
                </div>
              </Card>
            </li>
          );
        })}
      </ul>
    </>
  );
}
