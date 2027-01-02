import { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Navigation, MessageCircle, Siren, ChevronLeft, ChevronRight, CloudSun, Moon, Waves, StickyNote, MapPin } from 'lucide-react';
import type { DayPlan, Step } from '../data/schema';
import { dayByDate, days, getPlace, specialDay, templateById, placeById } from '../lib/data';
import { formatDayRu, formatDuration, addMinutes } from '../lib/time';
import { transportMeta, moodMeta, categoryMeta } from '../lib/meta';
import { gmapsLink, waLink } from '../lib/links';
import { dayStops, legBefore, refineLeg, type Leg } from '../lib/travel';
import { useRoute, dayRouteKey } from '../lib/routes';
import { foodHints } from '../lib/foodHints';
import { stripPrices } from '../lib/noPrices';
import { useValue, K, keys, get } from '../lib/store';
import { PlaceRow } from './Places';
import { dayProgress } from '../lib/progress';
import { VisitToggle } from '../components/VisitToggle';
import { Empty } from '../components/ui';
import { PhotoGrid } from '../components/OwnPhotos';
import { AnimalChips } from '../components/AnimalChips';
import { useOwnPhotos } from '../lib/photos';
import { dayPlaceIds } from '../lib/data';
import { DayMapSlot } from './daySlots';
import { extrasForDate, withExtras } from '../lib/extras';

const DEFAULT_WEATHER = 'Март в Мириссе: +29…31°, жарко и влажно, море тёплое. Возможен короткий ливень после обеда.';

const kindIcon: Record<Step['kind'], string> = { move: '🚗', activity: '✨', food: '🍽️', rest: '🌴', book: '✍️' };

function LegRow({ leg }: { leg: Leg & { real?: boolean } }) {
  const t = transportMeta[leg.transport];
  return (
    <div className="ml-[3.1rem] flex items-center gap-2 border-l-2 border-dashed border-[var(--line)] py-2 pl-4 text-sm text-soft">
      <span className="text-base">{t.emoji}</span>
      <span>{t.label} ~{formatDuration(leg.min)}{leg.km >= 1 ? `, ${leg.real ? '' : '~'}${Math.round(leg.km)} км${leg.real ? ' по дороге' : ''}` : ''}</span>
    </div>
  );
}

