import { lazy } from 'react';
import { SafeSuspense } from '../components/Boundary';
import { PageHeader } from '../components/ui';

const MapView = lazy(() => import('../components/map/MapView'));

export default function MapScreen() {
  return (
    <SafeSuspense fallback={<PageHeader title="Карта" subtitle="Загружаем…" />}>
      <MapView />
    </SafeSuspense>
  );
}
