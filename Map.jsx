import React from "react";
import {
  MapContainer,
  TileLayer,
  CircleMarker,
  Polyline,
  Tooltip,
} from "react-leaflet";
import "leaflet/dist/leaflet.css";
export default function Map({ c, origin, drive }) {
  const end = [+c.lat, +c.lng],
    a = origin ? [+origin.lat, +origin.lng] : end,
    dx = end[1] - a[1],
    dy = end[0] - a[0];
  const positions = Array.from({ length: 81 }, (_, i) => {
    let t = i / 80,
      bend = drive
        ? 0.045 * Math.sin(t * 19) * Math.sin(t * Math.PI)
        : 0.18 * Math.sin(t * Math.PI);
    return [a[0] + dy * t + dx * bend, a[1] + dx * t - dy * bend];
  });
  return (
    <MapContainer
      {...(origin
        ? {
            bounds: [a, end, ...positions],
            boundsOptions: { padding: [35, 50], maxZoom: 10 },
          }
        : { center: end, zoom: 12 })}
      style={{ height: 285, zIndex: 0 }}
    >
      <TileLayer
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution="© OpenStreetMap contributors"
      />
      {origin && (
        <Polyline
          className="map-route"
          positions={positions}
          color="#096af4"
          weight={4}
        />
      )}
      {(origin ? [origin, c] : [c]).map((point, i) => (
        <CircleMarker
          key={i}
          center={[+point.lat, +point.lng]}
          radius={6}
          fillOpacity={1}
        >
          <Tooltip permanent direction="top">
            {point.name}
          </Tooltip>
        </CircleMarker>
      ))}
    </MapContainer>
  );
}
