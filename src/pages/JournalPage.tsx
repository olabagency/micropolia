import {
  ImageIcon,
  ImageOff,
  CheckCheck,
  DoorOpen,
  HandCoins,
  HandHeart,
  Heart,
  HeartHandshake,
  House,
  Briefcase,
  Medal,
  MessageSquare,
  PenLine,
  Receipt,
  ShoppingBag,
  Sparkles,
  Target,
  Trash2,
  Trophy,
  UserRound,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { StaggerItem, StaggerList } from '../components/motion/Stagger';
import { Button, Card, ErrorMessage } from '../components/ui';
import { useMyCharacters } from '../features/character/queries';
import {
  CATEGORIES,
  describeEntry,
  groupByDay,
  type Category,
  type EntryType,
  type Translate,
} from '../features/journal/describe';
import {
  journalErrorKey,
  useJournal,
  useJournalCommand,
  useJournalSummary,
} from '../features/journal/queries';
import { formatCityDay, formatTime } from '../lib/cityDate';

const NOTE_MAX = 500;
const ICONS: Record<EntryType, LucideIcon> = {
  born: Sparkles,
  job_taken: Briefcase,
  moved_in: House,
  moved_out: DoorOpen,
  objective: Target,
  level_up: Trophy,
  salary: Wallet,
  purchase: ShoppingBag,
  rent: Receipt,
  service_sold: HandCoins,
  service_bought: HandHeart,
  profile_published: UserRound,
  comment_received: MessageSquare,
  comment_approved: CheckCheck,
  achievement: Medal,
  image_approved: ImageIcon,
  image_rejected: ImageOff,
  interaction_received: Heart,
  interaction_sent: HeartHandshake,
  note: PenLine,
};
const TONES: Record<Category, string> = {
  life: 'bg-vie-tint text-vie-text',
  money: 'bg-economie-tint text-economie-text',
  social: 'bg-social-tint text-social-text',
  notes: 'bg-memoire-tint text-memoire-text',
};

/** Journal de bord : l'histoire privée du personnage, écrite par le serveur, plus ses notes. */
export function JournalPage() {
  const characterId = useMyCharacters().data?.[0]?.id;
  if (!characterId) return null; // CharacterGate garantit qu'il existe.
  return <Journal characterId={characterId} />;
}

function Journal({ characterId }: { characterId: string }) {
  const { t } = useTranslation();
  const translate = t as unknown as Translate;
  const [category, setCategory] = useState<Category | null>(null);
  const journal = useJournal(characterId, category);
  const summary = useJournalSummary(characterId);
  const command = useJournalCommand(characterId);

  const entries = useMemo(() => journal.data?.pages.flat() ?? [], [journal.data]);
  const days = useMemo(() => groupByDay(entries, (iso) => formatCityDay(new Date(iso))), [entries]);

  return (
    <div className="grid gap-5">
      <header>
        <h1 className="page-banner">{t('journal.title')}</h1>
        <p className="mt-1 text-muted">{t('journal.intro')}</p>
        {summary.data && summary.data.first_at && (
          <p className="mt-1 text-sm font-semibold">
            {t('journal.summary', {
              count: summary.data.total,
              since: formatCityDay(new Date(summary.data.first_at)),
            })}
          </p>
        )}
      </header>

      <NoteForm characterId={characterId} />

      <div role="group" aria-label={t('journal.filter')} className="flex flex-wrap gap-2">
        {[null, ...CATEGORIES].map((key) => {
          const active = category === key;
          const count = summary.data
            ? key === null
              ? summary.data.total
              : summary.data[key]
            : null;
          return (
            <button
              key={key ?? 'all'}
              type="button"
              aria-pressed={active}
              onClick={() => setCategory(key)}
              className={`min-h-11 rounded-full border px-4 text-sm font-semibold ${active ? 'border-transparent bg-brand text-white' : 'border-field-line bg-card'}`}
            >
              {t(`journal.categories.${key ?? 'all'}`)}
              {count !== null && <span className="ml-1.5 opacity-80">{count}</span>}
            </button>
          );
        })}
      </div>

      {command.error && <ErrorMessage>{t(journalErrorKey(command.error.message))}</ErrorMessage>}
      {journal.isError && <ErrorMessage>{t('journal.loadError')}</ErrorMessage>}
      {journal.isPending && (
        <p role="status" className="text-muted">
          {t('common.loading')}
        </p>
      )}
      {journal.data && entries.length === 0 && (
        <Card>
          <p>{t('journal.empty')}</p>
        </Card>
      )}

      {days.map((group) => (
        <section key={group.day} aria-label={group.day} className="grid gap-2">
          <h2 className="text-sm font-semibold tracking-wide text-muted uppercase">{group.day}</h2>
          <StaggerList className="grid gap-2">
            {group.entries.map((entry) => {
              const type = entry.type as EntryType;
              const Icon = ICONS[type] ?? Sparkles;
              const tone = TONES[entry.category as Category] ?? TONES.life;
              return (
                <StaggerItem key={entry.id}>
                  <Card>
                    <div className="flex items-start gap-3">
                      <span
                        className={`grid size-10 shrink-0 place-items-center rounded-control ${tone}`}
                      >
                        <Icon aria-hidden size={20} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="break-words whitespace-pre-line">
                          {describeEntry(entry, translate)}
                        </p>
                        <p className="text-sm text-muted">
                          {formatTime(new Date(entry.occurred_at))}
                        </p>
                      </div>
                      {entry.type === 'note' && (
                        <button
                          type="button"
                          aria-label={t('journal.deleteNote')}
                          disabled={command.isPending}
                          onClick={() =>
                            window.confirm(t('journal.confirmDelete')) &&
                            command.mutate({ type: 'delete', entry: entry.id })
                          }
                          className="grid size-11 shrink-0 place-items-center rounded-control text-muted"
                        >
                          <Trash2 aria-hidden size={18} />
                        </button>
                      )}
                    </div>
                  </Card>
                </StaggerItem>
              );
            })}
          </StaggerList>
        </section>
      ))}

      {journal.hasNextPage && (
        <Button
          variant="secondary"
          disabled={journal.isFetchingNextPage}
          onClick={() => void journal.fetchNextPage()}
        >
          {t('journal.more')}
        </Button>
      )}
    </div>
  );
}

function NoteForm({ characterId }: { characterId: string }) {
  const { t } = useTranslation();
  const command = useJournalCommand(characterId);
  const [body, setBody] = useState('');

  function submit(event: FormEvent) {
    event.preventDefault();
    command.mutate({ type: 'add', body }, { onSuccess: () => setBody('') });
  }

  return (
    <Card>
      <form onSubmit={submit} className="grid gap-3">
        <label htmlFor="journal-note" className="text-lg font-semibold">
          {t('journal.noteLabel')}
        </label>
        <textarea
          id="journal-note"
          rows={3}
          value={body}
          maxLength={NOTE_MAX}
          aria-describedby="journal-note-hint"
          onChange={(event) => setBody(event.target.value)}
          className="w-full rounded-control border border-field-line bg-field px-4 py-3 text-base text-ink"
        />
        <p id="journal-note-hint" className="text-sm text-muted">
          {t('journal.noteHint', { count: body.length, max: NOTE_MAX })}
        </p>
        {command.error && <ErrorMessage>{t(journalErrorKey(command.error.message))}</ErrorMessage>}
        <Button type="submit" disabled={command.isPending || body.trim() === ''}>
          {t('journal.addNote')}
        </Button>
      </form>
    </Card>
  );
}
