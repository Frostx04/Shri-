import { lazy, useMemo, useState } from 'react';
import { SafeSuspense } from '../components/Boundary';
import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { places, info, itineraries, placeById } from '../lib/data';
import { formatDuration } from '../lib/time';
import { photoUrl } from '../components/PlaceVisual';
import { regionColor, tripTypeMeta } from '../lib/meta';
import { get, K, useStoreVersion } from '../lib/store';
import { PlaceRow, byDistance } from './Places';
import { NothingFound } from '../components/ui';
import { PlanButtons } from '../components/PlanButtons';

/** Обложка мини-маршрута — первое фото среди его мест. */
const itCover = (it: (typeof itineraries)[number]) => {
  for (const d of it.days) for (const st of d.steps) {
    const ph = st.placeId ? placeById.get(st.placeId)?.photos[0] : undefined;
    if (ph) return photoUrl(ph.thumb ?? ph.src);
  }
  return null;
};

const CountryMap = lazy(() => import('../components/map/CountryMap'));
/** Места из списка «Куда не едем»: в план не предлагаем. */
const NO_PLAN = new Set(['yala']);
type TT = keyof typeof tripTypeMeta;

export default function CountryView({ q, clearQ }: { q: string; clearQ: () => void }) {
  useStoreVersion();
  const [tt, setTt] = useState<TT | null>(null);
  const [wishOnly, setWishOnly] = useState(false);
  const country = useMemo(() => places.filter((p) => p.region !== 'Мирисса' && p.category !== 'food' && p.category !== 'medical'), []);
  const ql = q.trim().toLowerCase();
  const list = country.filter((p) =>
    (!tt || p.tripType === tt) && (!wishOnly || get(K.wish(p.id))) &&
    (!ql || [p.name, p.nameLocal, p.region, ...p.why].join(' ').toLowerCase().includes(ql)));
  const regions = info.regions.filter((r) => list.some((p) => p.region === r));

  return (
    <div>
      <SafeSuspense fallback={<div className="h-[48dvh] animate-pulse bg-surface-2" />}><CountryMap list={list} /></SafeSuspense>
      <div className="space-y-2 px-4 pt-3">
        <div className="-mx-4 flex gap-1.5 overflow-x-auto px-4 [scrollbar-width:none]">
          {(Object.keys(tripTypeMeta) as TT[]).filter((t) => country.some((p) => p.tripType === t)).map((t) => (
            <button key={t} onClick={() => setTt(tt === t ? null : t)} aria-pressed={tt === t} className={`chip min-h-11 ${tt === t ? 'bg-[var(--accent)] text-[var(--on-accent)]' : ''}`}>
              {tripTypeMeta[t].emoji} {tripTypeMeta[t].label}
            </button>
          ))}
          <button onClick={() => setWishOnly(!wishOnly)} aria-pressed={wishOnly} className={`chip min-h-11 ${wishOnly ? 'bg-[var(--color-coral)] text-white' : ''}`}><Heart size={14} /> На потом</button>
        </div>
      </div>

      {itineraries.length > 0 && !ql && (
        <section className="px-4 pt-4">
          <h2 className="mb-2 text-xl">🗺️ Мини-маршруты</h2>
          <div className="-mx-4 flex snap-x scroll-px-4 gap-2.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
            {itineraries.map((it) => (
              <Link key={it.id} to={`/itinerary/${it.id}`} className="card w-60 shrink-0 snap-start overflow-hidden">
                <div className="relative h-28 bg-surface-2">
                  {itCover(it) && <img src={itCover(it)!} alt="" loading="lazy" className="h-full w-full object-cover" />}
                  <span className="absolute left-2 top-2 grid h-10 w-10 place-items-center rounded-full bg-white/90 text-2xl shadow">{it.emoji}</span>
                </div>
                <div className="p-3">
                  <p className="font-bold leading-snug">{it.title}</p>
                  <p className="line-clamp-3 text-sm text-soft">{it.summary}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {regions.map((r) => (
        <section key={r} className="px-4 pt-5">
          <h2 className="mb-2 flex items-center gap-2 text-xl"><span className="h-3.5 w-3.5 rounded-full" style={{ background: regionColor(r, info.regions) }} />{r}</h2>
          <ul className="space-y-2.5">
            {list.filter((p) => p.region === r).sort(byDistance).map((p) => (
              <li key={p.id} className="space-y-1.5">
                <PlaceRow p={p} right={p.tripType ? <span className="shrink-0 text-sm" title={tripTypeMeta[p.tripType].label}>{tripTypeMeta[p.tripType].emoji}</span> : undefined} />
                <div className="flex items-center gap-2 pl-1">
                  {p.driveHours ? <span className="whitespace-nowrap text-sm text-soft">🚗 ~{formatDuration(Math.round(p.driveHours * 60))}</span> : null}
                  {!NO_PLAN.has(p.id) && <div className="ml-auto"><PlanButtons place={p} compact /></div>}
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {list.length === 0 && <NothingFound onReset={() => { clearQ(); setTt(null); setWishOnly(false); }} />}
    </div>
  );
}
