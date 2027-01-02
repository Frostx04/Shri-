import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import type { Place, Category, Tier } from '../data/schema';
import { places, daysForPlace, hotel, info, dishesOf } from '../lib/data';
import { categoryMeta, tierMeta, stomachMeta } from '../lib/meta';
import { useSession } from '../lib/session';
import { haversineKm } from '../lib/geo';
import { formatShort } from '../lib/time';
import { formatSum, lkrToUzs, medianLkr } from '../lib/money';
import { PageHeader, NothingFound } from '../components/ui';
import { PlaceThumb } from '../components/PlaceVisual';
import { TierBadge, StomachBadge } from '../components/Badges';
import FoodView from './FoodView';
import CountryView from './CountryView';

type Sort = 'day' | 'tier' | 'distance';

export function distanceFromHotel(p: Place): number {
  if (p.distanceKm != null) return p.distanceKm;
  if (p.coords && hotel.coords) return haversineKm(hotel.coords, p.coords) * 1.3; // дорога ~ +30% к прямой
  return Infinity;
}

/** Сравнение по расстоянию: места без точки — в конец (Infinity − Infinity дал бы NaN и сломал сортировку). */
export function byDistance(a: Place, b: Place): number {
  const x = distanceFromHotel(a), y = distanceFromHotel(b);
  return x === y ? 0 : x - y;
}

function firstDay(p: Place) {
  return daysForPlace.get(p.id)?.[0] ?? '9999';
}

/** Метка «топ / хорошо» — только для мест, которые выбирают: не для больниц, отеля и «не идём». */
export const hasTier = (p: Place) => !p.avoid && !['medical', 'airport', 'hotel'].includes(p.category);

export function PlaceRow({ p, right }: { p: Place; right?: React.ReactNode }) {
  const d = daysForPlace.get(p.id);
  const dist = distanceFromHotel(p);
  const median = p.category === 'food' && !p.avoid ? medianLkr(p.menu ?? []) : null;
  const dishSum = median && formatSum(lkrToUzs(median, info.trip.uzsPerLkr));
  return (
    <Link to={`/place/${p.id}`} className={`card flex gap-3 p-2.5 active:scale-[0.99] transition-transform ${p.avoid ? 'border-[#e05a5a]' : ''}`}>
      <PlaceThumb place={p} className="h-20 w-20 shrink-0 rounded-[14px]" />
      <div className="min-w-0 flex-1 py-0.5">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-sans text-[1rem] font-bold leading-snug">{p.name}</h3>
          {right}
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[0.8rem]">
          {hasTier(p) && <TierBadge tier={p.tier} />}
          {p.stomach && p.category === 'food' && <span title={stomachMeta[p.stomach].label}>{stomachMeta[p.stomach].emoji}</span>}
          {d && <span className="chip bg-[var(--accent)]/15 text-accent">📅 {d.map(formatShort).join(', ')}</span>}
        </div>
        <div className="mt-1 flex flex-wrap gap-x-3 text-[0.82rem] text-soft">
          {p.category === 'food' && !p.avoid && dishesOf(p).length > 0 && <span className="w-full truncate">{dishesOf(p).slice(0, 3).map((x) => x.name).join(' · ')}</span>}
          {dishSum && <span className="w-full font-semibold text-accent">📋 Блюдо в среднем {dishSum}</span>}
          {isFinite(dist) && p.id !== 'hotel' && <span>{dist < 10 ? dist.toFixed(1).replace('.', ',') : Math.round(dist)} км</span>}
        </div>
      </div>
    </Link>
  );
}

const cats = Object.keys(categoryMeta) as Category[];

