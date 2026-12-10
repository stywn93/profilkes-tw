import type { FeatureCollection, Geometry } from "geojson";
import * as L from "leaflet";
import { useEffect, useMemo, useRef, useState } from "react";
import { useTheme } from "@/context/ThemeContext";
import type { WilayahDistrict } from "@/components/ecommerce/profilkesApi";

type MetricKey =
  | "luasWilayah"
  | "jumlahPenduduk"
  | "jumlahRumahTangga"
  | "jumlahDesa";

type Metric = {
  key: MetricKey;
  label: string;
  short: string;
  unit: string;
  digits: number;
};

type KecamatanProperties = {
  kode: string;
  kecamatan: string;
};

type KecamatanCollection = FeatureCollection<Geometry, KecamatanProperties>;

const METRICS: readonly Metric[] = [
  { key: "luasWilayah", label: "Luas Wilayah", short: "Luas", unit: "km²", digits: 2 },
  { key: "jumlahPenduduk", label: "Jumlah Penduduk", short: "Penduduk", unit: "jiwa", digits: 0 },
  { key: "jumlahRumahTangga", label: "Jumlah Rumah Tangga", short: "Rumah Tangga", unit: "KK", digits: 0 },
  { key: "jumlahDesa", label: "Jumlah Desa", short: "Desa", unit: "desa", digits: 0 },
];

const GEOJSON_URL = "/geo/situbondo-kecamatan.geojson";
const SITUBONDO_CENTER: L.LatLngExpression = [-7.799, 114.02];
// OpenStreetMap standar (tanpa API key). Untuk produksi dengan trafik tinggi,
// pertimbangkan tile provider resmi/self-host.
const TILE_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const TILE_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';
const MASK_PANE = "situbondo-mask";

// Palet choropleth: nilai rendah → tinggi.
const LIGHT_PALETTE = ["#eef2ff", "#c7d2fe", "#a5b4fc", "#818cf8", "#6366f1", "#4338ca"];
const DARK_PALETTE = ["#312e81", "#3730a3", "#4338ca", "#4f46e5", "#6366f1", "#818cf8"];

function normalizeName(name: string): string {
  return name.trim().toLowerCase();
}

