import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, ExternalLink, MapPin, Utensils } from 'lucide-react';
import type { Dish, MenuItem, Place } from '../data/schema';
import { dishById, dishes, dishesOf, info, places } from '../lib/data';
import { gmapsSearch } from '../lib/links';
import { formatSum, lkrToUzs } from '../lib/money';
import { formatShort } from '../lib/time';
import { useSession } from '../lib/session';
import { useToday } from '../lib/settings';
import { useValue, useStoreVersion, K, get, type DishTried } from '../lib/store';
import { photoUrl } from './PlaceVisual';
import { Sheet } from './Sheet';
import { StomachBadge } from './Badges';
import { NothingFound } from './ui';

const GROUPS: [Dish['group'], string][] = [
  ['cafe', '🍝 Европейское'], ['breakfast', '🍳 Ланкийский завтрак'], ['rice', '🍛 Рис и карри'], ['street', '🫓 Роти и улица'], ['sea', '🦐 Море'],
  ['sweet', '🍮 Сладкое'], ['drink', '🥥 Фрукты и напитки'],
];
const HEAT = ['не острое', 'чуть пряное', 'острое', 'очень острое'];

function DishPhoto({ d, n = 0, className = '' }: { d: Dish; n?: number; className?: string }) {
  const ph = d.photos[n % Math.max(1, d.photos.length)];
  return (
    <div className={`overflow-hidden ${className}`}>
      {ph ? <img src={photoUrl(ph.thumb ?? ph.src)} alt="" loading="lazy" className="h-full w-full object-cover" />
        : <div className="grid h-full w-full place-items-center bg-surface-2 text-5xl" aria-hidden>{d.emoji}</div>}
    </div>
  );
}

function DishCard({ d, onOpen }: { d: Dish; onOpen: () => void }) {
  const tried = !!get<DishTried>(K.dish(d.id));
  return (
    <button onClick={onOpen} className="card relative flex h-full w-full flex-col overflow-hidden text-left transition-transform active:scale-[0.98]">
      <DishPhoto d={d} className="aspect-[4/3] w-full shrink-0" />
      {tried && <span className="absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-full bg-[var(--color-jungle)] text-white" aria-label="Пробовали"><Check size={18} strokeWidth={3.5} /></span>}
      <span className="flex flex-1 flex-col p-2.5">
        <b className="leading-tight">{d.name}</b>
        <span className="mt-1 line-clamp-3 text-[0.82rem] leading-snug text-soft">{d.short}</span>
        {d.heat > 0 && <span className="mt-auto pt-1.5 text-xs font-semibold" aria-label={HEAT[d.heat]}>{'🌶️'.repeat(d.heat)} <span className="text-soft">{HEAT[d.heat]}</span></span>}
      </span>
    </button>
  );
}

function DishSheet({ d, onClose }: { d: Dish | null; onClose: () => void }) {
  return <Sheet open={!!d} onClose={onClose} label={d?.name ?? 'Блюдо'}>{d && <DishDetails d={d} />}</Sheet>;
}