export default function Places() {
  const [sp, setSp] = useSearchParams();
  const view = (sp.get('view') ?? 'trip') as 'trip' | 'food' | 'country';
  const [q, setQ] = useSession('q', '');
  const [cat, setCat] = useSession<Category | null>('cat', null);
  const [tier, setTier] = useSession<Tier | null>('tier', null);
  const [sort, setSort] = useSession<Sort>('sort', 'day');

  const list = useMemo(() => {
    const ql = q.trim().toLowerCase();
    let l = places.filter((p) => p.region === 'Мирисса' && p.category !== 'food' || p.inPlan || p.category === 'yoga');
    if (cat) l = l.filter((p) => p.category === cat);
    if (tier) l = l.filter((p) => p.tier === tier);
    if (ql) l = l.filter((p) => [p.name, p.nameLocal, p.region, p.cuisine, categoryMeta[p.category].label, ...p.why].join(' ').toLowerCase().includes(ql));
    const cmp: Record<Sort, (a: Place, b: Place) => number> = {
      day: (a, b) => firstDay(a).localeCompare(firstDay(b)) || tierMeta[a.tier].order - tierMeta[b.tier].order,
      tier: (a, b) => tierMeta[a.tier].order - tierMeta[b.tier].order || byDistance(a, b),
      distance: (a, b) => byDistance(a, b),
    };
    return [...l].sort(cmp[sort]);
  }, [q, cat, tier, sort]);

  const avoid = list.filter((p) => p.avoid);
  const normal = list.filter((p) => !p.avoid);

  return (
    <div>
      <PageHeader title={view === 'food' ? 'Еда' : view === 'country' ? 'Вся Шри-Ланка' : 'Места'} />
      <div className="sticky top-0 z-10 space-y-2 bg-[var(--bg)]/95 px-4 pb-2 pt-1 backdrop-blur">
        <div className="grid grid-cols-3 gap-1 rounded-2xl bg-surface-2 p-1 text-sm font-bold">
          {([['trip', '🌴 Поездка'], ['food', '🍽️ Еда'], ['country', '🇱🇰 Страна']] as const).map(([v, l]) => (
            <button key={v} onClick={() => setSp(v === 'trip' ? {} : { view: v }, { replace: true })}
              className={`min-h-11 rounded-xl ${view === v ? 'bg-accent text-[var(--on-accent)]' : 'text-soft'}`}>{l}</button>
          ))}
        </div>
        <label className="flex items-center gap-2 rounded-2xl border border-line bg-surface px-3">
          <Search size={18} className="text-soft" aria-hidden />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={{ trip: 'Черепахи, пляж, Галле…', food: 'Пицца, роти, Mila…', country: 'Сигирия, Элла, слоны…' }[view]}
            className="min-h-11 w-full bg-transparent outline-none" aria-label="Поиск мест" />
          {q && <button onClick={() => setQ('')} aria-label="Очистить" className="-mr-2 grid h-11 w-11 shrink-0 place-items-center"><X size={18} /></button>}
        </label>
      </div>
      {view === 'trip' && <div className="space-y-2 px-4 pt-1">
        <div className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 [mask-image:linear-gradient(90deg,#000_88%,transparent)] [scrollbar-width:none]">
          {cats.filter((c) => places.some((p) => p.category === c)).map((c) => (
            <button key={c} onClick={() => setCat(cat === c ? null : c)}
              className="chip min-h-11" aria-pressed={cat === c}
              style={cat === c ? { background: categoryMeta[c].color, color: '#fff' } : undefined}>
              {categoryMeta[c].emoji} {categoryMeta[c].label}
            </button>
          ))}
        </div>
        <div className="flex items-center justify-between gap-2 text-sm">
          <div className="flex min-w-0 gap-1 overflow-x-auto [mask-image:linear-gradient(90deg,#000_85%,transparent)] pr-4 [scrollbar-width:none]">
            {(Object.keys(tierMeta) as Tier[]).map((t) => (
              <button key={t} onClick={() => setTier(tier === t ? null : t)} aria-pressed={tier === t}
                className={`chip min-h-11 ${tier === t ? tierMeta[t].className + ' border-current' : ''}`}>{tierMeta[t].label}</button>
            ))}
          </div>
          <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label="Сортировка"
            className="min-h-11 w-[7.2rem] shrink-0 rounded-xl border border-line bg-surface px-1.5 font-semibold">
            <option value="day">По дням</option>
            <option value="tier">Топ сначала</option>
            <option value="distance">Ближе</option>
          </select>
        </div>
      </div>}
      {view === 'food' && <FoodView q={q} clearQ={() => setQ('')} />}
      {view === 'country' && <CountryView q={q} clearQ={() => setQ('')} />}
      {view === 'trip' && <>
      {cat === 'yoga' && !!info.yogaTips?.length && (
        <section className="mx-4 mt-2 rounded-2xl border border-[#7a6cc4]/40 bg-[#7a6cc4]/10 p-3 text-sm">
          <h2 className="mb-1 text-lg">🧘 Советы по йоге</h2>
          <ul className="list-disc space-y-1 pl-5">{info.yogaTips.map((t) => <li key={t}>{t}</li>)}</ul>
        </section>
      )}
      <ul className="space-y-2.5 px-4 pt-2">
        {normal.map((p) => <li key={p.id}><PlaceRow p={p} /></li>)}
      </ul>
      {avoid.length > 0 && (
        <section className="mx-4 mt-6 rounded-[18px] border-2 border-[#e05a5a] bg-[#e05a5a]/8 p-3">
          <h2 className="mb-2 text-lg text-[#c23a3a] dark:text-[#ff9a9a]">⛔ Не идём</h2>
          <ul className="space-y-2">
            {avoid.map((p) => (
              <li key={p.id}><PlaceRow p={p} right={<StomachBadge stomach="avoid" />} /></li>
            ))}
          </ul>
        </section>
      )}
      {list.length === 0 && <NothingFound onReset={() => { setQ(''); setCat(null); setTier(null); }} />}
      </>}
    </div>
  );
}
