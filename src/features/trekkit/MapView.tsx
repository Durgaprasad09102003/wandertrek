import {
  MapContainer,
  TileLayer,
  Polyline,
  CircleMarker,
  Popup,
} from "react-leaflet";
import "leaflet/dist/leaflet.css";
import type { Point } from "./geo";
export default function MapView({
  points,
  line = [],
  labels = [],
}: {
  points: Point[];
  line?: Point[];
  labels?: string[];
}) {
  const xy = ([x, y]: Point): Point => [y, x];
  return points.length ? (
    <MapContainer
      key={JSON.stringify(points)}
      bounds={[...points, ...line].map(xy)}
      boundsOptions={{ padding: [24, 24], maxZoom: 14 }}
      style={{ height: 340, zIndex: 0, borderRadius: 16 }}
    >
      <TileLayer
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'
      />
      {line.length > 0 && <Polyline positions={line.map(xy)} />}
      {points.map((p, i) => (
        <CircleMarker
          key={i}
          center={xy(p)}
          radius={8}
          pathOptions={{ color: i ? "#1d4ed8" : "#b91c1c", fillOpacity: 0.7 }}
        >
          <Popup>{labels[i] || p.join(", ")}</Popup>
        </CircleMarker>
      ))}
    </MapContainer>
  ) : null;
}
