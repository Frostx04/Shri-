import { Component, Suspense, type ReactNode } from 'react';
import { RefreshCw } from 'lucide-react';

/** Ошибка внутри не роняет всё приложение: показываем, что не загрузилось, и кнопку «Повторить». */
export class Boundary extends Component<{ children: ReactNode; what?: string }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(e: unknown) { console.warn(e); }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="m-4 rounded-2xl bg-surface-2 p-4 text-center" role="alert">
        <p className="font-bold">{this.props.what ?? 'Экран'} не загрузился</p>
        <p className="mb-3 mt-1 text-sm text-soft">Скорее всего, пропала сеть. Отметки и заметки на месте.</p>
        <button className="btn" onClick={() => { if (navigator.onLine || navigator.serviceWorker?.controller) location.reload(); else alert('Сети пока нет. Попробуйте, когда она появится'); }}><RefreshCw size={18} /> Повторить</button>
      </div>
    );
  }
}

/** Suspense для частей, которые грузятся отдельным файлом (карты). */
export function SafeSuspense({ children, fallback }: { children: ReactNode; fallback: ReactNode }) {
  return <Boundary what="Кусочек с картой"><Suspense fallback={fallback}>{children}</Suspense></Boundary>;
}
