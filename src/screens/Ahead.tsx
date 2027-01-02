/** «Что нас ждёт» — витрина поездки: места, звери, настроение дней. Без привязки к датам, чтобы дверки календаря остались сюрпризом. */
import { Link } from 'react-router-dom';
import { Check, ChevronRight, Map as MapIcon } from 'lucide-react';
import type { Category, Place } from '../data/schema';
import { days, placeById, plannedPlaceIds, specialDay } from '../lib/data';
import { categoryMeta, moodMeta } from '../lib/meta';
import { tripAnimals, byChance, chanceMeta } from '../lib/animals';
import { isVisited, tripProgress } from '../lib/progress';
import { useStoreVersion } from '../lib/store';
import { dayOfMonth, weekdayShort, plural } from '../lib/time';
import { PageHeader } from '../components/ui';
import { photoUrl, Placeholder } from '../components/PlaceVisual';
import { AnimalPhoto } from '../components/AnimalSheet';

const SKIP: Category[] = ['hotel', 'airport', 'medical'];

/** Места поездки в порядке плана (без отеля и аэропорта) + места для души, которые можно добавить. */
export function aheadPlaces(): Place[] {
  const planned = plannedPlaceIds.map((id) => placeById.get(id)!).filter((p) => p && !SKIP.includes(p.category));
  const extra = [...placeById.values()].filter((p) => p.category === 'yoga' && p.tier === 'top' && !planned.includes(p));
  return [...planned, ...extra];
}

/** Главное — топовые места с фото. */
export function highlights(n = 8): Place[] {
  return aheadPlaces().filter((p) => p.tier === 'top' && p.photos.length && p.category !== 'food').slice(0, n);
}

const THEMES: { title: string; emoji: string; cats: Category[]; blurb: string }[] = [
  { title: 'Звери', emoji: '🐘', cats: ['animals'], blurb: 'Черепахи, слонята и крокодилы' },
  { title: 'Море и пляжи', emoji: '🏝️', cats: ['beach'], blurb: 'Бухты, рифы и тихие пляжи' },
  { title: 'Природа', emoji: '🌿', cats: ['nature'], blurb: 'Тропический лес, лагуна, светлячки' },
  { title: 'Культура и чай', emoji: '🛕', cats: ['culture', 'shop'], blurb: 'Форт Галле, чайное поместье, маяк' },
  { title: 'Для души', emoji: '🧘', cats: ['spa', 'yoga'], blurb: 'Массаж и йога с видом на океан' },
  { title: 'Вкусное', emoji: '🍽️', cats: ['food'], blurb: 'Завтраки, роти и ужин на закате' },
];

function Cover({ p, className = '', big }: { p: Place; className?: string; big?: boolean }) {
  const ph = p.photos[0];
  // Для больших карточек — полное фото: превью 400 px на экране с DPR 3 выглядит мыльным.
  return (
    <div className={`overflow-hidden ${className}`}>
      {ph ? <img data-thumb={ph.thumb && photoUrl(ph.thumb)} src={photoUrl(big ? ph.src : ph.thumb ?? ph.src)} alt="" loading="lazy" className="h-full w-full object-cover" /> : <Placeholder place={p} size="md" />}
    </div>
  );
}

/** Большая карточка с фото для ленты «Главное». */
export function HighlightCard({ p, wide }: { p: Place; wide?: boolean }) {
  const done = isVisited(p.id);
  return (
    <Link to={`/place/${p.id}`} className={`relative block shrink-0 snap-start overflow-hidden rounded-[22px] text-white shadow-md transition-transform active:scale-[0.98] ${wide ? 'aspect-[4/5] w-[72vw] max-w-[300px]' : 'aspect-[3/4] w-40'}`}>
      <Cover p={p} big={wide} className="absolute inset-0" />
      <div className="absolute inset-0 bg-[linear-gradient(180deg,transparent_40%,rgba(0,0,0,.78))]" />
      <span className="absolute left-2.5 top-2.5 grid h-9 w-9 place-items-center rounded-full bg-white/90 text-xl shadow">{p.emoji ?? categoryMeta[p.category].emoji}</span>
      {done && <span className="absolute right-2.5 top-2.5 flex items-center gap-0.5 rounded-full bg-[var(--color-jungle)] px-2 py-0.5 text-xs font-extrabold"><Check size={12} /> были</span>}
      <div className="absolute inset-x-0 bottom-0 p-3">
        <p className={`font-display leading-tight drop-shadow ${wide ? 'text-[1.35rem]' : 'text-[1.02rem]'}`}>{p.name.split(/ [—:] /)[0]}</p>
        {wide && p.why[0] && <p className="mt-1 line-clamp-2 text-sm opacity-90">{p.why[0]}</p>}
      </div>
    </Link>
  );
}

