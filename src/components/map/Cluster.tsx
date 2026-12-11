/** Группировка близких пинов: в Мириссе десятки мест в паре кварталов — без неё в пин не попасть пальцем. */
import type { ReactNode } from 'react';
import L from 'leaflet';
import * as MCG from 'react-leaflet-cluster';

// Библиотека отдаётся как CommonJS: в сборке default может оказаться обёрткой { default }.
type MCGType = typeof MCG.default;
const MarkerClusterGroup: MCGType = ((MCG as unknown as { default: MCGType & { default?: MCGType } }).default?.default ??
  (MCG as unknown as { default: MCGType }).default);
import 'leaflet.markercluster/dist/MarkerCluster.css';

const icon = (c: { getChildCount(): number }) => {
  const n = c.getChildCount();
  const s = n < 10 ? 38 : 44;
  return L.divIcon({
    className: '',
    iconSize: [s, s],
    html: `<div class="map-cluster" style="width:${s}px;height:${s}px">${n}</div>`,
  });
};

export function Cluster({ children, radius = 42 }: { children: ReactNode; radius?: number }) {
  return (
    <MarkerClusterGroup chunkedLoading maxClusterRadius={radius} disableClusteringAtZoom={16} showCoverageOnHover={false}
      spiderfyOnMaxZoom iconCreateFunction={icon}>
      {children}
    </MarkerClusterGroup>
  );
}
