import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Lock, Eye, Plane } from 'lucide-react';
import type { DayPlan } from '../data/schema';
import { days, info, specialDay } from '../lib/data';
import { moodMeta } from '../lib/meta';
import { countdown, lkDateTime, plural, weekdayShort, dayOfMonth, formatDayRu, diffDays } from '../lib/time';
import { useNow, useToday } from '../lib/settings';
import { dayProgress, tripProgress } from '../lib/progress';
import { withExtras } from '../lib/extras';
import { tripSummary } from '../lib/summary';
import { get, set, K, useStoreVersion } from '../lib/store';
import { Sheet } from '../components/Sheet';
import { Confetti } from '../components/Confetti';
import { ProgressRing } from '../components/ProgressRing';
import { AnimalScale } from '../components/AnimalScale';
import { tripAnimals, seenCount } from '../lib/animals';
import { aheadPlaces, highlights, HighlightCard } from './Ahead';
import { allBookings, urgency } from '../lib/bookings';
import { tileList, photoList, routeList, cachedCount, TILE_CACHE } from '../lib/offline';
import type { BookingStatus } from '../lib/store';

const { start, end } = info.trip;
const ARRIVAL = lkDateTime(start, '16:35');

function Countdown() {
  const now = useNow(1000);
  const c = countdown(ARRIVAL, now);
  const cell = (n: number, w: [string, string, string]) => (
    <div className="flex flex-col items-center">
      <span className="font-display text-[2.6rem] leading-none tabular-nums">{n}</span>
      <span className="text-[0.8rem] font-semibold opacity-85">{plural(n, ...w)}</span>
    </div>
  );
  return (
    <div className="relative overflow-hidden rounded-[22px] p-5 text-white" style={{ background: 'linear-gradient(140deg,#0f8b8d,#0b6e70 55%,#2f7d4a)' }}>
      <div className="pointer-events-none absolute -right-6 -top-8 h-36 w-36 rounded-full bg-[#ffb86b] opacity-80 blur-[2px]" />
      <p className="relative font-semibold opacity-90">До Шри-Ланки</p>
      <div className="relative mt-2 flex items-end gap-5">
        {cell(c.days, ['день', 'дня', 'дней'])}
        {cell(c.hours, ['час', 'часа', 'часов'])}
        {cell(c.minutes, ['минута', 'минуты', 'минут'])}
      </div>
      <p className="relative mt-3 flex items-center gap-1.5 text-sm opacity-90"><Plane size={16} className="shrink-0" /> {info.trip.flights[0]}</p>
      <span className="peek -bottom-1 right-4 text-4xl" aria-hidden>🐿️</span>
    </div>
  );
}

type DoorState = 'locked' | 'today' | 'past';

