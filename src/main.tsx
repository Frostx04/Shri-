import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import './index.css';
import App from './App';
import { SettingsProvider } from './lib/settings';
import { loadStore } from './lib/store';
import { migrateTiles } from './lib/offline';
import { registerSW } from 'virtual:pwa-register';

/** Новая версия готова: перезагружаемся, но не посреди набора текста. */
function reloadWhenIdle() {
  const el = document.activeElement;
  const typing = (el instanceof HTMLTextAreaElement || (el instanceof HTMLInputElement && !['checkbox', 'file'].includes(el.type))) && !!el.value;
  const busy = document.querySelector('[role=dialog],[data-busy]');
  if (typing || busy) setTimeout(reloadWhenIdle, 3000);
  else location.reload();
}

// Большое фото не скачано, а сети нет — показываем превью, оно всегда в телефоне.
addEventListener('error', (e) => {
  const img = e.target;
  if (img instanceof HTMLImageElement && img.dataset.thumb) { const t = img.dataset.thumb; delete img.dataset.thumb; img.src = t; }
}, true);

migrateTiles().catch(() => {});

if ('serviceWorker' in navigator) {
  let had = !!navigator.serviceWorker.controller, planned = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (had && !planned) { planned = true; reloadWhenIdle(); }
    had = true;
  });
}

const skipSheetEntry = () => { if (history.state?.sheet && !document.querySelector('[role=dialog]')) history.back(); };
addEventListener('popstate', skipSheetEntry);
skipSheetEntry();

// Обновления приходят сами: новая версия ставится в фоне и страница перезагружается.
// Проверяем при каждом возвращении в приложение и раз в час.
registerSW({
  immediate: true,
  onNeedReload: () => {}, // перезагружаем сами по controllerchange
  onOfflineReady: () => dispatchEvent(new Event('sl-offline-ready')),
  onRegisteredSW(_url, r) {
    if (!r) return;
    const check = () => { if (navigator.onLine) r.update().catch(() => {}); };
    setInterval(check, 60 * 60 * 1000);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') check(); });
  },
});

loadStore().then(() =>
  createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HashRouter>
      <SettingsProvider>
        <App />
      </SettingsProvider>
    </HashRouter>
  </StrictMode>,
  ),
);
