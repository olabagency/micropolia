import { LocateFixed, Minus, Plus, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { CityLayers } from './CityLayers';
import { placeAnchor, worldBounds } from './iso';
import { PLACES, TONES, type Place, type PlaceKey } from './places';
import {
  MAX_ZOOM,
  MIN_ZOOM,
  centerOn,
  clampView,
  fitView,
  zoomAt,
  type Size,
  type View,
} from './viewport';

const BOUNDS = worldBounds();
const DRAG_THRESHOLD = 6;
const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

type Props = {
  /** Hauteur du cadre, en classes Tailwind. */
  className: string;
  /** Faux : aperçu fixe, qui laisse défiler la page au doigt. */
  interactive?: boolean;
};

/** Plan isométrique de la cité : on le déplace et on le zoome comme une carte en ligne. */
export function CityExplorer({ className, interactive = true }: Props) {
  const { t } = useTranslation();
  const frame = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<Size>({ width: 0, height: 0 });
  const [view, setView] = useState<View>({ x: 0, y: 0, k: 1 });
  const [selected, setSelected] = useState<PlaceKey | null>(null);
  const [animate, setAnimate] = useState(false);
  const sizeRef = useRef(size);
  const viewRef = useRef(view);
  const ready = useRef(false);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef<{ view: View; x: number; y: number; distance: number } | null>(null);
  const moved = useRef(false);

  const apply = useCallback((next: View, smooth = false) => {
    setAnimate(smooth && !reduceMotion());
    const clamped = clampView(next, sizeRef.current, BOUNDS);
    viewRef.current = clamped;
    setView(clamped);
  }, []);

  useEffect(() => {
    const element = frame.current;
    if (!element) return;
    const observer = new ResizeObserver(() => {
      const next = { width: element.clientWidth, height: element.clientHeight };
      sizeRef.current = next;
      setSize(next);
      if (next.width === 0) return;
      if (!ready.current || !interactive) {
        ready.current = true;
        apply(fitView(next, BOUNDS));
      } else {
        apply(viewRef.current);
      }
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [apply, interactive]);

  // La molette doit pouvoir bloquer le défilement de la page : écouteur non passif.
  useEffect(() => {
    const element = frame.current;
    if (!element || !interactive) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const rect = element.getBoundingClientRect();
      const factor = Math.exp(-event.deltaY * (event.ctrlKey ? 0.01 : 0.0015));
      apply(zoomAt(viewRef.current, factor, event.clientX - rect.left, event.clientY - rect.top));
    };
    element.addEventListener('wheel', onWheel, { passive: false });
    return () => element.removeEventListener('wheel', onWheel);
  }, [apply, interactive]);

  const local = (event: PointerEvent) => {
    const rect = frame.current!.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  };

  function startGesture() {
    const list = [...pointers.current.values()];
    const [a, b] = list;
    if (!a) {
      gesture.current = null;
      return;
    }
    gesture.current = {
      view: viewRef.current,
      x: b ? (a.x + b.x) / 2 : a.x,
      y: b ? (a.y + b.y) / 2 : a.y,
      distance: b ? Math.hypot(a.x - b.x, a.y - b.y) : 0,
    };
  }

  function onPointerDown(event: PointerEvent) {
    if (!interactive || (event.pointerType === 'mouse' && event.button !== 0)) return;
    if ((event.target as Element).closest('[data-no-drag]')) return;
    moved.current = false;
    pointers.current.set(event.pointerId, local(event));
    startGesture();
  }

  function onPointerMove(event: PointerEvent) {
    if (!pointers.current.has(event.pointerId) || !gesture.current) return;
    pointers.current.set(event.pointerId, local(event));
    const [a, b] = [...pointers.current.values()];
    if (!a) return;
    const start = gesture.current;
    const cx = b ? (a.x + b.x) / 2 : a.x;
    const cy = b ? (a.y + b.y) / 2 : a.y;
    if (!moved.current && Math.hypot(cx - start.x, cy - start.y) < DRAG_THRESHOLD && !b) return;
    if (!moved.current) {
      moved.current = true;
      frame.current?.setPointerCapture(event.pointerId);
    }
    let next = start.view;
    if (b && start.distance > 0) {
      next = zoomAt(next, Math.hypot(a.x - b.x, a.y - b.y) / start.distance, start.x, start.y);
    }
    apply({ ...next, x: next.x + cx - start.x, y: next.y + cy - start.y });
  }

  function onPointerEnd(event: PointerEvent) {
    pointers.current.delete(event.pointerId);
    startGesture();
  }

  const zoomBy = (factor: number) =>
    apply(
      zoomAt(viewRef.current, factor, sizeRef.current.width / 2, sizeRef.current.height / 2),
      true,
    );
  const recenter = () => {
    setSelected(null);
    apply(fitView(sizeRef.current, BOUNDS), true);
  };

  function onKeyDown(event: KeyboardEvent) {
    if (!interactive) return;
    const step = 80;
    const v = viewRef.current;
    const moves: Record<string, View> = {
      ArrowLeft: { ...v, x: v.x + step },
      ArrowRight: { ...v, x: v.x - step },
      ArrowUp: { ...v, y: v.y + step },
      ArrowDown: { ...v, y: v.y - step },
    };
    if (moves[event.key]) {
      event.preventDefault();
      apply(moves[event.key]!, true);
    } else if (event.key === '+' || event.key === '=') zoomBy(1.3);
    else if (event.key === '-') zoomBy(1 / 1.3);
    else if (event.key === '0') recenter();
  }

  const select = useCallback(
    (key: string) => {
      if (moved.current) return;
      const place = key as PlaceKey;
      setSelected(place);
      if (!interactive) return;
      const anchor = placeAnchor(place);
      // Le lieu se place un peu au-dessus du centre : la fiche occupe le bas du cadre.
      const s = sizeRef.current;
      apply(
        centerOn(
          viewRef.current,
          { width: s.width, height: s.height * 0.78 },
          anchor.x,
          anchor.y,
          Math.max(viewRef.current.k, 1),
        ),
        true,
      );
    },
    [apply, interactive],
  );

  const pins = useMemo(
    () =>
      PLACES.map((place) => ({ place, anchor: placeAnchor(place.key) })).sort(
        (a, b) => a.anchor.y - b.anchor.y,
      ),
    [],
  );
  const current = PLACES.find((place) => place.key === selected);
  const transform = `translate(${view.x}px, ${view.y}px) scale(${view.k})`;

  return (
    <div className="grid gap-4">
      <div
        ref={frame}
        role="group"
        aria-label={t('city.mapLabel')}
        tabIndex={interactive ? 0 : undefined}
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        className={`relative w-full overflow-hidden rounded-card bg-vie-tint shadow-card ${className} ${interactive ? 'cursor-grab touch-none select-none active:cursor-grabbing' : ''}`}
      >
        <svg aria-hidden className="absolute inset-0 size-full">
          <g style={{ transform, transition: animate ? 'transform 350ms ease' : 'none' }}>
            <CityLayers selected={selected} onSelect={select} />
            {pins.map(({ place, anchor }) => (
              <Pin
                key={place.key}
                place={place}
                x={anchor.x}
                y={anchor.y}
                scale={view.k}
                active={place.key === selected}
                showLabel={view.k >= 0.6 || place.key === selected}
                onSelect={select}
              />
            ))}
          </g>
        </svg>

        {interactive && (
          <div data-no-drag className="absolute top-3 right-3 grid gap-2">
            <MapButton
              label={t('city.zoomIn')}
              onClick={() => zoomBy(1.3)}
              disabled={view.k >= MAX_ZOOM}
            >
              <Plus aria-hidden size={20} />
            </MapButton>
            <MapButton
              label={t('city.zoomOut')}
              onClick={() => zoomBy(1 / 1.3)}
              disabled={view.k <= MIN_ZOOM}
            >
              <Minus aria-hidden size={20} />
            </MapButton>
            <MapButton label={t('city.recenter')} onClick={recenter}>
              <LocateFixed aria-hidden size={20} />
            </MapButton>
          </div>
        )}

        <div
          aria-live="polite"
          data-no-drag
          className="absolute inset-x-3 bottom-3 sm:right-auto sm:max-w-sm"
        >
          <AnimatePresence mode="wait">
            {current && (
              <motion.div
                key={current.key}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 16 }}
                transition={{ duration: 0.18, ease: 'easeOut' }}
              >
                <PlaceCard place={current} onClose={() => setSelected(null)} />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {interactive && <p className="text-sm text-muted">{t('city.controls')}</p>}

      <ul className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        {PLACES.map(({ key, icon: Icon, domain, to }) => {
          const content = (
            <>
              <span
                className={`grid size-9 shrink-0 place-items-center rounded-[10px] ${TONES[domain]}`}
              >
                <Icon aria-hidden size={18} />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold break-words">
                  {t(`city.places.${key}`)}
                </span>
                {!to && <span className="block text-xs text-muted">{t('city.soon')}</span>}
              </span>
            </>
          );
          const box = 'flex min-h-14 items-center gap-2 rounded-control border p-2';
          return (
            <li key={key}>
              {to ? (
                <Link to={to} className={`${box} border-field-line`}>
                  {content}
                </Link>
              ) : (
                <div className={`${box} border-line`}>{content}</div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function MapButton({
  label,
  onClick,
  disabled,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="grid size-11 place-items-center rounded-control bg-card text-ink shadow-card disabled:opacity-50"
    >
      {children}
    </button>
  );
}

function Pin({
  place,
  x,
  y,
  scale,
  active,
  showLabel,
  onSelect,
}: {
  place: Place;
  x: number;
  y: number;
  scale: number;
  active: boolean;
  showLabel: boolean;
  onSelect: (key: string) => void;
}) {
  const { t } = useTranslation();
  const Icon = place.icon;
  const open = Boolean(place.to);
  const r = active ? 21 : 17;
  return (
    <g
      transform={`translate(${x} ${y - 6}) scale(${1 / scale})`}
      className="cursor-pointer"
      onClick={() => onSelect(place.key)}
    >
      <circle r="26" fill="transparent" cy={-r - 4} />
      <path d={`M-7 ${-r + 8}L0 0L7 ${-r + 8}Z`} fill={`var(--${place.domain}-strong)`} />
      <circle
        r={r}
        cy={-r - 2}
        fill={`var(--${place.domain}-strong)`}
        stroke="var(--card)"
        strokeWidth="3"
        strokeDasharray={open ? undefined : '5 4'}
        opacity={open || active ? 1 : 0.88}
      />
      <Icon aria-hidden x={-10} y={-r - 12} width={20} height={20} color="#fff" strokeWidth={2.2} />
      {showLabel && (
        <text
          y={-r * 2 - 10}
          textAnchor="middle"
          fontSize="13"
          fontWeight="700"
          fill="var(--ink)"
          stroke="var(--card)"
          strokeWidth="4"
          paintOrder="stroke"
          strokeLinejoin="round"
        >
          {t(`city.places.${place.key}`)}
        </text>
      )}
    </g>
  );
}

function PlaceCard({ place, onClose }: { place: Place; onClose: () => void }) {
  const { t } = useTranslation();
  const Icon = place.icon;
  return (
    <div className="grid gap-3 rounded-card bg-card p-4 text-ink shadow-card">
      <div className="flex items-start gap-3">
        <span
          className={`grid size-11 shrink-0 place-items-center rounded-control ${TONES[place.domain]}`}
        >
          <Icon aria-hidden size={22} />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="text-lg break-words">{t(`city.places.${place.key}`)}</h3>
          <p className="text-sm text-muted">{t(`city.descriptions.${place.key}`)}</p>
        </div>
        <button
          type="button"
          aria-label={t('city.close')}
          onClick={onClose}
          className="grid size-11 shrink-0 place-items-center rounded-control text-muted"
        >
          <X aria-hidden size={20} />
        </button>
      </div>
      {place.to ? (
        <Link
          to={place.to}
          className="inline-flex min-h-11 items-center justify-center rounded-control bg-brand px-5 font-semibold text-white shadow-card"
        >
          {t('city.enter')}
        </Link>
      ) : (
        <p className="rounded-control bg-page px-4 py-2.5 text-center text-sm font-semibold text-muted">
          {t('city.soonOpen')}
        </p>
      )}
    </div>
  );
}
