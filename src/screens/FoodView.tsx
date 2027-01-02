import { lazy, useMemo, useState } from 'react';
import { SafeSuspense } from '../components/Boundary';
import { Map as MapIcon, List, ExternalLink } from 'lucide-react';
import { gmapsSearch } from '../lib/links';

const FoodMap = lazy(() => import('../components/map/FoodMap'));
import { places, dishesOf } from '../lib/data';
import { DishesView } from '../components/Dishes';
import { openNow } from '../lib/hours';
import { useSession } from '../lib/session';
import { useToday } from '../lib/settings';
import { NothingFound } from '../components/ui';
import { PlaceRow, byDistance } from './Places';
import { tierMeta } from '../lib/meta';
import { StomachBadge } from '../components/Badges';

/** Раздел «Еда»: кафе и каталог блюд. */
export default function FoodView({ q, clearQ }: { q: string; clearQ: () => void }) {
  const [tab, setTab] = useState<'cafes' | 'dishes'>(() => { try { return (localStorage.getItem('sl-foodtab') as 'cafes' | 'dishes') || 'cafes'; } catch { return 'cafes'; } });
  const pick = (t: 'cafes' | 'dishes') => { setTab(t); try { localStorage.setItem('sl-foodtab', t); } catch { /* */ } };
  return (
    <>
      <div className="mx-4 mb-2 mt-1 grid grid-cols-2 gap-1 rounded-2xl bg-surface-2 p-1 font-bold" role="tablist" aria-label="Кафе или блюда">
        {([['cafes', '☕ Кафе'], ['dishes', '🍛 Блюда']] as const).map(([t, l]) => (
          <button key={t} role="tab" aria-selected={tab === t} onClick={() => pick(t)} className={`min-h-11 rounded-xl ${tab === t ? 'bg-accent text-[var(--on-accent)]' : 'text-soft'}`}>{l}</button>
        ))}
      </div>
      {tab === 'cafes' ? <CafesView q={q} clearQ={clearQ} /> : <DishesView q={q} clearQ={clearQ} />}
    </>
  );
}