function DishDetails({ d }: { d: Dish }) {
  const [tried, setTried] = useValue<DishTried>(K.dish(d.id));
  const { date } = useToday();
  const where = places.filter((p) => !p.avoid && p.dishes?.includes(d.id));
  return (
    <div className="space-y-3">
      <div className="-mx-4 -mt-2 flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none]">
        {d.photos.map((ph, i) => (
          <figure key={i} className="relative aspect-[4/3] max-h-[50dvh] w-full shrink-0 snap-center">
            <img data-thumb={ph.thumb && photoUrl(ph.thumb)} src={photoUrl(ph.src)} alt={d.name} className="h-full w-full object-cover" />
            <figcaption className="absolute bottom-0 right-0 max-w-[85%] truncate rounded-tl-lg bg-black/45 px-2 py-0.5 text-[0.65rem] text-white">{d.photos.length > 1 ? `${i + 1}/${d.photos.length} · ` : ''}© {ph.author} · {ph.license}</figcaption>
          </figure>
        ))}
      </div>
      <div>
        <h2 className="text-2xl">{d.emoji} {d.name}</h2>
        <p className="text-sm text-soft">В меню: <b>{d.nameLocal}</b></p>
      </div>
      <div className="flex flex-wrap gap-1.5">
        <span className="chip">{d.heat ? '🌶️'.repeat(d.heat) : '🙂'} {HEAT[d.heat]}</span>
        {d.stomach !== 'spicy' && <StomachBadge stomach={d.stomach} />}
      </div>
      <p className="text-lg leading-snug">{d.short}.</p>
      <div>
        <p className="mb-1.5 text-sm font-semibold text-soft">Что внутри</p>
        <ul className="flex flex-wrap gap-1.5">{d.inside.map((x) => <li key={x} className="rounded-xl bg-surface-2 px-2.5 py-1.5 text-sm">{x}</li>)}</ul>
      </div>
      <p className="rounded-2xl bg-[var(--accent)]/10 p-3">{d.tip}.</p>
      {where.length > 0 && (
        <div>
          <p className="mb-1.5 text-sm font-semibold text-soft">Где попробовать</p>
          <div className="flex flex-wrap gap-1.5">{where.map((p) => <Link key={p.id} to={`/place/${p.id}`} className="chip min-h-11"><MapPin size={14} /> {p.name.split(/[:—]/)[0].trim()}</Link>)}</div>
        </div>
      )}
      <button onClick={() => setTried(tried ? null : { at: date })} aria-pressed={!!tried}
        className={`flex w-full items-center gap-3 rounded-2xl p-3 text-left text-lg font-bold ${tried ? 'bg-[var(--color-jungle)] text-white' : 'bg-surface-2'}`}>
        <span className={`grid h-8 w-8 place-items-center rounded-lg border-2 ${tried ? 'pop border-white' : 'border-current opacity-60'}`}>{tried && <Check size={20} strokeWidth={3.5} />}</span>
        {tried ? 'Попробовали!' : 'Мы пробовали?'}
      </button>
    </div>
  );
}

/** Каталог блюд: фото, состав, острота, где попробовать. */
export function DishesView({ q, clearQ }: { q: string; clearQ: () => void }) {
  useStoreVersion();
  const [group, setGroup] = useSession<Dish['group'] | null>('dishgroup', null);
  const [mild, setMild] = useSession('mild', false);
  const [open, setOpen] = useState<Dish | null>(null);
  const list = useMemo(() => {
    const ql = q.trim().toLowerCase();
    return dishes.filter((d) => (!group || d.group === group) && (!mild || d.heat <= 1)
      && (!ql || [d.name, d.nameLocal, d.short, ...d.inside].join(' ').toLowerCase().includes(ql)));
  }, [q, group, mild]);
  const tried = dishes.filter((d) => get(K.dish(d.id))).length;
  return (
    <div className="px-4">
      <div className="-mx-4 flex gap-1.5 overflow-x-auto px-4 [scrollbar-width:none]">
        <button onClick={() => setMild(!mild)} aria-pressed={mild} className={`chip min-h-11 ${mild ? 'bg-[var(--color-jungle)] text-white' : ''}`}>🙂 Не острое</button>
        {GROUPS.map(([g, l]) => (
          <button key={g} onClick={() => setGroup(group === g ? null : g)} aria-pressed={group === g} className={`chip min-h-11 ${group === g ? 'bg-[var(--color-coral)] text-white' : ''}`}>{l}</button>
        ))}
      </div>
      <p className="py-2 text-sm text-soft">Пробовали {tried} из {dishes.length}. Фраза для официанта: <b>«Not spicy, no chili, please»</b></p>
      {GROUPS.map(([g, l]) => {
        const ds = list.filter((d) => d.group === g);
        return ds.length > 0 && (
          <section key={g} className="pb-5">
            <h2 className="mb-2 text-xl">{l}</h2>
            <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">{ds.map((d) => <li key={d.id}><DishCard d={d} onOpen={() => setOpen(d)} /></li>)}</ul>
          </section>
        );
      })}
      {list.length === 0 && <NothingFound onReset={() => { clearQ(); setGroup(null); setMild(false); }} />}
      <DishSheet d={open} onClose={() => setOpen(null)} />
    </div>
  );
}

