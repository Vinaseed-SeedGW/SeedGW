'use client';

import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { useEffect, useRef } from 'react';
import { MAP_GRID_DEGREES, type SummaryMapPoint } from '@seedgw/contracts/check-in-summary';
import { formatNumber } from '@seedgw/contracts/format';
import type { MapTiles } from '../day-map-canvas';

// Màu lấy từ token lúc chạy, không viết mã màu trong component (BRAND.md).
function token(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

// Thu nhỏ bản đồ thì gộp chấm theo ô lưới lớn hơn, để không vẽ hàng nghìn chấm chồng nhau.
const DETAIL_ZOOM = 12;

function cluster(points: readonly SummaryMapPoint[], zoom: number): SummaryMapPoint[] {
  if (zoom >= DETAIL_ZOOM) return [...points];
  const size = MAP_GRID_DEGREES * 2 ** (DETAIL_ZOOM - zoom);
  const cells = new Map<string, { lat: number; lng: number; visits: number; recent: boolean }>();
  for (const point of points) {
    const key = `${Math.floor(point.lat / size)}:${Math.floor(point.lng / size)}`;
    const cell = cells.get(key) ?? { lat: 0, lng: 0, visits: 0, recent: false };
    cell.lat += point.lat * point.visits;
    cell.lng += point.lng * point.visits;
    cell.visits += point.visits;
    cell.recent ||= point.recent;
    cells.set(key, cell);
  }
  return [...cells.values()].map((cell) => ({
    lat: cell.lat / cell.visits,
    lng: cell.lng / cell.visits,
    visits: cell.visits,
    recent: cell.recent,
  }));
}

/** Bản đồ chấm các lượt trong kỳ; lượt trong 15 phút gần nhất có chấm nhấp nháy. */
export function SummaryMapCanvas({
  points,
  tiles,
}: {
  points: SummaryMapPoint[];
  tiles: MapTiles;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);
  const fittedRef = useRef(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const map = L.map(container, { zoomControl: true, attributionControl: true });
    L.tileLayer(tiles.url, { attribution: tiles.attribution, maxZoom: tiles.maxZoom }).addTo(map);
    mapRef.current = map;
    layerRef.current = L.layerGroup().addTo(map);
    map.setView([16.2, 106.5], 5);
    return () => {
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
      fittedRef.current = false;
    };
  }, [tiles]);

  useEffect(() => {
    const map = mapRef.current;
    const layer = layerRef.current;
    if (!map || !layer) return;
    const brand = token('--brand');
    const warning = token('--warning');
    const max = Math.max(1, ...points.map((point) => point.visits));

    function draw() {
      if (!map || !layer) return;
      layer.clearLayers();
      for (const point of cluster(points, map.getZoom())) {
        const radius = 4 + Math.round(Math.sqrt(point.visits / max) * 10);
        L.circleMarker([point.lat, point.lng], {
          radius,
          color: point.recent ? warning : brand,
          weight: point.recent ? 3 : 1,
          fillColor: point.recent ? warning : brand,
          fillOpacity: point.recent ? 0.7 : 0.35,
          className: point.recent ? 'tech-blink' : '',
        })
          .bindTooltip(
            `${formatNumber(point.visits)} lượt${point.recent ? ', có lượt trong 15 phút qua' : ''}`,
          )
          .addTo(layer);
      }
    }

    // Lần đầu có dữ liệu thì thu khung vừa các chấm; lần làm mới sau giữ nguyên khung người dùng đang xem.
    if (!fittedRef.current && points.length > 0) {
      const bounds = L.latLngBounds(points.map((point) => [point.lat, point.lng]));
      map.fitBounds(bounds, { padding: [24, 24], maxZoom: 14 });
      fittedRef.current = true;
    }
    draw();
    map.on('zoomend', draw);
    return () => {
      map.off('zoomend', draw);
    };
  }, [points]);

  return (
    <div
      ref={containerRef}
      role="region"
      aria-label={`Bản đồ chấm ${points.length} khu vực có check-in`}
      className="isolate h-80 w-full rounded-md border border-border lg:h-[420px]"
    />
  );
}