function ThemeBlock({ t, list }: { t: (typeof THEMES)[number]; list: Place[] }) {
  if (!list.length) return null;
  const color = categoryMeta[t.cats[0]].color;
  return (
    <section className="mt-6">
      <div className="mb-2 flex items-end justify-between px-4">
        <div>
          <h2 className="text-[1.3rem] leading-tight">{t.emoji} {t.title}</h2>
          <p className="text-sm text-soft">{t.blurb}</p>
        </div>
        <span className="shrink-0 rounded-full px-2.5 py-0.5 text-sm font-extrabold text-white" style={{ background: color }}>{list.length}</span>
      </div>
      <ul className="space-y-2 px-4">
        {list.map((p) => (
          <li key={p.id}>
            <Link to={`/place/${p.id}`} className="card flex items-center gap-3 p-2 pr-3">
              <Cover p={p} className="h-16 w-16 shrink-0 rounded-[14px]" />
              <div className="min-w-0 flex-1">
                <p className="font-bold leading-snug">{p.name}</p>
                {p.why[0] && <p className="line-clamp-2 text-sm text-soft">{p.why[0]}</p>}
              </div>
              {isVisited(p.id) ? <Check size={20} className="shrink-0 text-[var(--color-jungle)]" aria-label="были" /> : <ChevronRight size={18} className="shrink-0 text-soft" />}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function AnimalsStrip() {
  const list = tripAnimals().filter((a) => a.photos.length).sort(byChance).slice(0, 12);
  const total = tripAnimals().length;
  return (
    <section className="mt-6">
      <div className="mb-2 flex items-end justify-between px-4">
        <div>
          <h2 className="text-[1.3rem] leading-tight">🐾 Кого встретим</h2>
          <p className="text-sm text-soft">{total} {plural(total, 'зверушка', 'зверушки', 'зверушек')} рядом с нашим маршрутом</p>
        </div>
        <Link to="/animals" className="flex min-h-11 shrink-0 items-center pl-3 text-sm font-bold text-accent">альбом →</Link>
      </div>
      <div className="-mb-1 flex snap-x scroll-px-4 gap-2.5 overflow-x-auto px-4 pb-2 [scrollbar-width:none]">
        {list.map((a) => (
          <Link key={a.id} to={`/animals/${a.family}`} className="w-28 shrink-0 snap-start">
            <AnimalPhoto a={a} decorative className="aspect-square w-28 rounded-[18px] shadow-sm" />
            <p className="mt-1 text-sm font-bold leading-tight">{a.emoji} {a.name}</p>
            <span className={`mt-0.5 inline-block rounded-full px-1.5 text-[0.7rem] font-bold ${chanceMeta[a.chance].className}`}>{chanceMeta[a.chance].short}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}

/** Настроение дней — только тизеры, без раскрытия плана. */
function DaysMood() {
  return (
    <section className="mt-6 px-4">
      <h2 className="text-[1.3rem] leading-tight">🗓️ {days.length} {plural(days.length, 'день', 'дня', 'дней')} — {days.length} настроений</h2>
      <p className="mb-2 text-sm text-soft">Подсказки с дверок. План по часам откроется в календаре в свой день.</p>
      <ol className="space-y-2">
        {days.map((d) => {
          const m = moodMeta[d.mood];
          return (
            <li key={d.date} className="flex items-center gap-3 rounded-2xl px-3 py-2.5" style={{ background: m.bg, color: m.fg }}>
              <div className="w-9 shrink-0 text-center leading-none">
                <div className="font-display text-xl">{dayOfMonth(d.date)}</div>
                <div className="text-[0.7rem] font-bold uppercase opacity-85">{weekdayShort(d.date)}</div>
              </div>
              <span className="text-2xl leading-none">{specialDay(d.date) ? '🌕' : d.emoji}</span>
              <p className="min-w-0 flex-1 text-[0.95rem] font-semibold leading-snug">{d.doorTeaser}</p>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

export default function Ahead() {
  useStoreVersion();
  const all = aheadPlaces();
  const planned = tripProgress().total; // столько же, сколько в «Посетили N из M» на главной
  const hl = highlights();
  const animalsN = tripAnimals().length;
  const used = new Set<string>();
  const themed = THEMES.map((t) => {
    const list = all.filter((p) => t.cats.includes(p.category) && !used.has(p.id));
    list.forEach((p) => used.add(p.id));
    return { t, list };
  });
  return (
    <div className="pb-8">
      <PageHeader title="Что нас ждёт" subtitle="Места, звери и настроение поездки" back="/" />

      <div className="grid grid-cols-3 gap-2 px-4">
        {([['📍', planned, plural(planned, 'место', 'места', 'мест')], ['🐾', animalsN, plural(animalsN, 'зверушка', 'зверушки', 'зверушек')], ['☀️', days.length, plural(days.length, 'день', 'дня', 'дней')]] as const).map(([e, n, l]) => (
          <div key={l} className="card p-3 text-center">
            <div className="text-2xl">{e}</div>
            <div className="text-xl font-extrabold">{n}</div>
            <div className="text-sm leading-tight text-soft">{l}</div>
          </div>
        ))}
      </div>

      <section className="mt-5">
        <h2 className="mb-2 px-4 text-[1.3rem]">✨ Главное</h2>
        <div className="flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none]">
          {hl.map((p) => <HighlightCard key={p.id} p={p} wide />)}
        </div>
      </section>

      <AnimalsStrip />

      {themed.map(({ t, list }) => <ThemeBlock key={t.title} t={t} list={list} />)}

      <DaysMood />

      <div className="mt-6 flex justify-center px-4">
        <Link to="/map" className="btn"><MapIcon size={18} /> Все места на карте</Link>
      </div>
    </div>
  );
}
