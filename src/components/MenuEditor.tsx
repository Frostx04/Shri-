import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { Place, MenuItem } from '../data/schema';
import { useValue, useStoreVersion, K, get, keys, set } from '../lib/store';
import { useToday } from '../lib/settings';
import { formatShort } from '../lib/time';

/** Свои записи меню: что понравилось — правится прямо с телефона и синхронизируется. */
export function PlaceMenuExtra({ place }: { place: Place }) {
  const [items, setItems] = useValue<MenuItem[]>(K.menu(place.id));
  const { date } = useToday();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [spicy, setSpicy] = useState(false);
  useStoreVersion();
  const old = Array.isArray(items) ? items : [];
  const list = [
    ...old.map((m, i) => ({ m, del: () => setItems(old.filter((_, k) => k !== i)) })),
    ...keys(K.menuItem(place.id, '')).sort().map((k) => ({ m: get<MenuItem>(k)!, del: () => set(k, null) })),
  ];
  const add = () => {
    if (!name.trim()) return;
    set(K.menuItem(place.id, Date.now().toString(36) + Math.random().toString(36).slice(2, 5)), { name: name.trim(), priceLkr: 0, stomach: spicy ? 'spicy' : 'ok', checkedAt: date } satisfies MenuItem);
    setName(''); setSpicy(false); setOpen(false);
  };
  return (
    <section className="px-4 py-2">
      {list.length > 0 && (
        <>
          <h3 className="mb-1.5 font-sans text-sm font-bold text-soft">Нам понравилось</h3>
          <ul className="card mb-2 divide-y divide-[var(--line)]">
            {list.map(({ m, del }, i) => (
              <li key={i} className="flex items-center gap-2 px-3 py-2">
                <span className="flex-1">{m.name}{m.stomach === 'spicy' && ' 🌶️'}</span>
                <span className="text-xs text-soft">{m.checkedAt ? formatShort(m.checkedAt) : ''}</span>
                <button onClick={del} aria-label={`Удалить ${m.name}`} className="grid h-10 w-10 place-items-center text-soft"><Trash2 size={18} /></button>
              </li>
            ))}
          </ul>
        </>
      )}
      {open ? (
        <div data-busy className="card space-y-2 p-3">
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Блюдо, напр. Chicken kottu" aria-label="Название блюда"
            className="min-h-11 w-full rounded-xl border border-line bg-surface-2 px-3" />
          <div className="flex gap-2">
            <label className="flex min-h-11 items-center gap-2 rounded-xl bg-surface-2 px-3"><input type="checkbox" checked={spicy} onChange={(e) => setSpicy(e.target.checked)} className="h-5 w-5" /> 🌶️ остро</label>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button className="btn" onClick={() => setOpen(false)}>Отмена</button>
            <button className="btn btn-primary" onClick={add}>Сохранить</button>
          </div>
        </div>
      ) : (
        <button className="btn w-full" onClick={() => setOpen(true)}><Plus size={18} /> Добавить любимое блюдо</button>
      )}
    </section>
  );
}
