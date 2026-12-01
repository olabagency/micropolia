import { useQuery } from '@tanstack/react-query';
import { BadgeCheck, Briefcase, Coins, Home, Medal, Target, type LucideIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router';
import { Card } from '../components/ui';
import { useAchievements } from '../features/achievements/queries';
import { AvatarImage } from '../features/character/AvatarImage';
import { parseAvatar } from '../features/character/avatar';
import { useMyCharacters } from '../features/character/queries';
import { useCitizenship } from '../features/citizenship/queries';
import { RankBadge } from '../features/citizenship/ranks';
import { formatMoney } from '../features/economy/state';
import { useEconomy } from '../features/economy/queries';
import { parseHousing } from '../features/housing/state';
import { ProfileEditor } from '../features/profile/ProfileEditor';
import { useInteractionTotals } from '../features/profile/richtext/queries';
import { requireSupabase } from '../lib/supabase';

const TABS = ['character', 'profile', 'friends'] as const;
type Tab = (typeof TABS)[number];

/** Page « Mon personnage » : situation, profil à éditer, amis (bientôt). */
export function ProfileHubPage() {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const character = useMyCharacters().data?.[0];
  if (!character) return null;
  const requested = params.get('onglet');
  const tab: Tab = TABS.find((key) => key === requested) ?? 'character';

  return (
    <div className="grid gap-5">
      <h1 className="page-banner">{t('profileHub.title')}</h1>
      <div role="tablist" aria-label={t('profileHub.title')} className="flex flex-wrap gap-2">
        {TABS.map((key) => (
          <button
            key={key}
            role="tab"
            id={`tab-${key}`}
            aria-selected={tab === key}
            aria-controls="tab-panel"
            type="button"
            onClick={() => setParams(key === 'character' ? {} : { onglet: key }, { replace: true })}
            className={`min-h-11 rounded-full px-5 font-title font-extrabold ${
              tab === key ? 'bg-brand text-white shadow-card' : 'bg-card text-ink hover:bg-page'
            }`}
          >
            {t(`profileHub.tabs.${key}`)}
          </button>
        ))}
      </div>
      <div role="tabpanel" id="tab-panel" aria-labelledby={`tab-${tab}`} className="grid gap-5">
        {tab === 'character' && <CharacterTab character={character} />}
        {tab === 'profile' && <ProfileEditor character={character} />}
        {tab === 'friends' && (
          <Card>
            <p className="font-semibold">{t('profileHub.friendsSoon')}</p>
            <p className="mt-1 text-muted">{t('profileHub.friendsSoonBody')}</p>
          </Card>
        )}
      </div>
    </div>
  );
}

type Character = NonNullable<ReturnType<typeof useMyCharacters>['data']>[number];

function Row({
  icon: Icon,
  label,
  children,
}: {
  icon: LucideIcon;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-center gap-3 rounded-control bg-page px-4 py-3">
      <Icon aria-hidden size={20} className="shrink-0 text-link" />
      <dt className="text-muted">{label}</dt>
      <dd className="ml-auto text-right font-semibold break-words">{children}</dd>
    </div>
  );
}

function CharacterTab({ character }: { character: Character }) {
  const { t } = useTranslation();
  const citizenship = useCitizenship(character.id).data;
  const economy = useEconomy(character.id).data;
  const medals = useAchievements(character.id).data;
  const totals = useInteractionTotals(character.id).data;
  const housing = useQuery({
    queryKey: ['housing', character.id],
    queryFn: async () => {
      const { data, error } = await requireSupabase().rpc('housing_state', {
        p_character_id: character.id,
      });
      if (error) throw error;
      return parseHousing(data);
    },
  }).data;
  const job = economy?.work?.job;
  const received = totals?.filter((row) => row.received > 0) ?? [];
  const sent = totals?.filter((row) => row.sent > 0) ?? [];
  const done = citizenship?.objectives.filter((o) => o.completed_at !== null).length ?? 0;

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Card>
        <h2 className="mb-3 text-xl">{t('profileHub.situation')}</h2>
        <dl className="grid gap-2">
          <Row icon={Coins} label={t('profileHub.wealth')}>
            {economy ? formatMoney(economy.balance_cents) : '…'}
          </Row>
          <Row icon={BadgeCheck} label={t('profileHub.rank')}>
            {citizenship ? <RankBadge level={citizenship.level_key} /> : '…'}
          </Row>
          <Row icon={Briefcase} label={t('profileHub.job')}>
            {job ? (
              <Link to="/travail" className="text-link underline">
                {t(`work.jobs.${job}.name` as 'work.jobs.clerk.name')}
              </Link>
            ) : (
              t('profileHub.noJob')
            )}
          </Row>
          <Row icon={Home} label={t('profileHub.housing')}>
            {housing?.current ? (
              t(`housing.homes.${housing.current}.name` as 'housing.homes.dorm.name')
            ) : (
              <Link to="/logement" className="text-link underline">
                {t('profileHub.noHome')}
              </Link>
            )}
          </Row>
          <Row icon={Medal} label={t('profileHub.medals')}>
            <Link to="/succes" className="text-link underline">
              {medals ? `${medals.unlocked} / ${medals.total}` : '…'}
            </Link>
          </Row>
          <Row icon={Target} label={t('profileHub.objectives')}>
            <Link to="/objectifs" className="text-link underline">
              {citizenship ? `${done} / ${citizenship.objectives.length}` : '…'}
            </Link>
          </Row>
        </dl>
      </Card>

      <Card>
        <h2 className="mb-3 text-xl">{t('profileHub.identity')}</h2>
        <div className="flex items-center gap-4 rounded-card border-2 border-dashed border-field-line bg-page p-4">
          <AvatarImage
            avatar={parseAvatar(character.avatar)}
            view="face"
            label={`${character.first_name} ${character.last_name}`}
            className="size-24 shrink-0 rounded-card border-4 border-card"
          />
          <dl className="grid min-w-0 gap-1">
            <div>
              <dt className="text-xs text-muted uppercase">{t('profileHub.lastName')}</dt>
              <dd className="font-title text-lg font-extrabold break-words">
                {character.last_name}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted uppercase">{t('profileHub.firstName')}</dt>
              <dd className="font-title text-lg font-extrabold break-words">
                {character.first_name}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted uppercase">{t('profileHub.age')}</dt>
              <dd className="font-semibold">{t('profile.age', { count: character.age })}</dd>
            </div>
          </dl>
        </div>
        <Link
          to="/profil?onglet=profile"
          className="mt-3 inline-flex min-h-11 items-center font-semibold text-link underline"
        >
          {t('profileHub.editProfile')}
        </Link>
      </Card>

      <div className="lg:col-span-2">
        <Card>
          <h2 className="mb-3 text-xl">{t('profileHub.gestures')}</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {(
              [
                ['received', received],
                ['sent', sent],
              ] as const
            ).map(([kind, rows]) => (
              <div key={kind}>
                <h3 className="mb-2 font-semibold">{t(`profileHub.${kind}`)}</h3>
                {rows.length === 0 ? (
                  <p className="text-muted">{t('profileHub.noGestures')}</p>
                ) : (
                  <ul className="flex flex-wrap gap-2">
                    {rows.map((row) => (
                      <li key={row.type} className="rounded-full bg-page px-3 py-1.5 text-sm">
                        <span className="font-bold">{Number(row[kind])}</span>{' '}
                        {t(`interactions.types.${row.type}.name` as 'interactions.types.hug.name')}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
