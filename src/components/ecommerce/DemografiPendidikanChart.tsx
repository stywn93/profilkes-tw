import type { ApexOptions } from "apexcharts";
import { useMemo, useState } from "react";
import ReactApexChart from "react-apexcharts";
import { useTheme } from "@/context/ThemeContext";
import type { PendidikanRow } from "./profilkesApi";

type Mode = "total" | "lakiLaki" | "perempuan";

const MODES: { key: Mode; label: string }[] = [
  { key: "total", label: "Total" },
  { key: "lakiLaki", label: "Laki-laki" },
  { key: "perempuan", label: "Perempuan" },
];

const COLORS = [
  "#465fff",
  "#9b8afb",
  "#12b76a",
  "#f79009",
  "#f04438",
  "#06aed4",
  "#7f56d9",
  "#667085",
  "#ee46bc",
];

// Label di database masih berprefix "a.", "b.", dan huruf kapital semua.
// Rapikan hanya untuk tampilan, tanpa mengubah isi tabel.
const LABEL_OVERRIDES: Record<string, string> = {
  "TIDAK MEMILIKI IJAZAH SD": "Tidak Memiliki Ijazah SD",
  "SD/MI": "SD/MI",
  "SMP/ MTS": "SMP/MTs",
  "SMA/ MA": "SMA/MA",
  "SEKOLAH MENENGAH KEJURUAN": "Sekolah Menengah Kejuruan",
  "DIPLOMA I/DIPLOMA II": "Diploma I/II",
  "AKADEMI/DIPLOMA III": "Akademi/Diploma III",
  "S1/DIPLOMA IV": "S1/Diploma IV",
  "S2/S3 (MASTER/DOKTOR)": "S2/S3 (Master/Doktor)",
};

const ACRONYMS = new Set([
  "SD",
  "MI",
  "SMP",
  "MTS",
  "SMA",
  "MA",
  "SMK",
  "S1",
  "S2",
  "S3",
  "I",
  "II",
  "III",
  "IV",
]);

function displayLabel(raw: string): string {
  const cleaned = raw
    .replace(/^[a-z]\.\s*/i, "")
    .replace(/\s+/g, " ")
    .trim();
  const key = cleaned.toUpperCase();
  if (LABEL_OVERRIDES[key]) return LABEL_OVERRIDES[key];

  return cleaned
    .split(" ")
    .map((word) => {
      const letters = word.replace(/[^A-Za-z0-9]/g, "").toUpperCase();
      if (ACRONYMS.has(letters)) return word.toUpperCase();
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    })
    .join(" ");
}

function formatCount(value: number): string {
  return Math.round(value).toLocaleString("id-ID");
}

function getChartOptions(
  labels: string[],
  total: number,
  isDark: boolean,
): ApexOptions {
  const labelColor = isDark ? "#98a2b3" : "#6b7280";

  return {
    chart: {
      fontFamily: "Outfit, sans-serif",
      type: "pie",
      background: "transparent",
      foreColor: labelColor,
      toolbar: { show: false },
    },
    colors: COLORS,
    labels,
    stroke: {
      width: 2,
      colors: [isDark ? "#101828" : "#ffffff"],
    },
    dataLabels: {
      enabled: true,
      formatter: (value: number) =>
        value >= 3 ? `${value.toFixed(1)}%` : "",
      style: { fontSize: "11px", fontWeight: 600 },
      dropShadow: { enabled: false },
    },
    legend: {
      position: "bottom",
      fontFamily: "Outfit, sans-serif",
      labels: { colors: labelColor },
      itemMargin: { horizontal: 8, vertical: 4 },
    },
    tooltip: {
      theme: isDark ? "dark" : "light",
      y: {
        formatter: (value: number) => {
          const percent = total > 0 ? (value / total) * 100 : 0;
          return `${formatCount(value)} jiwa (${percent.toLocaleString(
            "id-ID",
            { maximumFractionDigits: 1 },
          )}%)`;
        },
      },
    },
  };
}

// Pie komposisi pendidikan masyarakat Kabupaten Situbondo.
// Sumber: tabel demografi_pendidikan via /api/demography/pendidikan.
export default function DemografiPendidikanChart({
  data,
  isLoading,
  error,
}: {
  data: PendidikanRow[];
  isLoading: boolean;
  error: string | null;
}) {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const [mode, setMode] = useState<Mode>("total");

  const rows = useMemo(
    () =>
      data.map((row) => ({
        label: displayLabel(row.pendidikan),
        lakiLaki: row.lakiLaki ?? 0,
        perempuan: row.perempuan ?? 0,
        total: row.total ?? (row.lakiLaki ?? 0) + (row.perempuan ?? 0),
      })),
    [data],
  );

  const series = rows.map((row) => {
    if (mode === "lakiLaki") return row.lakiLaki;
    if (mode === "perempuan") return row.perempuan;
    return row.total;
  });
  const seriesTotal = series.reduce((sum, value) => sum + value, 0);
  const modeLabel =
    MODES.find((item) => item.key === mode)?.label ?? "Total";

  const hasData = !isLoading && !error && rows.length > 0;

  return (
    <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white p-5 sm:p-6 dark:border-gray-800 dark:bg-white/3">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h3 className="text-lg font-semibold text-gray-800 dark:text-white/90">
            Komposisi Pendidikan
          </h3>
          <p className="mt-1 text-theme-sm text-gray-500 dark:text-gray-400">
            Distribusi masyarakat Kabupaten Situbondo menurut jenjang
            pendidikan.
          </p>
        </div>

        <div
          className="flex flex-wrap gap-2"
          role="group"
          aria-label="Pilih kelompok data"
        >
          {MODES.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setMode(item.key)}
              aria-pressed={mode === item.key}
              className={`rounded-full border px-3 py-1.5 text-theme-xs font-medium transition ${
                mode === item.key
                  ? "border-brand-500 bg-brand-500 text-white"
                  : "border-gray-300 text-gray-600 hover:border-brand-300 hover:text-brand-500 dark:border-gray-700 dark:text-gray-300 dark:hover:border-brand-500"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {isLoading && (
        <p className="py-20 text-center text-theme-sm text-gray-500 dark:text-gray-400">
          Memuat data pendidikan...
        </p>
      )}

      {error && (
        <p className="py-20 text-center text-theme-sm text-error-500" role="alert">
          {error}
        </p>
      )}

      {!isLoading && !error && rows.length === 0 && (
        <p className="py-20 text-center text-theme-sm text-gray-500 dark:text-gray-400">
          Data pendidikan tidak tersedia.
        </p>
      )}

      {hasData && (
        <p className="mt-4 text-theme-sm text-gray-500 dark:text-gray-400">
          {modeLabel}:{" "}
          <span className="font-semibold text-gray-800 dark:text-white/90">
            {formatCount(seriesTotal)}
          </span>{" "}
          jiwa
        </p>
      )}

      {hasData && (
        <div className="custom-scrollbar mt-2 max-w-full overflow-x-auto">
          <div className="min-w-100">
            <ReactApexChart
              options={getChartOptions(
                rows.map((row) => row.label),
                seriesTotal,
                isDark,
              )}
              series={series}
              type="pie"
              height={380}
            />
          </div>
        </div>
      )}

      <p className="mt-3 text-theme-xs text-gray-400 dark:text-gray-500">
        Sumber: Tabel 3 Profil Kesehatan Kabupaten Situbondo 2026 (Dinas Kesehatan Kabupaten Situbondo, 2026)
      </p>
    </div>
  );
}