function Door({ day, state, onTap }: { day: DayPlan; state: DoorState; onTap: (el: HTMLElement) => void }) {
  useStoreVersion();
  const mood = moodMeta[day.mood];
  const opened = state === 'past' || (state === 'today' && !!get(K.opened(day.date)));
  const prog = dayProgress(withExtras(day));
  const isHome = day.date === end;
  const special = specialDay(day.date);
  return (
    <button
      onClick={(e) => onTap(e.currentTarget)}
      className={`door-wrap relative aspect-[3/4] w-full rounded-[18px] text-left ${opened ? 'is-open' : ''} ${state === 'today' && !opened ? 'door-today' : ''}`}
      aria-label={`${formatDayRu(day.date)}: ${opened ? day.title : 'закрыто'}`}
    >
      {/* Что за дверкой */}
      <div className="absolute inset-0 flex flex-col justify-between overflow-hidden rounded-[18px] p-2.5" style={{ background: mood.bg, color: mood.fg }}>
        <div className="flex items-start justify-between text-[0.78rem] font-bold opacity-90">
          <span className="whitespace-nowrap">{dayOfMonth(day.date)} {weekdayShort(day.date)}</span>
          {state === 'past' && prog.total > 0 && (
            <span className="flex items-center gap-0.5 rounded-full bg-black/20 px-1.5">{prog.done}/{prog.total}</span>
          )}
        </div>
        <div className="text-center text-[1.6rem] leading-none">{day.emoji}</div>
        <div className="text-[min(0.74rem,12px)] font-bold leading-[1.15] [overflow-wrap:anywhere]">{isHome ? 'Итоги' : day.title}</div>
      </div>
      {/* Сама дверка */}
      {!(state === 'past') && (
        <div className="door-panel absolute inset-0 flex flex-col items-center justify-center rounded-[18px] border-2 border-[#d9c39b] bg-[#f6e6c8] text-[#6b4a1d] shadow-md dark:border-[#5d4d33] dark:bg-[#3a3123] dark:text-[#f0d9ae]"
          style={{ backgroundImage: 'repeating-linear-gradient(90deg, transparent 0 18px, rgba(120,80,30,.06) 18px 20px)' }}>
          <span className="font-display text-[2.4rem] leading-none">{dayOfMonth(day.date)}</span>
          <span className="text-[0.8rem] font-bold uppercase tracking-wide">{weekdayShort(day.date)}</span>
          <span className="mt-1 text-xl">{isHome ? '🎁' : special ? '🌕' : day.emoji}</span>
          <span className="absolute right-2 top-1/2 h-3 w-3 -translate-y-1/2 rounded-full bg-[#c9a15a] shadow-inner" />
          {state === 'locked' && <Lock size={11} className="absolute left-1.5 top-1.5 opacity-50" />}
        </div>
      )}
    </button>
  );
}

/** Готово ли приложение к поездке без интернета: доля скачанных тайлов карты и фото. */
function OfflineReady() {
  const [pct, setPct] = useState<number | null>(null);
  useEffect(() => {
    let alive = true;
    (async () => {
      const tiles = tileList(), files = [...photoList(), ...routeList()];
      const need = tiles.length + files.length;
      const have = (await cachedCount(TILE_CACHE, tiles)) + (await cachedCount('photos', files));
      if (alive) setPct(Math.min(100, Math.round((have / Math.max(1, need)) * 100)));
    })().catch(() => {});
    return () => { alive = false; };
  }, []);
  if (pct === null) return null;
  if (pct >= 95) return <p className="mt-3 text-center text-sm font-semibold text-[var(--color-jungle)]">✓ Карта и фото скачаны — работает без интернета</p>;
  return (
    <Link to="/more/settings" className="card mt-3 flex items-center gap-3 p-3">
      <span className="text-2xl" aria-hidden>📥</span>
      <span className="min-w-0 flex-1">
        <b className="block leading-snug">Скачать карту и фото для офлайна</b>
        <span className="text-sm text-soft">Сейчас готово {pct}% — лучше докачать дома по Wi-Fi</span>
      </span>
      <span className="text-accent">→</span>
    </Link>
  );
}

/** До поездки: ближайшее «кому написать» из броней. */
function NextBooking({ today }: { today: string }) {
  const open = allBookings()
    .map((b) => ({ b, u: urgency(b, get<BookingStatus>(K.booking(b.place.id)) ?? 'none', today) }))
    .filter((x) => x.u === 'overdue' || x.u === 'soon')
    .sort((a, b) => a.b.deadline.localeCompare(b.b.deadline));
  if (!open.length) return null;
  const first = open[0].b;
  return (
    <Link to="/more/bookings" className="card mt-3 flex items-center gap-3 p-3">
      <span className="text-2xl" aria-hidden>✍️</span>
      <span className="min-w-0 flex-1">
        <b className="block leading-snug">Пора написать: {first.place.name.split(/ [—:] /)[0]}</b>
        <span className="text-sm text-soft">{open.length > 1 ? `и ещё ${open.length - 1} — ` : ''}все брони и шаблоны сообщений</span>
      </span>
      <span className="text-accent">→</span>
    </Link>
  );
}