function MenuRow({ m, n, onOpen }: { m: MenuItem; n: number; onOpen: (d: Dish) => void }) {
  const d = m.dish ? dishById.get(m.dish) : undefined;
  const body = (
    <>
      {m.photo ? <img src={photoUrl(m.photo.thumb ?? m.photo.src)} alt="" loading="lazy" className="h-14 w-14 shrink-0 rounded-xl object-cover" />
        : d?.photos[0] && !m.noPhoto
        ? <DishPhoto d={d} n={n} className="h-14 w-14 shrink-0 rounded-xl" />
        : <span className="grid h-14 w-14 shrink-0 place-items-center rounded-xl bg-surface-2 text-2xl" aria-hidden>🍽️</span>}
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-baseline justify-between gap-x-2">
          <b className="min-w-0 leading-tight [overflow-wrap:anywhere]">{m.nameRu ?? m.name}{m.stomach === 'spicy' && ' 🌶️'}</b>
          {m.priceLkr > 0 && <b className="ml-auto shrink-0 whitespace-nowrap">{formatSum(lkrToUzs(m.priceLkr, info.trip.uzsPerLkr))}</b>}
        </span>
        <span className="flex items-baseline justify-between gap-2 text-sm text-soft">
          <span className="min-w-0">{m.nameRu && m.name}</span>
          {m.priceLkr > 0 && <span className="shrink-0 whitespace-nowrap text-xs">{m.priceLkr.toLocaleString('ru-RU')} ₨</span>}
        </span>
        {m.note && <span className="mt-0.5 block text-sm leading-snug">{m.note}</span>}
      </span>
    </>
  );
  return d
    ? <button onClick={() => onOpen({ ...d, photos: m.photo ? [m.photo] : m.noPhoto ? [] : d.photos })} className="flex w-full items-start gap-3 p-2.5 text-left active:bg-surface-2">{body}</button>
    : <div className="flex items-start gap-3 p-2.5">{body}</div>;
}

/** Карточка кафе: что хвалят именно здесь, меню с ценами в сумах, блюда с картинками. */
export function PlaceDishes({ place }: { place: Place }) {
  useStoreVersion();
  const [open, setOpen] = useState<Dish | null>(null);
  const menu = place.menu ?? [];
  const inMenu = new Set(menu.map((m) => m.dish));
  const ds = dishesOf(place).filter((d) => !inMenu.has(d.id));
  if (!menu.length && !ds.length && !place.order?.length) return null;
  return (
    <section className="py-3">
      <h2 className="mb-2 flex items-center gap-2 px-4 text-[1.15rem]"><span className="text-accent"><Utensils size={20} /></span>Что заказать</h2>
      {!!place.order?.length && (
        <ul className="mb-3 space-y-1.5 px-4">
          {place.order.map((o) => <li key={o} className="flex gap-2 leading-snug"><span className="mt-[0.55em] h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent)]" />{o}</li>)}
        </ul>
      )}
      {menu.length > 0 && (
        <div className="px-4">
          <h3 className="mb-1.5 font-sans font-bold">Меню, цены в сумах</h3>
          <ul className="card divide-y divide-[var(--line)] overflow-hidden">{menu.map((m, i) => <li key={m.name}><MenuRow m={m} n={menu.slice(0, i).filter((x) => x.dish === m.dish).length} onOpen={setOpen} /></li>)}</ul>
          <p className="mt-1.5 text-sm text-soft">{place.menuNote}. Курс на {formatShort(info.trip.uzsRateAt)}: 1000 ₨ ≈ {formatSum(lkrToUzs(1000, info.trip.uzsPerLkr))}.</p>
          {place.menuUrl && <a className="btn mt-2 w-full" href={place.menuUrl} target="_blank" rel="noreferrer"><ExternalLink size={18} /> Полное меню кафе</a>}
        </div>
      )}
      {ds.length > 0 && (
        <>
          {menu.length > 0 && <h3 className="mb-1.5 mt-4 px-4 font-sans font-bold">Ещё здесь подают</h3>}
          <ul className="flex snap-x scroll-px-4 gap-2.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
            {ds.map((d) => <li key={d.id} className="w-40 shrink-0 snap-start"><DishCard d={d} onOpen={() => setOpen(d)} /></li>)}
          </ul>
        </>
      )}
      <div className="px-4 pt-3">
        <p className="mb-2 text-sm text-soft">На картинках примеры блюд. Как их подают именно здесь, видно по фото гостей в Google Maps.</p>
        <a className="btn w-full" href={gmapsSearch(place.gmapsQuery)} target="_blank" rel="noreferrer"><ExternalLink size={18} /> Фото еды из этого кафе</a>
      </div>
      <DishSheet d={open} onClose={() => setOpen(null)} />
    </section>
  );
}
