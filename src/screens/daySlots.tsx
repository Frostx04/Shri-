import { lazy, useState } from 'react';
import { SafeSuspense } from '../components/Boundary';
import { ChevronUp, ChevronDown } from 'lucide-react';
import type { DayPlan } from '../data/schema';
import { dayRouteKey } from '../lib/routes';

const DayMap = lazy(() => import('../components/map/DayMap').then((m) => ({ default: m.DayMap })));

/** Карта дня сверху экрана (40% высоты), сворачивается. Тап по точке — скролл к шагу. */
export function DayMapSlot({ day, folded = false }: { day: DayPlan; folded?: boolean }) {
  const key = folded ? 'sl-todaymap' : 'sl-daymap';
  const [open, setOpen] = useState(() => { try { const v = localStorage.getItem(key); return v ? v === '1' : !folded; } catch { return !folded; } });
  const toggle = () => { setOpen(!open); try { localStorage.setItem(key, open ? '0' : '1'); } catch { /* */ } };
  const pick = (id: string) => {
    const i = day.steps.findIndex((s) => s.placeId === id);
    document.getElementById(`step-${i}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };
  return (
    <div className="relative flex flex-col border-b border-line">
      {open && (
        <SafeSuspense fallback={<div className="h-[40dvh] animate-pulse bg-surface-2" />}>
          <DayMap day={day} routeKey={dayRouteKey(day.date)} className="h-[40dvh] w-full" onPick={pick} />
        </SafeSuspense>
      )}
      <button onClick={toggle} className="relative z-[500] mx-auto -mb-4 mt-2 flex items-center min-h-11 gap-1 rounded-full border border-line bg-surface px-4 text-sm font-bold shadow"
        aria-expanded={open}>
        {open ? <><ChevronUp size={16} /> Свернуть карту</> : <><ChevronDown size={16} /> Карта дня</>}
      </button>
    </div>
  );
}
