import type { Place, Photo } from '../data/schema';
import { categoryMeta } from '../lib/meta';
import { dishesOf, places } from '../lib/data';

const base = import.meta.env.BASE_URL;
export const photoUrl = (src: string) => (/^(https?:|blob:|data:)/.test(src) ? src : base + src.replace(/^\//, ''));

/** Заглушка без фото: эмодзи на фоне цвета категории. */
export function Placeholder({ place, size = 'md' }: { place: Pick<Place, 'emoji' | 'category'>; size?: 'sm' | 'md' | 'lg' }) {
  const c = categoryMeta[place.category].color;
  const font = size === 'sm' ? 'text-3xl' : size === 'md' ? 'text-5xl' : 'text-7xl';
  return (
    <div
      className={`grid h-full w-full place-items-center ${font}`}
      style={{ background: `radial-gradient(circle at 30% 25%, ${c}55, transparent 60%), linear-gradient(140deg, ${c}33, ${c}88)` }}
      aria-hidden
    >
      <span className="drop-shadow-sm">{place.emoji ?? categoryMeta[place.category].emoji}</span>
    </div>
  );
}

let cache: Map<string, Photo> | null = null;
/** Обложка кафе — блюдо оттуда; у разных кафе по возможности разные снимки. */
function covers() {
  if (cache) return cache;
  cache = new Map();
  const used = new Set<string>();
  for (const p of places) {
    if (p.category !== 'food' || p.avoid || p.photos.length) continue;
    const ds = dishesOf(p).filter((d) => d.photos.length);
    const all = [...ds.map((d) => d.photos[0]), ...ds.flatMap((d) => d.photos.slice(1))];
    const ph = all.find((x) => !used.has(x.src)) ?? all[0];
    if (ph) { used.add(ph.src); cache.set(p.id, ph); }
  }
  return cache;
}

export function PlaceThumb({ place, extra, className = '' }: { place: Place; extra?: Photo[]; className?: string }) {
  // У кафе без своих фото показываем блюдо, которое там подают.
  const photo = place.photos[0] ?? extra?.[0] ?? covers().get(place.id);
  return (
    <div className={`overflow-hidden ${className}`}>
      {photo ? (
        <img src={photoUrl(photo.thumb ?? photo.src)} alt="" loading="lazy" className="h-full w-full object-cover" />
      ) : (
        <Placeholder place={place} size="sm" />
      )}
    </div>
  );
}