function formatNumber(value: number | null, digits: number): string {
  if (value === null || !Number.isFinite(value)) return "—";
  return value.toLocaleString("id-ID", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

function formatMetric(value: number | null, metric: Metric): string {
  if (value === null || !Number.isFinite(value)) return "—";
  return `${formatNumber(value, metric.digits)} ${metric.unit}`;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function colorForValue(
  value: number | null,
  min: number,
  max: number,
  theme: "light" | "dark",
): string {
  const palette = theme === "dark" ? DARK_PALETTE : LIGHT_PALETTE;
  if (value === null || !Number.isFinite(value)) {
    return theme === "dark" ? "#1d2939" : "#e4e7ec";
  }
  if (max <= min) {
    return palette[Math.floor(palette.length / 2)];
  }
  const ratio = (value - min) / (max - min);
  const index = Math.min(
    palette.length - 1,
    Math.max(0, Math.floor(ratio * palette.length)),
  );
  return palette[index];
}

function basePathStyle(
  value: number | null,
  min: number,
  max: number,
  theme: "light" | "dark",
): L.PathOptions {
  return {
    color: theme === "dark" ? "#101828" : "#ffffff",
    weight: 1,
    opacity: 1,
    fillColor: colorForValue(value, min, max, theme),
    fillOpacity: 0.9,
  };
}

// Masker: tutup seluruh dunia kecuali polygon kecamatan Situbondo.
// Hasilnya, basemap hanya terlihat di dalam batas Kabupaten Situbondo.
function buildMaskLatLngs(
  collection: KecamatanCollection,
): L.LatLngExpression[][] {
  const world: L.LatLngTuple[] = [
    [-85, -180],
    [-85, 180],
    [85, 180],
    [85, -180],
  ];
  const holes: L.LatLngTuple[][] = [];

  for (const feature of collection.features) {
    const { geometry } = feature;
    if (geometry.type === "Polygon") {
      const outer = geometry.coordinates[0];
      if (outer) {
        holes.push(outer.map(([lng, lat]) => [lat, lng] as L.LatLngTuple));
      }
    } else if (geometry.type === "MultiPolygon") {
      for (const polygon of geometry.coordinates) {
        const outer = polygon[0];
        if (outer) {
          holes.push(outer.map(([lng, lat]) => [lat, lng] as L.LatLngTuple));
        }
      }
    }
  }

  return [world, ...holes];
}

function tooltipHtml(name: string, row: WilayahDistrict | undefined): string {
  const rows = METRICS.map((metric) => {
    const value = row ? row[metric.key] : null;
    return `<div class="flex items-center justify-between gap-4 py-0.5"><span class="text-gray-500 dark:text-gray-400">${metric.label}</span><span class="font-semibold text-gray-800 dark:text-white/90">${formatMetric(value, metric)}</span></div>`;
  }).join("");
  return `<div class="min-w-52"><div class="mb-1.5 border-b border-gray-100 pb-1.5 text-theme-sm font-semibold text-gray-800 dark:border-gray-800 dark:text-white/90">${escapeHtml(name)}</div>${rows}</div>`;
}

function MapOverlay({
  text,
  tone = "muted",
}: {
  text: string;
  tone?: "muted" | "error";
}) {
  return (
    <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-white/70 px-4 text-center backdrop-blur-[1px] dark:bg-gray-900/60">
      <p
        className={`text-theme-sm ${
          tone === "error" ? "text-error-500" : "text-gray-500 dark:text-gray-400"
        }`}
      >
        {text}
      </p>
    </div>
  );
}

export default function SitubondoDistrictMap({
  data,
  isLoading,
  error,
}: {
  data: WilayahDistrict[];
  isLoading: boolean;
  error: string | null;
}) {
  const { theme } = useTheme();
  const [metricKey, setMetricKey] = useState<MetricKey>("jumlahPenduduk");
  const [geoData, setGeoData] = useState<KecamatanCollection | null>(null);
  const [geoError, setGeoError] = useState<string | null>(null);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const maskLayerRef = useRef<L.Polygon | null>(null);
  const geoLayerRef = useRef<L.GeoJSON | null>(null);
  const hasFitBoundsRef = useRef(false);

  const metric = METRICS.find((item) => item.key === metricKey) ?? METRICS[0];
  const palette = theme === "dark" ? DARK_PALETTE : LIGHT_PALETTE;

  const dataByName = useMemo(() => {
    const map = new Map<string, WilayahDistrict>();
    for (const row of data) {
      map.set(normalizeName(row.kecamatan), row);
    }
    return map;
  }, [data]);

  const metricValues = useMemo(
    () =>
      data
        .map((row) => row[metricKey])
        .filter((value): value is number => value !== null && Number.isFinite(value)),
    [data, metricKey],
  );
  const minValue = metricValues.length > 0 ? Math.min(...metricValues) : 0;
  const maxValue = metricValues.length > 0 ? Math.max(...metricValues) : 0;

  // Muat batas kecamatan (GeoJSON statis dari public/geo).
  useEffect(() => {
    const controller = new AbortController();
    let isActive = true;

    fetch(GEOJSON_URL, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) {
          throw new Error(`Gagal memuat batas kecamatan (${response.status}).`);
        }
        return response.json() as Promise<KecamatanCollection>;
      })
      .then((collection) => {
        if (isActive) setGeoData(collection);
      })
      .catch((err: unknown) => {
        if (!isActive || (err instanceof Error && err.name === "AbortError")) return;
        setGeoError(
          err instanceof Error ? err.message : "Gagal memuat batas kecamatan.",
        );
      });

    return () => {
      isActive = false;
      controller.abort();
    };
  }, []);

  // Inisialisasi peta Leaflet.
  useEffect(() => {
    const container = containerRef.current;
    if (!container || mapRef.current) return;

    const map = L.map(container, {
      center: SITUBONDO_CENTER,
      zoom: 10,
      minZoom: 8,
      maxZoom: 15,
      zoomControl: true,
      scrollWheelZoom: false,
    });

    // Pane khusus masker: di atas tile (200), di bawah polygon (400).
    map.createPane(MASK_PANE);
    const maskPane = map.getPane(MASK_PANE);
    if (maskPane) maskPane.style.zIndex = "350";

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
      maskLayerRef.current = null;
      geoLayerRef.current = null;
      hasFitBoundsRef.current = false;
    };
  }, []);

  // Basemap OSM (tanpa API key). Mode gelap diatur lewat filter CSS.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || tileLayerRef.current) return;

    tileLayerRef.current = L.tileLayer(TILE_URL, {
      attribution: TILE_ATTRIBUTION,
      maxZoom: 19,
    }).addTo(map);
  }, []);

  // Masker area luar Situbondo agar kabupaten/kota lain tidak terlihat.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !geoData) return;

    if (maskLayerRef.current) {
      map.removeLayer(maskLayerRef.current);
      maskLayerRef.current = null;
    }

    maskLayerRef.current = L.polygon(buildMaskLatLngs(geoData), {
      pane: MASK_PANE,
      stroke: false,
      fillColor: theme === "dark" ? "#101828" : "#ffffff",
      fillOpacity: 1,
      interactive: false,
    }).addTo(map);
  }, [geoData, theme]);

  // Gambar ulang choropleth saat data/metrik/tema berubah.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !geoData) return;

    if (geoLayerRef.current) {
      map.removeLayer(geoLayerRef.current);
      geoLayerRef.current = null;
    }

    const layer = L.geoJSON<KecamatanProperties>(geoData, {
      style: (feature) => {
        const name = feature?.properties.kecamatan;
        const row = name ? dataByName.get(normalizeName(name)) : undefined;
        return basePathStyle(row?.[metricKey] ?? null, minValue, maxValue, theme);
      },
      onEachFeature: (feature, leafletLayer) => {
        const name = feature.properties.kecamatan;
        const row = dataByName.get(normalizeName(name));

        leafletLayer.bindTooltip(tooltipHtml(name, row), {
          sticky: true,
          direction: "top",
          opacity: 1,
          className: "situbondo-map-tooltip",
        });

        leafletLayer.on({
          mouseover: () => {
            if (leafletLayer instanceof L.Path) {
              leafletLayer.setStyle({
                weight: 2.5,
                color: "#465fff",
                fillOpacity: 1,
              });
              leafletLayer.bringToFront();
            }
          },
          mouseout: () => {
            if (leafletLayer instanceof L.Path) {
              leafletLayer.setStyle({
                weight: 1,
                color: theme === "dark" ? "#101828" : "#ffffff",
                fillOpacity: 0.9,
              });
            }
          },
        });
      },
    }).addTo(map);

    geoLayerRef.current = layer;

    if (!hasFitBoundsRef.current) {
      const bounds = layer.getBounds();
      if (bounds.isValid()) {
        map.fitBounds(bounds, { padding: [20, 20] });
        map.setMaxBounds(bounds.pad(0.25));
        hasFitBoundsRef.current = true;
      }
    }
  }, [geoData, dataByName, metricKey, minValue, maxValue, theme]);

  const overlay = isLoading ? (
    <MapOverlay text="Memuat data kecamatan..." />
  ) : error ? (
    <MapOverlay text={error} tone="error" />
  ) : geoError ? (
    <MapOverlay text={geoError} tone="error" />
  ) : data.length === 0 ? (
    <MapOverlay text="Data kecamatan tidak tersedia." />
  ) : null;

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6 dark:border-gray-800 dark:bg-white/3">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h3 className="text-lg font-semibold text-gray-800 dark:text-white/90">
            Peta Kecamatan Situbondo
          </h3>
          <p className="mt-1 text-theme-sm text-gray-500 dark:text-gray-400">
            Sebaran {metric.label.toLowerCase()} per kecamatan. Arahkan kursor ke
            wilayah untuk melihat detail.
          </p>
        </div>

        <div
          className="flex flex-wrap gap-2"
          role="group"
          aria-label="Pilih metrik peta"
        >
          {METRICS.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setMetricKey(item.key)}
              aria-pressed={metricKey === item.key}
              className={`rounded-full border px-3 py-1.5 text-theme-xs font-medium transition ${
                metricKey === item.key
                  ? "border-brand-500 bg-brand-500 text-white"
                  : "border-gray-300 text-gray-600 hover:border-brand-300 hover:text-brand-500 dark:border-gray-700 dark:text-gray-300 dark:hover:border-brand-500"
              }`}
            >
              {item.short}
            </button>
          ))}
        </div>
      </div>

      <div className="situbondo-map relative mt-5 overflow-hidden rounded-xl border border-gray-100 dark:border-gray-800">
        <div
          ref={containerRef}
          className="z-0 h-[420px] w-full sm:h-[520px]"
        />
        {overlay}
        {!overlay && (
          <div className="pointer-events-none absolute bottom-3 left-3 z-10 w-56 rounded-lg border border-gray-200 bg-white/95 p-2.5 shadow-theme-sm backdrop-blur dark:border-gray-800 dark:bg-gray-900/95">
            <div className="text-center text-theme-xs font-medium text-gray-700 dark:text-gray-300">
              {metric.label}
            </div>
            <div className="mt-1 flex items-center justify-between gap-3 text-theme-xs text-gray-500 dark:text-gray-400">
              <span>{formatMetric(minValue, metric)}</span>
              <span>{formatMetric(maxValue, metric)}</span>
            </div>
            <div
              className="mt-1.5 h-2 w-full rounded-full"
              style={{
                background: `linear-gradient(to right, ${palette.join(", ")})`,
              }}
            />
          </div>
        )}
      </div>

      {!isLoading && !error && data.length > 0 && (
        <div className="custom-scrollbar mt-5 max-h-80 overflow-auto">
          <table className="w-full min-w-125 text-left text-theme-sm">
            <thead className="sticky top-0 border-b border-gray-100 bg-white text-gray-500 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-400">
              <tr>
                <th className="pb-3 font-medium">Kecamatan</th>
                <th className="pb-3 text-right font-medium">Luas (km²)</th>
                <th className="pb-3 text-right font-medium">Penduduk</th>
                <th className="pb-3 text-right font-medium">Rumah Tangga</th>
                <th className="pb-3 text-right font-medium">Desa</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {data.map((row) => (
                <tr key={row.kecamatan} className="text-gray-700 dark:text-gray-300">
                  <td className="py-2.5 font-medium">{row.kecamatan}</td>
                  <td className="py-2.5 text-right">
                    {formatNumber(row.luasWilayah, METRICS[0].digits)}
                  </td>
                  <td className="py-2.5 text-right">
                    {formatNumber(row.jumlahPenduduk, METRICS[1].digits)}
                  </td>
                  <td className="py-2.5 text-right">
                    {formatNumber(row.jumlahRumahTangga, METRICS[2].digits)}
                  </td>
                  <td className="py-2.5 text-right">
                    {formatNumber(row.jumlahDesa, METRICS[3].digits)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <p className="mt-3 text-theme-xs text-gray-400 dark:text-gray-500">
        Sumber Data : Tabel 1 Profil Kesehatan Kabupaten Situbondo 2026 (Dinas Kesehatan Kabupaten Situbondo, 2026)
      </p>
    </div>
  );
}
