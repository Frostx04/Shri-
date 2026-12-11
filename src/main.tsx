import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import './index.css';
import App from './App';
import { SettingsProvider } from './lib/settings';
import { loadStore } from './lib/store';
import { registerSW } from 'virtual:pwa-register';

// Обновления приходят сами: новая версия ставится в фоне и страница перезагружается.
// Проверяем при каждом возвращении в приложение и раз в час.
registerSW({
  immediate: true,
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