function AheadTeaser() {
  const n = aheadPlaces().length;
  return (
    <section className="-mx-4 mt-4">
      <Link to="/ahead" className="mb-2 flex items-end justify-between px-4">
        <span>
          <span className="block font-display text-[1.35rem] leading-tight">✨ Что нас ждёт</span>
          <span className="text-sm text-soft">{n} {plural(n, 'место', 'места', 'мест')}, кого встретим и настроение каждого дня</span>
        </span>
        <span className="shrink-0 text-sm font-bold text-accent">всё →</span>
      </Link>
      <div className="flex snap-x scroll-px-4 gap-2.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
        {highlights().map((p) => <HighlightCard key={p.id} p={p} />)}
        <Link to="/ahead" className="grid aspect-[3/4] w-40 shrink-0 snap-start place-items-center rounded-[22px] border-2 border-dashed border-[var(--line)] p-3 text-center font-bold text-accent">
          Смотреть всё<br />→
        </Link>
      </div>
    </section>
  );
}

function BonusSummary({ upTo }: { upTo: string }) {
  useStoreVersion();
  const s = tripSummary(upTo);
  const seen = seenCount(tripAnimals());
  const items = [
    ['📍', `${s.places}`, plural(s.places, 'место', 'места', 'мест')],
    ['🛣️', `~${s.km}`, 'км по острову'],
    ['⭐', s.best ? `${s.best.rating}★` : '—', s.best?.place?.name ?? 'лучшая оценка'],
    ['🐾', `${seen}`, plural(seen, 'зверушка', 'зверушки', 'зверушек')],
  ];
  return (
    <div className="grid grid-cols-2 gap-2">
      {items.map(([e, v, l]) => (
        <div key={l} className="card p-3">
          <div className="text-2xl">{e}</div>
          <div className="mt-1 text-xl font-extrabold">{v}</div>
          <div className="text-sm leading-tight text-soft">{l}</div>
        </div>
      ))}
    </div>
  );
}

