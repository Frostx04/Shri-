import { Link, Route, Routes } from 'react-router-dom';
import { CalendarCheck, ShieldAlert, Siren, MessageSquareText, Settings as SettingsIcon, Camera, ChevronRight, RefreshCw } from 'lucide-react';
import { PageHeader } from '../components/ui';
import Messages from './more/Messages';
import Settings from './more/Settings';
import Bookings from './more/Bookings';
import Credits from './more/Credits';
import Safety from './more/Safety';
import Emergency from './more/Emergency';

const items = [
  { to: 'bookings', label: 'Брони', icon: CalendarCheck, hint: 'кому и когда писать' },
  { to: 'safety', label: 'Правила и безопасность', icon: ShieldAlert, hint: 'океан, бешенство, куда не ехать' },
  { to: 'emergency', label: 'Экстренное', icon: Siren, hint: 'номера и больницы' },
  { to: 'messages', label: 'Сообщения', icon: MessageSquareText, hint: 'все шаблоны' },
  { to: 'settings', label: 'Настройки', icon: SettingsIcon, hint: 'курс, синхронизация, экспорт' },
  { to: 'credits', label: 'Авторы фото', icon: Camera, hint: 'лицензии' },
];

export const moreRoutes: { path: string; element: React.ReactNode }[] = [
  { path: 'messages', element: <Messages /> },
  { path: 'settings', element: <Settings /> },
  { path: 'bookings', element: <Bookings /> },
  { path: 'credits', element: <Credits /> },
  { path: 'safety', element: <Safety /> },
  { path: 'emergency', element: <Emergency /> },
];

/** Принудительное обновление: сбросить сохранённую копию приложения (прогресс, фото и карта остаются) и перезагрузить. */
async function forceUpdate() {
  try {
    const regs = (await navigator.serviceWorker?.getRegistrations()) ?? [];
    await Promise.all(regs.map((r) => r.unregister()));
    if ('caches' in window) for (const k of await caches.keys()) if (k !== 'photos' && k !== 'osm-tiles') await caches.delete(k);
  } catch { /* перезагрузим в любом случае */ }
  location.replace(location.pathname + '?u=' + Date.now() + location.hash);
}

function Menu() {
  return (
    <div>
      <PageHeader title="Ещё" />
      <ul className="card mx-4 divide-y divide-[var(--line)] overflow-hidden">
        {items.map(({ to, label, icon: Icon, hint }) => (
          <li key={to}>
            <Link to={to} className="flex min-h-16 items-center gap-3 px-4 py-2.5 active:bg-surface-2">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-[var(--accent)]/12 text-accent"><Icon size={22} /></span>
              <span className="flex-1"><span className="block font-bold">{label}</span><span className="text-sm text-soft">{hint}</span></span>
              <ChevronRight size={20} className="text-soft" />
            </Link>
          </li>
        ))}
      </ul>
      <div className="mx-4 mt-4"><button className="btn w-full" onClick={forceUpdate}><RefreshCw size={18} /> Обновить приложение</button></div>
      <p className="mt-2 text-center text-sm text-soft">Версия от {new Date(__BUILD_TIME__).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })} · обновляется сама</p>
    </div>
  );
}

export default function More() {
  return (
    <Routes>
      <Route index element={<Menu />} />
      {moreRoutes.map((r) => <Route key={r.path} path={r.path} element={r.element} />)}
      <Route path="*" element={<PageHeader back="/more" title="Скоро" subtitle="Этот раздел появится на следующих этапах" />} />
    </Routes>
  );
}
