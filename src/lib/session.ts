import { useEffect, useState } from 'react';

/** useState, который помнит значение до закрытия вкладки: фильтры не сбрасываются после «Назад» из карточки. */
export function useSession<T>(key: string, initial: T) {
  const k = `sl-s-${key}`;
  const [v, setV] = useState<T>(() => {
    try { const s = sessionStorage.getItem(k); return s === null ? initial : (JSON.parse(s) as T); } catch { return initial; }
  });
  useEffect(() => { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch { /* приватный режим */ } }, [k, v]);
  return [v, setV] as const;
}
