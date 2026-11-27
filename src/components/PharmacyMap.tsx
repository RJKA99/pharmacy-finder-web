"use client";

import "leaflet/dist/leaflet.css";
import { useEffect, useRef } from "react";
import type * as Leaflet from "leaflet";
import { describeOpenStatus, escapeHtml } from "@/lib/format";
import type { Pharmacy, PharmacyPoints } from "@/lib/types";

interface PharmacyMapProps {
  /** The chosen starting point, or null before the user has picked one. */
  origin: { lat: number; lon: number } | null;
  pharmacies: Pharmacy[];
  activePharmacyId?: string | null;
  routeCoordinates?: [number, number][];
  onOriginPick: (origin: { lat: number; lon: number }) => void;
  onSelectPharmacy: (pharmacyId: string) => void;
}

/** Mainland Finland plus Åland, so the first view is Finland and not its neighbours. */
const FINLAND_BOUNDS: [[number, number], [number, number]] = [
  [59.7, 19.4],
  [70.1, 31.6],
];

const PHARMA = "#0c6a4a";
const INK = "#15211c";

const ORIGIN_MARKER_STYLE = {
  radius: 8,
  color: "#ffffff",
  weight: 3,
  fillColor: INK,
  fillOpacity: 1,
};

const OVERVIEW_DOT_STYLE = {
  radius: 2.5,
  stroke: false,
  fillColor: PHARMA,
  fillOpacity: 0.55,
  interactive: false,
};

const DIRECTIONS_BUTTON_CLASS = "pharmacy-popup-directions";

function buildPopupHtml(pharmacy: Pharmacy): string {
  const status = describeOpenStatus(pharmacy.isOpenNow, pharmacy.nextChange ?? null);
  return `
    <div style="font-size:15px;line-height:1.35">
      <p style="margin:0;font-weight:700;color:${INK}">${escapeHtml(pharmacy.name)}</p>
      <p style="margin:4px 0 0;color:#56635d">${escapeHtml(status)}</p>
      <button type="button" class="${DIRECTIONS_BUTTON_CLASS}" data-pharmacy-id="${escapeHtml(pharmacy.id)}"
        style="margin-top:8px;border:1px solid ${PHARMA};color:${PHARMA};background:#fff;border-radius:6px;padding:4px 10px;font:600 14px var(--font-sans);cursor:pointer">
        Directions
      </button>
    </div>
  `;
}

