import { useEffect, useMemo, useRef } from "react";
import L from "leaflet";
import { assetPath, METRICS } from "../data";
import { formatDecimal } from "../i18n";
import { CityData, Language, MetricKey } from "../types";

interface ItalyDotMapProps {
  cities: CityData[];
  activeCityId: string;
  colorMetric: MetricKey;
  focusCityIds: Set<string>;
  language: Language;
  onSelectCity: (cityId: string) => void;
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

function metricValue(city: CityData, metric: MetricKey): number {
  return city[metric];
}

function hexToRgb(hex: string): [number, number, number] {
  const normalized = hex.replace("#", "");
  return [
    parseInt(normalized.slice(0, 2), 16),
    parseInt(normalized.slice(2, 4), 16),
    parseInt(normalized.slice(4, 6), 16),
  ];
}

function rgbToHex([r, g, b]: [number, number, number]): string {
  return `#${[r, g, b].map((channel) => Math.round(channel).toString(16).padStart(2, "0")).join("")}`;
}

function mix(hexA: string, hexB: string, amount: number): string {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  return rgbToHex([
    a[0] + (b[0] - a[0]) * amount,
    a[1] + (b[1] - a[1]) * amount,
    a[2] + (b[2] - a[2]) * amount,
  ]);
}

function metricColor(metric: MetricKey): string {
  return METRICS.find((item) => item.id === metric)?.color || "#315e7d";
}

export function mapColorStops(metric: MetricKey) {
  const high = metricColor(metric);
  return [
    { value: 80, color: "#a62119" },
    { value: 92, color: "#c46516" },
    { value: 100, color: "#be8118" },
    { value: 108, color: mix("#be8118", high, 0.72) },
    { value: 122, color: high },
  ];
}

function interpolateMetricColor(value: number, stops: ReturnType<typeof mapColorStops>): string {
  const clamped = clamp(value, stops[0].value, stops[stops.length - 1].value);
  const upperIndex = stops.findIndex((stop) => clamped <= stop.value);
  if (upperIndex <= 0) return stops[0].color;

  const lower = stops[upperIndex - 1];
  const upper = stops[upperIndex];
  const t = (clamped - lower.value) / (upper.value - lower.value || 1);
  return mix(lower.color, upper.color, t);
}

function markerHtml(city: CityData, color: string, radius: number, active: boolean, focused: boolean, showOverallRank: boolean, language: Language): string {
  const size = radius * 2;
  const topRank = showOverallRank && city.rank <= 5 && focused;
  const label = topRank ? String(city.rank) : "";
  const fontSize = topRank ? Math.max(10, Math.min(13, radius * 0.9)) : 0;
  const opacity = focused ? (active ? 1 : 0.86) : 0.18;

  return `<button type="button" tabindex="-1" class="map-dot ${active ? "is-active" : ""}" style="
    width:${size}px;
    height:${size}px;
    background:${color};
    border-color:${active ? "#031f27" : "rgba(255,255,255,0.96)"};
    box-shadow:${active ? "0 0 0 5px rgba(0,96,91,0.18)" : focused ? "0 2px 7px rgba(3,31,39,0.2)" : "none"};
    font-size:${fontSize}px;
    opacity:${opacity};
  " aria-label="${city.name}, ${language === "it" ? "posizione" : "rank"} ${city.rank}">${label}</button>`;
}

export default function ItalyDotMap({
  cities,
  activeCityId,
  colorMetric,
  focusCityIds,
  language,
  onSelectCity,
}: ItalyDotMapProps) {
  const mapRef = useRef<L.Map | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const markerLayerRef = useRef<L.LayerGroup | null>(null);
  const cityMarkers = useRef(new Map<string, L.Marker>());
  const lastMarkerStyle = useRef<Pick<ItalyDotMapProps, "activeCityId" | "cities" | "colorMetric" | "focusCityIds" | "language"> | null>(null);
  const boundaryLayerRef = useRef<L.GeoJSON | null>(null);
  const initialFitDoneRef = useRef(false);
  const lastActiveCityIdRef = useRef(activeCityId);
  const onSelectRef = useRef(onSelectCity);
  onSelectRef.current = onSelectCity;

  const allCityBounds = useMemo(() => {
    const coordinates = cities.flatMap((city) => (city.coordinates ? [city.coordinates] : []));
    return coordinates.length ? L.latLngBounds(coordinates) : null;
  }, [cities]);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      attributionControl: true,
      boxZoom: true,
      doubleClickZoom: true,
      scrollWheelZoom: false,
      touchZoom: true,
      zoomControl: false,
      zoomSnap: 0.25,
      maxZoom: 12,
    }).setView([42.6, 12.6], 5.4);

    L.control.zoom({ position: "bottomright" }).addTo(map);
    const container = containerRef.current;
    function zoomWithModifier(event: WheelEvent) {
      if (!event.ctrlKey || event.deltaY === 0) return;
      event.preventDefault();
      map.setZoomAround(map.mouseEventToContainerPoint(event), map.getZoom() + (event.deltaY < 0 ? 0.5 : -0.5));
    }
    container.addEventListener("wheel", zoomWithModifier, { passive: false });
    const outlineAttribution = '<a href="https://github.com/openpolis/geojson-italy">Openpolis GeoJSON</a>';

    markerLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    fetch(assetPath("data/limits_IT_regions.geojson"))
      .then((response) => (response.ok ? response.json() : null))
      .then((geojson) => {
        if (!geojson || mapRef.current !== map) return;
        boundaryLayerRef.current = L.geoJSON(geojson, {
          interactive: false,
          style: {
            color: "#698075",
            fillColor: "#f7f8f4",
            fillOpacity: 1,
            opacity: 0.8,
            weight: 1,
          },
        }).addTo(mapRef.current);
        boundaryLayerRef.current.bringToBack();
        map.attributionControl.addAttribution(outlineAttribution);
      })
      .catch(() => {
        // Boundaries are contextual only; the point map remains usable without them.
      });

    return () => {
      container.removeEventListener("wheel", zoomWithModifier);
      map.remove();
      initialFitDoneRef.current = false;
      mapRef.current = null;
      markerLayerRef.current = null;
      cityMarkers.current.clear();
      lastMarkerStyle.current = null;
      boundaryLayerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !allCityBounds || initialFitDoneRef.current) return;
    initialFitDoneRef.current = true;
    map.fitBounds(allCityBounds, { padding: [26, 26], maxZoom: 6.2, animate: false });
  }, [allCityBounds]);

  useEffect(() => {
    const map = mapRef.current;
    const layer = markerLayerRef.current;
    if (!map || !layer) return;

    const previous = lastMarkerStyle.current;
    const datasetChanged = previous?.cities !== cities;
    if (datasetChanged) {
      layer.clearLayers();
      cityMarkers.current.clear();
    }
    const groupChanged = datasetChanged || previous?.colorMetric !== colorMetric || previous?.focusCityIds !== focusCityIds || previous?.language !== language;
    const candidates = groupChanged
      ? cities
      : cities.filter((city) => city.id === activeCityId || city.id === previous?.activeCityId);
    const showOverallRanks = colorMetric === "totalScore";
    const colorStops = mapColorStops(colorMetric);

    for (const city of candidates) {
      if (!city.coordinates) continue;
      const active = city.id === activeCityId;
      const focused = focusCityIds.has(city.id) || active;
      const color = focused ? interpolateMetricColor(metricValue(city, colorMetric), colorStops) : "#7d8987";
      const isTopRank = showOverallRanks && city.rank <= 5 && focused;
      const radius = isTopRank ? 10 : 5.2;
      const zIndexOffset = active ? 10000 : isTopRank ? 5000 - city.rank * 500 : 0;
      const icon = L.divIcon({
        className: "map-dot-icon",
        html: markerHtml(city, color, active ? radius + 3 : radius, active, focused, showOverallRanks, language),
        iconSize: [0, 0],
      });
      const tooltip = `<strong>${city.name}</strong> (${city.provinceCode})<br/>#${city.rank} - ${language === "it" ? "indice" : "index"} ${formatDecimal(city.totalScore, language, 1)}`;
      const marker = cityMarkers.current.get(city.id);
      if (marker) {
        marker.setIcon(icon);
        marker.setZIndexOffset(zIndexOffset);
        if (previous?.language !== language) marker.setTooltipContent(tooltip);
      } else {
        const newMarker = L.marker(city.coordinates, { icon, keyboard: false, zIndexOffset, title: `${city.name} (${city.provinceCode})` });
        newMarker.on("click", () => onSelectRef.current(city.id));
        newMarker.bindTooltip(tooltip, { direction: "top", offset: [0, -8], opacity: 0.92 });
        newMarker.addTo(layer);
        cityMarkers.current.set(city.id, newMarker);
      }
    }
    lastMarkerStyle.current = { activeCityId, cities, colorMetric, focusCityIds, language };
  }, [activeCityId, cities, colorMetric, focusCityIds, language]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || lastActiveCityIdRef.current === activeCityId) return;
    lastActiveCityIdRef.current = activeCityId;

    const coordinates = cities.find((city) => city.id === activeCityId)?.coordinates;
    if (!coordinates) return;
    let cameraFrame = 0;
    const selectionFrame = window.requestAnimationFrame(() => {
      // Paint the selected summary before reprojecting the map.
      cameraFrame = window.requestAnimationFrame(() => {
        const zoom = Math.max(map.getZoom(), 7.2);
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) map.setView(coordinates, zoom, { animate: false });
        else map.flyTo(coordinates, zoom, { duration: 0.45 });
      });
    });
    return () => {
      window.cancelAnimationFrame(selectionFrame);
      window.cancelAnimationFrame(cameraFrame);
    };
  }, [activeCityId, cities]);

  useEffect(() => {
    const zoomIn = containerRef.current?.querySelector(".leaflet-control-zoom-in");
    const zoomOut = containerRef.current?.querySelector(".leaflet-control-zoom-out");
    zoomIn?.setAttribute("aria-label", language === "it" ? "Ingrandisci mappa" : "Zoom in");
    zoomOut?.setAttribute("aria-label", language === "it" ? "Riduci mappa" : "Zoom out");
  }, [language]);

  return <div ref={containerRef} className="atlas-map-canvas" role="region"
    aria-label={language === "it" ? "Mappa interattiva dei comuni" : "Interactive map of municipalities"} />;
}