function CafesView({ q, clearQ }: { q: string; clearQ: () => void }) {
  const food = places.filter((p) => p.category === 'food');
  const areas = [...new Set(food.map((p) => p.area ?? p.region))];
  const cuisines = [...new Set(food.flatMap((p) => (p.cuisine ?? '').split(',').map((c) => c.trim())).filter((c) => c && c !== '—'))].sort();
  const [area, setArea] = useSession('area', '');
  const [cuisine, setCuisine] = useSession('cuisine', '');
  const [soft, setSoft] = useSession('soft', false);
  const [open, setOpen] = useSession('open', false);
  const [euro, setEuro] = useSession('euro', false);
  const [withMenu, setWithMenu] = useSession('withMenu', false);
  const [mode, setMode] = useState<'map' | 'list'>(() => { try { return (localStorage.getItem('sl-foodmode2') as 'map' | 'list') || 'list'; } catch { return 'list'; } });
  const setModeSaved = (m: 'map' | 'list') => { setMode(m); try { localStorage.setItem('sl-foodmode2', m); } catch { /* */ } };
  const { weekday, minutes } = useToday();

  const list = useMemo(() => {
    const ql = q.trim().toLowerCase();
    return food.filter((p) => {
      if (area && (p.area ?? p.region) !== area) return false;
      if (cuisine && !(p.cuisine ?? '').includes(cuisine)) return false;
      if (euro && !/европейская|итальянская/.test(p.cuisine ?? '')) return false;
      if (withMenu && !p.menu?.length) return false;
      if (soft && p.stomach !== 'ok') return false;
      if (open && openNow(p.hours, weekday, minutes) !== true) return false;
      if (ql && ![p.name, p.cuisine, p.area, ...(p.order ?? []), ...dishesOf(p).map((d) => d.name + ' ' + d.nameLocal), ...(p.menu ?? []).map((m) => m.name + ' ' + (m.nameRu ?? ''))].join(' ').toLowerCase().includes(ql)) return false;
      return true;
    }).sort((a, b) => Number(!!a.avoid) - Number(!!b.avoid) || Number(b.inPlan) - Number(a.inPlan) || tierMeta[a.tier].order - tierMeta[b.tier].order || Number(!!b.menu?.length) - Number(!!a.menu?.length) || byDistance(a, b));
  }, [food, area, cuisine, soft, euro, withMenu, open, q, weekday, minutes]);

  const good = list.filter((p) => !p.avoid), bad = list.filter((p) => p.avoid);
  return (
    <div>
      <div className="space-y-2 px-4 pt-1">
        <div className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pr-8 [mask-image:linear-gradient(90deg,#000_88%,transparent)] [scrollbar-width:none]">
          <button onClick={() => setEuro(!euro)} aria-pressed={euro} className={`chip min-h-11 ${euro ? 'bg-[var(--color-coral)] text-white' : ''}`}>🍝 Европейская</button>
          <button onClick={() => setWithMenu(!withMenu)} aria-pressed={withMenu} className={`chip min-h-11 ${withMenu ? 'bg-[var(--accent)] text-[var(--on-accent)]' : ''}`}>📋 С меню</button>
          <button onClick={() => setSoft(!soft)} aria-pressed={soft} className={`chip min-h-11 ${soft ? 'bg-[var(--color-jungle)] text-white' : ''}`}>🟢 Мягко</button>
          <button onClick={() => setOpen(!open)} aria-pressed={open} className={`chip min-h-11 ${open ? 'bg-[var(--accent)] text-[var(--on-accent)]' : ''}`}>🕐 Открыто</button>
        </div>
        <div className="flex gap-2">
          <select value={area} onChange={(e) => setArea(e.target.value)} aria-label="Район" className="min-h-11 min-w-0 flex-1 rounded-xl border border-line bg-surface px-1.5 text-[0.9rem] font-semibold">
            <option value="">Район</option>
            {areas.map((a) => <option key={a} value={a}>{a}</option>)}
          </select>
          <select value={cuisine} onChange={(e) => setCuisine(e.target.value)} aria-label="Кухня" className="min-h-11 min-w-0 flex-1 rounded-xl border border-line bg-surface px-1.5 text-[0.9rem] font-semibold">
            <option value="">Кухня</option>
            {cuisines.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <div className="grid shrink-0 grid-cols-2 rounded-xl bg-surface-2 p-0.5" role="tablist" aria-label="Вид">
            <button role="tab" aria-label="Список" aria-selected={mode === 'list'} onClick={() => setModeSaved('list')} className={`grid min-h-10 w-11 place-items-center rounded-lg ${mode === 'list' ? 'bg-accent text-[var(--on-accent)]' : 'text-soft'}`}><List size={19} /></button>
            <button role="tab" aria-label="Карта" aria-selected={mode === 'map'} onClick={() => setModeSaved('map')} className={`grid min-h-10 w-11 place-items-center rounded-lg ${mode === 'map' ? 'bg-accent text-[var(--on-accent)]' : 'text-soft'}`}><MapIcon size={19} /></button>
          </div>
        </div>
        {open && <p className="text-xs text-soft">Показаны только кафе с известными часами работы — у многих часы ещё не заполнены.</p>}
      </div>
      {mode === 'map' && (
        <div className="mt-3 border-y border-line">
          <SafeSuspense fallback={<div className="h-[52dvh] animate-pulse bg-surface-2" />}><FoodMap list={list} /></SafeSuspense>
        </div>
      )}
      {mode === 'map' && list.some((p) => !p.coords && !p.avoid) && (
        <section className="px-4 pt-3">
          <h3 className="mb-1.5 font-sans text-sm font-bold text-soft">Пока без точки на карте — открыть в Google Maps:</h3>
          <div className="flex flex-wrap gap-1.5">
            {list.filter((p) => !p.coords && !p.avoid).map((p) => (
              <a key={p.id} href={gmapsSearch(p.gmapsQuery)} target="_blank" rel="noreferrer" className="chip min-h-11"><ExternalLink size={13} /> {p.name.split(/[:—]/)[0].trim()}</a>
            ))}
          </div>
        </section>
      )}
      {mode === 'map' && <h2 className="px-4 pt-4 text-lg">Те же места списком</h2>}
      <ul className="space-y-2.5 px-4 pt-3">
        {good.map((p) => (
          <li key={p.id}>
            <PlaceRow p={p} />
          </li>
        ))}
      </ul>
      {good.length === 0 && <NothingFound onReset={() => { clearQ(); setArea(''); setCuisine(''); setSoft(false); setOpen(false); setEuro(false); setWithMenu(false); }} />}
      {bad.length > 0 && (
        <section className="mx-4 mt-6 rounded-[18px] border-2 border-[#e05a5a] bg-[#e05a5a]/8 p-3">
          <h2 className="text-lg text-[#c23a3a] dark:text-[#ff9a9a]">⛔ Не идём</h2>
          <p className="mb-2 text-sm text-soft">Были жалобы на желудок или плохие отзывы.</p>
          <ul className="space-y-2">{bad.map((p) => <li key={p.id}><PlaceRow p={p} right={<StomachBadge stomach="avoid" />} /></li>)}</ul>
        </section>
      )}
    </div>
  );
}