export function PharmacyMap({
  origin,
  pharmacies,
  activePharmacyId = null,
  routeCoordinates,
  onOriginPick,
  onSelectPharmacy,
}: PharmacyMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<Leaflet.Map | null>(null);
  const originMarkerRef = useRef<Leaflet.CircleMarker | null>(null);
  const pharmacyLayerRef = useRef<Leaflet.LayerGroup | null>(null);
  const routeLayerRef = useRef<Leaflet.LayerGroup | null>(null);
  const onOriginPickRef = useRef(onOriginPick);
  const onSelectPharmacyRef = useRef(onSelectPharmacy);
  useEffect(() => {
    onOriginPickRef.current = onOriginPick;
  }, [onOriginPick]);
  useEffect(() => {
    onSelectPharmacyRef.current = onSelectPharmacy;
  }, [onSelectPharmacy]);

  // Initialize the map once. Leaflet touches `window` at import time, so it
  // must only ever be loaded inside an effect (client-only), never at module
  // scope - that would break server rendering.
  useEffect(() => {
    let cancelled = false;

    import("leaflet").then((L) => {
      if (cancelled || !containerRef.current) return;

      // Canvas draws the ~900 overview dots far faster than one SVG node each.
      const map = L.map(containerRef.current, { preferCanvas: true, zoomSnap: 0.25, minZoom: 4 });
      map.fitBounds(FINLAND_BOUNDS);
      mapRef.current = map;

      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 19,
        className: "pf-tiles",
      }).addTo(map);

      // Every pharmacy as a small dot, so the map shows the data before any search.
      fetch("/api/pharmacies/all")
        .then((response) => (response.ok ? (response.json() as Promise<PharmacyPoints>) : null))
        .then((data) => {
          if (!data || cancelled) return;
          const dots = L.layerGroup();
          for (const [lat, lon] of data.points) L.circleMarker([lat, lon], OVERVIEW_DOT_STYLE).addTo(dots);
          dots.addTo(map);
        })
        .catch(() => {
          // The overview is decoration; search still works without it.
        });

      pharmacyLayerRef.current = L.layerGroup().addTo(map);

      map.on("click", (event: Leaflet.LeafletMouseEvent) => {
        onOriginPickRef.current({ lat: event.latlng.lat, lon: event.latlng.lng });
      });

      // Delegated listener: popup content is raw HTML (not React), so its
      // "Directions" button is wired up this way instead of a JSX handler.
      map.getContainer().addEventListener("click", (event) => {
        const button = (event.target as HTMLElement).closest(`.${DIRECTIONS_BUTTON_CLASS}`);
        const pharmacyId = button instanceof HTMLElement ? button.dataset.pharmacyId : undefined;
        if (pharmacyId) {
          map.closePopup();
          onSelectPharmacyRef.current(pharmacyId);
        }
      });
    });

    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, []);

  // Place/move the origin marker.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !origin) return;

    import("leaflet").then((L) => {
      if (originMarkerRef.current) {
        originMarkerRef.current.setLatLng([origin.lat, origin.lon]);
      } else {
        originMarkerRef.current = L.circleMarker([origin.lat, origin.lon], ORIGIN_MARKER_STYLE)
          .bindTooltip("Starting point")
          .addTo(map);
      }
    });
  }, [origin]);

  // Numbered pins for the results, and a view that fits the start and all of them -
  // in the countryside the nearest five can be tens of kilometres apart.
  useEffect(() => {
    const map = mapRef.current;
    const layer = pharmacyLayerRef.current;
    if (!map || !layer) return;
    import("leaflet").then((L) => {
      layer.clearLayers();
      pharmacies.forEach((pharmacy, index) => {
        const isActive = pharmacy.id === activePharmacyId;
        const icon = L.divIcon({
          className: "",
          html: `<span class="pf-pin${isActive ? " pf-pin--active" : ""}">${index + 1}</span>`,
          iconSize: [28, 28],
          iconAnchor: [14, 14],
          popupAnchor: [0, -14],
        });
        L.marker([pharmacy.lat, pharmacy.lon], { icon, zIndexOffset: isActive ? 1000 : 0, title: pharmacy.name })
          .bindPopup(buildPopupHtml(pharmacy))
          .addTo(layer);
      });

      if (pharmacies.length > 0 && origin && !routeLayerRef.current) {
        const bounds = L.latLngBounds([[origin.lat, origin.lon], ...pharmacies.map((p) => [p.lat, p.lon] as [number, number])]);
        map.fitBounds(bounds, { padding: [48, 48], maxZoom: 16 });
      }
    });
    // origin is read for fitting only; pins redraw on results/active changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pharmacies, activePharmacyId]);

  // Draw (or clear) the route, with a white casing so it reads on any tile.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    import("leaflet").then((L) => {
      if (routeLayerRef.current) {
        map.removeLayer(routeLayerRef.current);
        routeLayerRef.current = null;
      }

      if (routeCoordinates && routeCoordinates.length > 0) {
        const group = L.layerGroup([
          L.polyline(routeCoordinates, { color: "#ffffff", weight: 9, opacity: 0.9, interactive: false }),
          L.polyline(routeCoordinates, { color: INK, weight: 5, interactive: false }),
        ]).addTo(map);
        routeLayerRef.current = group;
        map.fitBounds(L.latLngBounds(routeCoordinates), { padding: [48, 48], maxZoom: 17 });
      }
    });
  }, [routeCoordinates]);

  return (
    <div
      ref={containerRef}
      role="application"
      aria-label="Map showing pharmacies in Finland - click anywhere to set your starting point"
      className="absolute inset-0"
    />
  );
}