export default function Calendar() {
  useStoreVersion();
  const nav = useNavigate();
  const { date: today } = useToday();
  const [peek, setPeek] = useState<DayPlan | null>(null);
  const [peekOpen, setPeekOpen] = useState(false);
  const [confetti, setConfetti] = useState(false);
  const openTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(openTimer.current), []);
  const phase = today < start ? 'before' : today > end ? 'after' : 'during';
  const tp = tripProgress();

  const stateOf = (d: DayPlan): DoorState => (d.date < today ? 'past' : d.date === today ? 'today' : 'locked');

  const openDay = useCallback((d: DayPlan, el: HTMLElement) => {
    const st = stateOf(d);
    if (st === 'past') return nav(`/day/${d.date}`);
    if (st === 'locked') { setPeek(d); setPeekOpen(false); return; }
    if (get(K.opened(d.date))) return nav(`/day/${d.date}`);
    el.classList.add('is-open');
    set(K.opened(d.date), true);
    setConfetti(true);
    openTimer.current = setTimeout(() => nav(`/day/${d.date}`), 1500);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [today]);

  useEffect(() => { if (peek) { const t = setTimeout(() => setPeekOpen(true), 60); return () => clearTimeout(t); } }, [peek]);

  const promo = (
    <>
      <AheadTeaser />

      <Link to="/animals" className="jungle-bg leaf-pattern relative mt-3 block overflow-hidden rounded-[22px] p-4 text-white shadow-md" aria-label="Зверушки: шкала">
        <p className="mb-1 flex items-center justify-between font-bold"><span className="font-display text-xl">🐾 Зверушки</span><span className="text-sm">альбом →</span></p>
        <div className="rounded-2xl bg-surface p-3 text-[var(--fg)]"><AnimalScale seen={seenCount(tripAnimals())} total={tripAnimals().length} compact /></div>
      </Link>
    </>
  );
  const doors = (
    <>
      <div className="mt-4 grid grid-cols-3 gap-2.5">
        {days.map((d) => <Door key={d.date} day={d} state={stateOf(d)} onTap={(el) => openDay(d, el)} />)}
      </div>
      <p className="mt-3 text-center text-sm text-soft">
        {phase === 'before' ? 'Дверки откроются в свой день — там план по часам. Что увидим, уже можно смотреть в «Что нас ждёт».' : 'За каждой дверкой — план дня.'}
      </p>
    </>
  );

  return (
    <div className="px-4">
      <header className="safe-top relative pb-3 pt-5">
        <div className="hang right-1 top-0" style={{ ['--vine' as string]: '22px' }} aria-hidden><span className="text-3xl">🦇</span></div>
        <p className="text-sm font-semibold uppercase tracking-wider text-accent">Мирисса · 13–24 марта 2027</p>
        <h1 className="text-[2.1rem] leading-tight">Шри-Ланка: {info.trip.travelers.join(' и ')}</h1>
      </header>

      {phase === 'before' && <><Countdown /><NextBooking today={today} /><OfflineReady /></>}
      {phase !== 'before' && (
        <div className="card flex items-center gap-4 p-4">
          <ProgressRing done={tp.done} total={tp.total} />
          <div>
            <p className="text-lg font-bold">{phase === 'during' ? `День ${diffDays(today, start) + 1} из ${days.length}` : 'Поездка позади 🌴'}</p>
            <p className="text-soft">Посетили {tp.done} из {tp.total} {plural(tp.total, 'места', 'мест', 'мест')}</p>
            {phase === 'during' && <Link to="/today" className="mt-1 inline-block font-bold text-accent">Что сегодня →</Link>}
          </div>
        </div>
      )}

      {phase === 'before' ? <>{promo}{doors}</> : <>{doors}{promo}</>}

      {(phase === 'after' || today === end) && (
        <section className="mt-5">
          <h2 className="mb-2 text-xl">🎁 Итоги поездки</h2>
          <BonusSummary upTo={today} />
        </section>
      )}

      <Sheet open={!!peek} onClose={() => setPeek(null)} label="Подглядываем">
        {peek && (
          <div>
            <div className={`door-wrap relative mx-auto aspect-[3/4] w-44 ${peekOpen ? 'is-peek' : ''}`}>
              <div className="absolute inset-0 flex flex-col items-center justify-center rounded-[18px] p-3 text-center" style={{ background: moodMeta[peek.mood].bg, color: moodMeta[peek.mood].fg }}>
                <span className="text-4xl">{peek.emoji}</span>
              </div>
              <div className="door-panel absolute inset-0 flex flex-col items-center justify-center rounded-[18px] border-2 border-[#d9c39b] bg-[#f6e6c8] text-[#6b4a1d] shadow-lg dark:border-[#5d4d33] dark:bg-[#3a3123] dark:text-[#f0d9ae]">
                <span className="font-display text-5xl">{dayOfMonth(peek.date)}</span>
                <span className="font-bold uppercase">{weekdayShort(peek.date)}</span>
                <span className="absolute right-3 top-1/2 h-3.5 w-3.5 rounded-full bg-[#c9a15a]" />
              </div>
            </div>
            <p className="mt-4 text-center text-soft">{formatDayRu(peek.date)} · откроется через {diffDays(peek.date, today)} {plural(diffDays(peek.date, today), 'день', 'дня', 'дней')}</p>
            <p className="mt-1 text-center text-lg font-bold">«{peek.doorTeaser}»</p>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button className="btn" onClick={() => setPeek(null)}>Подожду</button>
              <button className="btn btn-primary" onClick={() => nav(`/day/${peek.date}`)}><Eye size={18} /> Всё равно открыть</button>
            </div>
          </div>
        )}
      </Sheet>
      {confetti && <Confetti onDone={() => setConfetti(false)} />}
    </div>
  );
}