function StepCard({ day, i, n, id, now }: { day: DayPlan; i: number; n?: number; id: string; now?: boolean }) {
  const s = day.steps[i];
  const p = getPlace(s.placeId);
  const tpl = p?.messageTemplateId ? templateById.get(p.messageTemplateId) : undefined;
  const wa = p?.contacts.find((c) => c.kind === 'whatsapp');
  const showPlaceActions = p && p.id !== 'hotel' && day.steps.findIndex((x) => x.placeId === p.id) === i;
  return (
    <li id={id} className="flex gap-3 scroll-mt-24" aria-current={now ? 'step' : undefined}>
      <div className="w-[2.6rem] shrink-0 pt-3 text-right font-extrabold tabular-nums">{s.time}</div>
      <div className={`card min-w-0 flex-1 p-3 ${s.kind === 'book' ? 'border-dashed bg-transparent shadow-none' : ''} ${now ? 'outline-3 outline-[var(--accent)]' : ''}`}>
        {now && <p className="mb-1 text-sm font-extrabold text-accent">Сейчас по плану</p>}
        <div className="flex items-start gap-2">
          {n ? (
            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-sm font-extrabold text-white" style={{ background: categoryMeta[p!.category].color }}>{n}</span>
          ) : (
            <span className="text-xl leading-7" aria-hidden>{p?.id === 'hotel' ? '🏠' : s.kind === 'move' && /^Вылет/.test(s.title) ? '✈️' : kindIcon[s.kind]}</span>
          )}
          <div className="min-w-0 flex-1">
            <h3 className="font-sans font-bold leading-snug">{s.title}</h3>
            {p && p.id !== 'hotel' && <Link to={`/place/${p.id}`} className="-my-1 flex min-h-11 items-center text-sm text-accent">{s.title === p.name ? 'О месте →' : `${p.emoji} ${p.name}`}</Link>}
            <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-sm text-soft">
              {s.durationMin && <span>⏱ {formatDuration(s.durationMin)} (до {addMinutes(s.time, s.durationMin)})</span>}
              {s.transport && s.kind === 'move' && <span>{transportMeta[s.transport].emoji} {transportMeta[s.transport].label}</span>}
            </div>
            {s.note && stripPrices(s.note) && <p className="mt-1 text-sm">{stripPrices(s.note)}</p>}
            {s.kind === 'food' && !p && !(s.note && day.steps.some((x) => x.transport === 'car_day')) && (
              <p className="mt-1.5 flex flex-wrap gap-1.5">
                {foodHints(day.date, s.time).map((f) => <Link key={f.id} to={`/place/${f.id}`} className="chip min-h-11 max-w-full"><span className="truncate">{f.emoji ?? '🍴'} {f.name.split(/ [—:(]|:/)[0]}</span></Link>)}
              </p>
            )}
          </div>
        </div>
        {showPlaceActions && (
          <div className="mt-2.5 flex flex-wrap items-center gap-1">
            <a href={gmapsLink(p)} target="_blank" rel="noreferrer" className="btn gap-1 px-2.5 text-sm" aria-label="Маршрут в Google Maps"><Navigation size={16} /> Маршрут</a>
            {tpl && (
              <a href={wa ? waLink(wa.value, tpl.text) : `https://wa.me/?text=${encodeURIComponent(tpl.text)}`} target="_blank" rel="noreferrer" className="btn gap-1 px-2.5 text-sm" aria-label="Написать в WhatsApp">
                <MessageCircle size={16} /> Написать
              </a>
            )}
            {p.category !== 'airport' && <span className="ml-auto"><VisitToggle placeId={p.id} compact /></span>}
          </div>
        )}
      </div>
    </li>
  );
}

/** back=false — экран «Сегодня»: карта свёрнута, текущий шаг выделен и виден сразу. */
export function DayView({ day: base, back = true, time }: { day: DayPlan; back?: boolean; time?: string }) {
  const [note, setNote] = useValue<string>(K.dayNote(base.date));
  const day = withExtras(base);
  const idx = days.findIndex((d) => d.date === day.date);
  const prev = days[idx - 1], next = days[idx + 1];
  const special = specialDay(day.date);
  const { numbers } = dayStops(day, getPlace);
  const route = useRoute(dayRouteKey(day.date));
  const roadOf = (from: string, to: string) => route?.features.find((f) => f.properties.from === from && f.properties.to === to)?.properties;
  const startId = day.steps.find((s) => s.placeId)?.placeId === 'mattala' ? 'mattala' : 'hotel';
  const prog = dayProgress(day);
  const hasBeach = day.steps.some((s) => s.placeId && ['beach'].includes(placeById.get(s.placeId)?.category ?? '') || ['turtle-beach', 'thalaramba', 'polhena'].includes(s.placeId ?? ''));
  const mood = moodMeta[day.mood];
  const current = time ? day.steps.reduce((r, s, i) => (s.time <= time ? i : r), -1) : -1;
  useEffect(() => {
    if (current <= 0) return;
    // Чуть позже общей прокрутки страницы к началу при смене экрана.
    const id = setTimeout(() => document.getElementById(`step-${current}`)?.scrollIntoView({ block: 'center' }), 60);
    return () => clearTimeout(id);
    // Только при открытии экрана, чтобы не дёргать страницу во время чтения.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [base.date]);

  return (
    <div className="pb-6">
      <header className="safe-top relative overflow-hidden px-4 pb-5 pt-4" style={{ background: mood.bg, color: mood.fg }}>
        <div className="flex items-center justify-between">
          {back ? (
            <Link to="/" className="-ml-2 grid h-11 w-11 place-items-center rounded-full bg-black/10" aria-label="К календарю"><ChevronLeft size={26} /></Link>
          ) : <span />}
          <div className="flex gap-1">
            <Link to="/more/emergency" className="grid h-11 w-11 place-items-center rounded-full bg-black/10" aria-label="Экстренные номера"><Siren size={20} /></Link>
            {prev && <Link to={`/day/${prev.date}`} className="grid h-11 w-11 place-items-center rounded-full bg-black/10" aria-label="Предыдущий день"><ChevronLeft size={22} /></Link>}
            {next && <Link to={`/day/${next.date}`} className="grid h-11 w-11 place-items-center rounded-full bg-black/10" aria-label="Следующий день"><ChevronRight size={22} /></Link>}
          </div>
        </div>
        <p className="mt-1 font-semibold opacity-90">{formatDayRu(day.date, true)} · день {idx + 1}</p>
        <h1 className="text-[2rem] leading-tight">{day.emoji} {day.title}</h1>
        <div className="mt-2 flex flex-wrap gap-1.5 text-sm">
          <span className="chip bg-black/15 text-inherit">{mood.label}</span>
          {prog.total > 0 && <span className="chip bg-black/15 text-inherit">✓ {prog.done}/{prog.total}</span>}
          {special && <span className="chip bg-[#fff3c4] text-[#6b4d00]"><Moon size={14} /> Особый день</span>}
        </div>
      </header>

      <DayMapSlot day={day} folded={!back} />

      <div className="space-y-2 px-4 pt-6">
        <p className="flex gap-2 text-sm text-soft"><CloudSun size={18} className="shrink-0" /> {day.weather ?? DEFAULT_WEATHER}</p>
        {special && <div className="rounded-2xl bg-[#fff3c4] p-3 font-semibold text-[#6b4d00] dark:bg-[#3e3510] dark:text-[#ffe08a]">🌕 {special.note}</div>}
        {day.backupNote && (
          <div className="rounded-2xl border border-[#e9c46a] bg-[#fff4d1] p-3 text-[#5c4300] dark:border-[#7a6420] dark:bg-[#3a3015] dark:text-[#f7e2a6]">
            <b>Запасной план:</b> {stripPrices(day.backupNote)}
          </div>
        )}
        <ExtraButtons date={day.date} />
        {!hasBeach && day.mood !== 'travel' && <p className="flex gap-2 rounded-2xl bg-[var(--accent)]/12 p-3 text-sm"><Waves size={18} className="shrink-0 text-accent" /> Сегодня без пляжа — вечером бассейн в отеле.</p>}
      </div>

      <ol className="mt-3 px-4">
        {day.steps.map((s, i) => {
          const est = legBefore(day.steps, i, getPlace, startId);
          const leg = est && refineLeg(est, roadOf(est.fromId, est.toId));
          const n = s.placeId ? numbers.get(s.placeId) : undefined;
          return (
            <div key={i}>
              {leg ? <LegRow leg={leg} /> : i > 0 && <div className="ml-[3.1rem] h-2.5 border-l-2 border-dashed border-[var(--line)]" />}
              <StepCard day={day} i={i} n={n} id={`step-${i}`} now={i === current} />
            </div>
          );
        })}
      </ol>

      <div className="mt-3"><AnimalChips placeIds={dayPlaceIds(day)} title="Зверушки дня" /></div>

      <AddedPlaces date={day.date} />

      <section className="card mx-4 mt-5 space-y-3 p-4">
        <label className="block">
          <span className="flex items-center gap-2 font-display text-lg"><StickyNote size={20} className="text-accent" /> Заметка дня</span>
          <textarea value={note ?? ''} onChange={(e) => setNote(e.target.value || null)} rows={3} placeholder="Что запомнилось…"
            className="mt-1 w-full rounded-xl border border-line bg-surface-2 p-3" />
        </label>
      </section>
      <DayPhotos day={day} />
      <div className="mt-4 flex justify-center">
        <Link to={`/map?day=${day.date}`} className="btn"><MapPin size={18} /> Этот день на большой карте</Link>
      </div>
    </div>
  );
}

function ExtraButtons({ date }: { date: string }) {
  const opts = extrasForDate(date);
  return <>{opts.map((o) => <ExtraButton key={o.id} date={date} o={o} />)}</>;
}

function ExtraButton({ date, o }: { date: string; o: ReturnType<typeof extrasForDate>[number] }) {
  const [on, setOn] = useValue<boolean>(K.extra(date, o.id));
  const hint = o.dates[date].hint;
  const p = getPlace(o.step.placeId);
  return (
    <div className="rounded-2xl border border-[#7a6cc4]/40 bg-[#7a6cc4]/10 p-3 text-sm">
      <div className="flex items-center gap-2">
        <span className="text-xl" aria-hidden>🧘</span>
        <div className="min-w-0 flex-1">
          <b>{on ? `${o.label} добавлена` : `${o.label}?`}</b>
          <p className="text-soft">{o.step.time}–{addMinutes(o.step.time, o.step.durationMin ?? 0)} · {p?.nameLocal ?? p?.name}</p>
        </div>
        <button onClick={() => setOn(on ? null : true)} aria-pressed={!!on}
          className="btn min-h-10 shrink-0 px-3 text-sm" style={on ? undefined : { background: '#7a6cc4', color: '#fff', borderColor: '#7a6cc4' }}>
          {on ? '✕ Убрать' : `+ ${o.label}`}
        </button>
      </div>
      {hint && <p className="mt-1.5 font-semibold text-[#5b4fa3] dark:text-[#c4bbf2]">🌕 {hint}</p>}
    </div>
  );
}

function AddedPlaces({ date }: { date: string }) {
  const ids = keys('addto:').filter((k) => get<string>(k) === date).map((k) => k.slice(6));
  if (!ids.length) return null;
  return (
    <section className="mx-4 mt-5">
      <h2 className="mb-2 text-lg">➕ Добавили сами</h2>
      <ul className="space-y-2">{ids.map((id) => getPlace(id)).filter((p) => !!p).map((p) => <li key={p!.id}><PlaceRow p={p!} /></li>)}</ul>
    </section>
  );
}

function DayPhotos({ day }: { day: DayPlan }) {
  const photos = useOwnPhotos(dayPlaceIds(day));
  if (!photos.length) return null;
  return (
    <section className="mx-4 mt-4">
      <h2 className="mb-2 text-lg">📸 Наши фото</h2>
      <PhotoGrid photos={photos} />
    </section>
  );
}

export default function Day() {
  const { date } = useParams();
  const day = date ? dayByDate.get(date) : undefined;
  if (!day) return <Empty>Такого дня нет в поездке. <Link className="text-accent underline" to="/">К календарю</Link></Empty>;
  return <DayView day={day} />;
}
