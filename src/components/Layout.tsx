import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { CalendarHeart, Sun, Map, MapPin, Menu, PawPrint } from 'lucide-react';
import { useEffect } from 'react';
import { useSettings } from '../lib/settings';
import { saveFailed, useStoreVersion } from '../lib/store';
import { formatDayRu } from '../lib/time';
import { Boundary } from './Boundary';
import { OfflineBanner } from './OfflineBanner';

const left = [
  { to: '/', label: 'Календарь', icon: CalendarHeart, end: true },
  { to: '/today', label: 'Сегодня', icon: Sun },
  { to: '/map', label: 'Карта', icon: Map },
];
const right = [
  { to: '/places', label: 'Места', icon: MapPin },
  { to: '/more', label: 'Ещё', icon: Menu },
];

function Tab({ to, label, icon: Icon, end }: (typeof left)[number]) {
  return (
    <li className="min-w-0 flex-1">
      <NavLink to={to} end={end}
        className={({ isActive }) => `flex min-h-[60px] flex-col items-center justify-center gap-0.5 text-[10.5px] font-semibold tracking-tight transition-colors ${isActive ? 'text-accent' : 'text-soft'}`}>
        {({ isActive }) => (<><Icon size={23} strokeWidth={isActive ? 2.4 : 1.8} aria-hidden /><span className="max-w-full truncate">{label}</span></>)}
      </NavLink>
    </li>
  );
}

export default function Layout() {
  const { pathname } = useLocation();
  const { settings, update } = useSettings();
  useStoreVersion();
  useEffect(() => {
    if (!pathname.startsWith('/map')) window.scrollTo(0, 0);
  }, [pathname]);
  const onAnimals = pathname.startsWith('/animals');
  return (
    <div className="mx-auto flex min-h-dvh max-w-xl flex-col">
      <OfflineBanner />
      {saveFailed() && <p className="bg-[#c23a3a] px-3 py-1.5 text-center text-sm font-semibold text-white" role="alert">Отметки не сохраняются: в телефоне мало места</p>}
      {settings.devDate && (
        <button onClick={() => update({ devDate: null })} className="safe-top-tight min-h-11 bg-[#fff3c4] px-3 text-sm font-semibold text-[#6b4d00]">
          Показываем {formatDayRu(settings.devDate)} · вернуть настоящую дату
        </button>
      )}
      <main className="flex-1 pb-28">
        <Boundary key={pathname}><Outlet /></Boundary>
      </main>
      <nav aria-label="Основная навигация" className="safe-bottom fixed inset-x-0 bottom-0 z-[1000] border-t border-line bg-[var(--surface)] shadow-[0_-4px_16px_rgba(0,0,0,.08)]">
        <ul className="mx-auto flex max-w-xl items-stretch">
          {left.map((t) => <Tab key={t.to} {...t} />)}
          <li className="relative w-[62px] shrink-0">
            <NavLink to="/animals" aria-label="Зверушки"
              className={`paw-btn absolute left-1/2 top-0 grid h-[3.4rem] w-[3.4rem] -translate-x-1/2 -translate-y-[42%] place-items-center rounded-full text-white transition-transform active:scale-95 ${onAnimals ? 'bg-[var(--color-jungle)]' : 'bg-[var(--color-coral)]'}`}>
              <PawPrint size={27} strokeWidth={2.2} aria-hidden />
            </NavLink>
            <span className={`absolute inset-x-0 bottom-[0.55rem] text-center text-[10.5px] font-semibold tracking-tight ${onAnimals ? 'text-[var(--color-jungle)]' : 'text-soft'}`}>Зверушки</span>
          </li>
          {right.map((t) => <Tab key={t.to} {...t} />)}
        </ul>
      </nav>
    </div>
  );
}
