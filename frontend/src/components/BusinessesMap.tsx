import React, { useEffect, useMemo, useRef } from 'react';
import { MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet';
import type { LatLngBoundsExpression, LatLngExpression } from 'leaflet';
import L from 'leaflet';
import MarkerClusterGroup from 'react-leaflet-markercluster';
import 'leaflet/dist/leaflet.css';
import { getValidCoordinates, NormalizedBusinessLocation } from '../utils/normalizeBusinessLocation';
import { getBestImage } from '../utils/serviceImages';
import { getSafeImageSrc } from '../utils/image';

type UserLocation = {
  lat: number;
  lng: number;
};

type BusinessesMapProps = {
  businesses: NormalizedBusinessLocation[];
  selectedBusinessId: string | null;
  onSelectBusiness: (id: string) => void;
  userLocation?: UserLocation | null;
  userLocationFocusKey?: number;
};

type MapPoint = {
  business: NormalizedBusinessLocation;
  position: LatLngExpression;
};

function FitBounds({ points }: { points: LatLngExpression[] }) {
  const map = useMap();

  useEffect(() => {
    if (points.length === 0) return;

    if (points.length === 1) {
      map.setView(points[0]!, 13);
      return;
    }

    map.fitBounds(points as LatLngBoundsExpression, { padding: [48, 48] });
  }, [map, points]);

  return null;
}

function SelectedBusinessFocus({
  selectedPoint,
  marker,
}: {
  selectedPoint: MapPoint | null;
  marker: L.Marker | null;
}) {
  const map = useMap();

  useEffect(() => {
    if (!selectedPoint) return;

    map.setView(selectedPoint.position, 15, { animate: true });

    if (!marker) return;

    window.setTimeout(() => {
      marker.openPopup();
    }, 50);
  }, [map, marker, selectedPoint]);

  return null;
}

function UserLocationFocus({
  userLocation,
  focusKey,
  marker,
}: {
  userLocation: UserLocation | null;
  focusKey: number;
  marker: L.Marker | null;
}) {
  const map = useMap();

  useEffect(() => {
    if (!userLocation) return;
    if (!marker) return;
    if (focusKey <= 0) return;

    map.setView([userLocation.lat, userLocation.lng], Math.max(map.getZoom(), 15), { animate: true });

    window.setTimeout(() => {
      marker.openPopup();
    }, 50);
  }, [focusKey, map, marker, userLocation]);

  return null;
}

export default function BusinessesMap({
  businesses,
  selectedBusinessId,
  onSelectBusiness,
  userLocation,
  userLocationFocusKey = 0,
}: BusinessesMapProps) {
  const markerRefs = useRef<Record<string, L.Marker | null>>({});
  const userMarkerRef = useRef<L.Marker | null>(null);

  const mapPoints = useMemo(() => {
    return businesses
      .map((business) => {
        const coordinates = getValidCoordinates(business);

        if (!coordinates) return null;

        return {
          business,
          position: [coordinates.latitude, coordinates.longitude] as LatLngExpression,
        };
      })
      .filter((point): point is MapPoint => Boolean(point));
  }, [businesses]);

  const selectedPoint = useMemo(() => {
    if (!selectedBusinessId) return null;
    return mapPoints.find((point) => point.business.id === selectedBusinessId) ?? null;
  }, [mapPoints, selectedBusinessId]);

  const selectedMarker = selectedBusinessId ? markerRefs.current[selectedBusinessId] ?? null : null;

  const center: LatLngExpression = useMemo(() => {
    if (selectedPoint) return selectedPoint.position;
    if (mapPoints.length > 0) return mapPoints[0]!.position;
    return [47.918873, 106.917701];
  }, [mapPoints, selectedPoint]);

  const mapKey = useMemo(() => {
    return mapPoints.map((point) => `${point.business.id}:${point.position.toString()}`).join('|');
  }, [mapPoints]);

  const markerPositions = useMemo(() => mapPoints.map((point) => point.position), [mapPoints]);

  const userLocationPosition = useMemo<LatLngExpression | null>(() => {
    if (!userLocation) return null;
    return [userLocation.lat, userLocation.lng];
  }, [userLocation]);

  useEffect(() => {
    if (!selectedBusinessId) return;

    const marker = markerRefs.current[selectedBusinessId];
    if (!marker) return;

    marker.openPopup();
  }, [selectedBusinessId, mapPoints]);

  const makeIcon = (business: NormalizedBusinessLocation, count: number, selected: boolean, name: string) => {
    const border = selected ? '#f97316' : '#34d399';
    const shadow = selected ? 'rgba(249,115,22,0.28)' : 'rgba(52,211,153,0.18)';
    const safeThumbnail = getSafeImageSrc(getBestImage(business));

    const html = `
      <div
        title="${name}"
        style="
          width:48px;height:48px;border:2px solid ${border};
          border-radius:16px;background:rgba(2,6,23,0.92);
          overflow:hidden;position:relative;
          box-shadow:0 0 0 4px ${shadow};
          cursor:pointer;
        ">
        <img
          src="${safeThumbnail}"
          alt=""
          style="width:100%;height:100%;object-fit:cover;display:block;"
        />
        <div
          style="
            position:absolute;right:-4px;top:-4px;
            min-width:22px;height:22px;padding:0 6px;
            border-radius:9999px;background:#34d399;color:#04111a;
            display:flex;align-items:center;justify-content:center;
            font-family: ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Arial;
            font-weight:900;font-size:11px;box-shadow:0 6px 14px rgba(0,0,0,0.35);
          "
        >${Math.min(count, 99)}</div>
      </div>
    `;

    return L.divIcon({
      html,
      className: 'leaflet-div-icon',
      iconSize: [48, 48],
      iconAnchor: [24, 24],
      popupAnchor: [0, -24],
    });
  };

  const makeUserLocationIcon = () => {
    const html = `
      <div
        title="Таны байршил"
        style="
          width:34px;height:34px;border-radius:9999px;
          background:rgba(14,165,233,0.18);
          border:2px solid #38bdf8;
          box-shadow:0 0 0 10px rgba(56,189,248,0.16), 0 0 18px rgba(56,189,248,0.35);
          position:relative;
          display:flex;align-items:center;justify-content:center;
        "
      >
        <div style="width:12px;height:12px;border-radius:9999px;background:#38bdf8;box-shadow:0 0 0 4px rgba(255,255,255,0.22);"></div>
      </div>
    `;

    return L.divIcon({
      html,
      className: 'leaflet-div-icon',
      iconSize: [34, 34],
      iconAnchor: [17, 17],
      popupAnchor: [0, -16],
    });
  };

  if (mapPoints.length === 0) {
    return (
      <div className="flex h-[520px] items-center justify-center rounded-[2rem] border border-slate-800/90 bg-slate-950/80 p-6 text-center text-slate-400">
        <div>
          <p className="text-lg font-semibold text-white">Байршилтай business олдсонгүй</p>
          <p className="mt-2 text-sm text-slate-400">
            Coordinates-той, идэвхтэй business бүр л газрын зураг дээр харагдана.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-[2rem] border border-slate-800/90 bg-slate-950/80">
      <MapContainer
        key={mapKey}
        center={center}
        zoom={12}
        scrollWheelZoom
        className="h-[520px] w-full"
        zoomControl
      >
        <FitBounds points={markerPositions} />
        <SelectedBusinessFocus selectedPoint={selectedPoint} marker={selectedMarker} />
        <UserLocationFocus
          userLocation={userLocation}
          focusKey={userLocationFocusKey}
          marker={userMarkerRef.current}
        />
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <MarkerClusterGroup>
          {mapPoints.map(({ business, position }) => {
            const selected = business.id === selectedBusinessId;
            const count = business.serviceCount ?? 0;
            const coordinates = getValidCoordinates(business);

            return (
              <Marker
                key={business.id}
                ref={(marker) => {
                  markerRefs.current[business.id] = marker;
                }}
                position={position}
                icon={makeIcon(business, count, selected, business.name)}
                eventHandlers={{
                  click: () => onSelectBusiness(business.id),
                  popupopen: () => onSelectBusiness(business.id),
                }}
              >
                <Popup className="business-popup">
                  <div className="min-w-[240px] overflow-hidden rounded-2xl border border-slate-800 bg-slate-950 text-slate-100 shadow-2xl">
                    <img
                      src={getBestImage(business)}
                      alt={business.name}
                      className="h-28 w-full object-cover"
                    />
                    <div className="space-y-2 p-4">
                      <div className="text-base font-semibold text-white">{business.name}</div>
                      <div className="text-sm leading-5 text-slate-300">
                        {business.address || business.city || 'Байршлын мэдээлэл алга'}
                      </div>

                      <div className="flex flex-wrap gap-2 pt-1">
                        <span className="rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1 text-xs font-semibold text-emerald-300">
                          {count} үйлчилгээ
                        </span>
                        <span className="rounded-full border border-slate-700 bg-slate-900 px-3 py-1 text-xs font-semibold text-slate-300">
                          {business.status || 'unknown'}
                        </span>
                      </div>

                      {coordinates ? (
                        <div className="text-[11px] text-slate-500">
                          {coordinates.latitude.toFixed(6)}, {coordinates.longitude.toFixed(6)}
                        </div>
                      ) : null}
                    </div>
                  </div>
                </Popup>
              </Marker>
            );
          })}
        </MarkerClusterGroup>

        {userLocationPosition ? (
          <Marker ref={userMarkerRef} position={userLocationPosition} icon={makeUserLocationIcon()}>
            <Popup className="business-popup">
              <div className="min-w-[220px] rounded-2xl border border-sky-400/20 bg-slate-950 p-4 text-slate-100 shadow-2xl">
                <div className="text-base font-semibold text-white">Таны байршил</div>
                <div className="mt-1 text-sm text-slate-300">Одоогийн байршил</div>
                <div className="mt-3 text-xs text-slate-500">
                  {userLocation.lat.toFixed(6)}, {userLocation.lng.toFixed(6)}
                </div>
              </div>
            </Popup>
          </Marker>
        ) : null}
      </MapContainer>
    </div>
  );
}
