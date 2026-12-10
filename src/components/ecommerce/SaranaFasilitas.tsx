import type { ApexOptions } from "apexcharts";
import { useMemo } from "react";
import ReactApexChart from "react-apexcharts";
import { useTheme } from "@/context/ThemeContext";
import type { SaranaFasilitasRow } from "./profilkesApi";

type OwnershipKey = Exclude<
  keyof SaranaFasilitasRow,
  "fasilitasKesehatan" | "total"
>;

const OWNERSHIP_COLUMNS: { key: OwnershipKey; label: string }[] = [
  { key: "kemenkes", label: "Kemenkes" },
  { key: "pemprov", label: "Pemprov" },
  { key: "pemkab", label: "Pemkab" },
  { key: "tniPolri", label: "TNI/Polri" },
  { key: "bumn", label: "BUMN" },
  { key: "swasta", label: "Swasta" },
  { key: "kemenkumham", label: "Kemenkumham" },
  { key: "ormas", label: "Ormas" },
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
];

const ACRONYMS = new Set(["IOT", "IEBA", "UKOT", "UMOT", "PKRT", "PBF", "PAK"]);

const LABEL_OVERRIDES: Record<string, string> = {
  "TEMPAT PRAKTK MANDIRI PERAWAT": "Tempat Praktik Mandiri Perawat",
};

// Data sumber memakai huruf kapital semua (dan satu typo "PRAKTK").
// Rapikan hanya untuk tampilan, tanpa mengubah isi tabel.
function displayLabel(raw: string): string {
  const cleaned = raw.replace(/\s+/g, " ").trim();
  const key = cleaned.toUpperCase();
  if (LABEL_OVERRIDES[key]) return LABEL_OVERRIDES[key];

  return cleaned
    .split(" ")
    .map((word) =>
      word
        .split("/")
        .map((part) => {
          const letters = part.replace(/[^A-Za-z]/g, "").toUpperCase();
          if (ACRONYMS.has(letters)) return part.toUpperCase();
          return part.charAt(0).toUpperCase() + part.slice(1).toLowerCase();
        })
        .join("/"),
    )
    .join(" ");
}

function formatCount(value: number): string {
  return Math.round(value).toLocaleString("id-ID");
}

function sumByKey(
  data: SaranaFasilitasRow[],
  key: OwnershipKey,
): number {
  return data.reduce((sum, row) => sum + row[key], 0);
}

function getBarOptions(data: SaranaFasilitasRow[], isDark: boolean): ApexOptions {
  const labelColor = isDark ? "#98a2b3" : "#6b7280";
  const gridColor = isDark ? "#1d2939" : "#e5e7eb";
  const top = [...data]
    .filter((row) => row.total > 0)
    .sort((a, b) => b.total - a.total)
    .slice(0, 10);

  return {
    chart: {
      fontFamily: "Outfit, sans-serif",
      type: "bar",
      height: 420,
      toolbar: { show: false },
      background: "transparent",
      foreColor: labelColor,
    },
    colors: ["#465fff"],
    plotOptions: {
      bar: {
        horizontal: true,
        barHeight: "64%",
        borderRadius: 4,
        borderRadiusApplication: "end",
      },
    },
    dataLabels: {
      enabled: true,
      formatter: (value: number) => formatCount(value),
      style: { fontSize: "11px", fontWeight: 600, colors: ["#ffffff"] },
      dropShadow: { enabled: false },
    },
    grid: {
      borderColor: gridColor,
      xaxis: { lines: { show: true } },
      yaxis: { lines: { show: false } },
    },
    xaxis: {
      categories: top.map((row) => displayLabel(row.fasilitasKesehatan)),
      labels: {
        formatter: (value: string) => Number(value).toLocaleString("id-ID"),
        style: { colors: labelColor, fontFamily: "Outfit, sans-serif" },
      },
      axisBorder: { show: false },
      axisTicks: { show: false },
    },
    yaxis: {
      labels: {
        maxWidth: 220,
        style: { colors: labelColor, fontFamily: "Outfit, sans-serif" },
      },
    },
    tooltip: {
      theme: isDark ? "dark" : "light",
      y: { formatter: (value: number) => `${formatCount(value)} sarana` },
    },
  };
}

function getBarSeries(data: SaranaFasilitasRow[]) {
  const top = [...data]
    .filter((row) => row.total > 0)
    .sort((a, b) => b.total - a.total)
    .slice(0, 10);
  return [{ name: "Jumlah sarana", data: top.map((row) => row.total) }];
}

function getPieOptions(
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
        value >= 2 ? `${value.toFixed(1)}%` : "",
      style: { fontSize: "11px", fontWeight: 600, colors: ["#ffffff"] },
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
          return `${formatCount(value)} sarana (${percent.toLocaleString(
            "id-ID",
            { maximumFractionDigits: 1 },
          )}%)`;
        },
      },
    },
  };
}

interface SaranaSectionProps {
  data: SaranaFasilitasRow[];
  isLoading: boolean;
  error: string | null;
}

function DataState({ isLoading, error, empty }: { isLoading: boolean; error: string | null; empty: boolean }) {
  if (isLoading) {
    return (
      <p className="py-20 text-center text-theme-sm text-gray-500 dark:text-gray-400">
        Memuat data sarana kesehatan...
      </p>
    );
  }
  if (error) {
    return (
      <p className="py-20 text-center text-theme-sm text-error-500" role="alert">
        {error}
      </p>
    );
  }
  if (empty) {
    return (
      <p className="py-20 text-center text-theme-sm text-gray-500 dark:text-gray-400">
        Data sarana kesehatan tidak tersedia.
      </p>
    );
  }
  return null;
}

export function SaranaFasilitasBarChart({ data, isLoading, error }: SaranaSectionProps) {
  const { theme } = useTheme();
  const hasData = !isLoading && !error && data.length > 0;

  return (
    <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white p-5 sm:p-6 dark:border-gray-800 dark:bg-white/3">
      <h3 className="text-lg font-semibold text-gray-800 dark:text-white/90">
        10 Fasilitas Kesehatan Terbanyak
      </h3>
      <p className="mt-1 text-theme-sm text-gray-500 dark:text-gray-400">
        Jumlah sarana per jenis fasilitas, diurutkan dari yang terbanyak.
      </p>

      <DataState isLoading={isLoading} error={error} empty={data.length === 0} />

      {hasData && (
        <div className="custom-scrollbar mt-5 max-w-full overflow-x-auto">
          <div className="min-w-125">
            <ReactApexChart
              options={getBarOptions(data, theme === "dark")}
              series={getBarSeries(data)}
              type="bar"
              height={420}
            />
          </div>
        </div>
      )}
    </div>
  );
}

export function SaranaFasilitasPieChart({ data, isLoading, error }: SaranaSectionProps) {
  const { theme } = useTheme();

  const slices = useMemo(() => {
    const rows = OWNERSHIP_COLUMNS.map((col) => ({
      label: col.label,
      value: sumByKey(data, col.key),
    })).filter((row) => row.value > 0);
    rows.sort((a, b) => b.value - a.value);
    const total = rows.reduce((sum, row) => sum + row.value, 0);
    return { rows, total };
  }, [data]);

  const hasData = !isLoading && !error && slices.rows.length > 0;

  return (
    <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white p-5 sm:p-6 dark:border-gray-800 dark:bg-white/3">
      <h3 className="text-lg font-semibold text-gray-800 dark:text-white/90">
        Komposisi Kepemilikan
      </h3>
      <p className="mt-1 text-theme-sm text-gray-500 dark:text-gray-400">
        Sebaran sarana kesehatan menurut kepemilikan.
      </p>

      <DataState isLoading={isLoading} error={error} empty={data.length === 0} />

      {hasData && (
        <>
          <p className="mt-4 text-theme-sm text-gray-500 dark:text-gray-400">
            Total:{" "}
            <span className="font-semibold text-gray-800 dark:text-white/90">
              {formatCount(slices.total)}
            </span>{" "}
            sarana
          </p>
          <div className="custom-scrollbar mt-2 max-w-full overflow-x-auto">
            <div className="min-w-100">
              <ReactApexChart
                options={getPieOptions(
                  slices.rows.map((row) => row.label),
                  slices.total,
                  theme === "dark",
                )}
                series={slices.rows.map((row) => row.value)}
                type="pie"
                height={360}
              />
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export function SaranaFasilitasTable({ data, isLoading, error }: SaranaSectionProps) {
  const totals = useMemo(
    () =>
      OWNERSHIP_COLUMNS.reduce(
        (acc, col) => {
          acc[col.key] = sumByKey(data, col.key);
          return acc;
        },
        {} as Record<OwnershipKey, number>,
      ),
    [data],
  );
  const grandTotal = data.reduce((sum, row) => sum + row.total, 0);
  const hasData = !isLoading && !error && data.length > 0;

  return (
    <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white p-5 sm:p-6 dark:border-gray-800 dark:bg-white/3">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h3 className="text-lg font-semibold text-gray-800 dark:text-white/90">
            Sarana Fasilitas Kesehatan
          </h3>
          <p className="mt-1 text-theme-sm text-gray-500 dark:text-gray-400">
            Jumlah sarana menurut jenis fasilitas dan kepemilikan.
          </p>
        </div>
        {hasData && (
          <p className="text-theme-sm text-gray-500 dark:text-gray-400">
            {data.length} jenis ·{" "}
            <span className="font-semibold text-gray-800 dark:text-white/90">
              {formatCount(grandTotal)}
            </span>{" "}
            sarana
          </p>
        )}
      </div>

      <DataState isLoading={isLoading} error={error} empty={data.length === 0} />

      {hasData && (
        <div className="custom-scrollbar mt-5 overflow-auto">
          <table className="w-full min-w-225 text-left text-theme-sm">
            <thead className="sticky top-0 z-10 bg-white text-gray-500 dark:bg-gray-900 dark:text-gray-400">
              <tr className="border-b border-gray-100 dark:border-gray-800">
                <th className="sticky left-0 z-20 bg-white py-3 pr-4 font-medium dark:bg-gray-900">
                  Fasilitas Kesehatan
                </th>
                {OWNERSHIP_COLUMNS.map((col) => (
                  <th
                    key={col.key}
                    className="whitespace-nowrap px-2 py-3 text-right font-medium"
                  >
                    {col.label}
                  </th>
                ))}
                <th className="py-3 pl-2 text-right font-medium">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {data.map((row) => (
                <tr
                  key={row.fasilitasKesehatan}
                  className="text-gray-700 dark:text-gray-300"
                >
                  <td className="sticky left-0 z-10 bg-white py-2.5 pr-4 font-medium dark:bg-gray-900">
                    {displayLabel(row.fasilitasKesehatan)}
                  </td>
                  {OWNERSHIP_COLUMNS.map((col) => {
                    const value = row[col.key];
                    return (
                      <td
                        key={col.key}
                        className={`px-2 py-2.5 text-right ${
                          value === 0
                            ? "text-gray-400 dark:text-gray-600"
                            : ""
                        }`}
                      >
                        {formatCount(value)}
                      </td>
                    );
                  })}
                  <td className="py-2.5 pl-2 text-right font-semibold">
                    {formatCount(row.total)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="border-t border-gray-200 text-gray-800 dark:border-gray-700 dark:text-white/90">
              <tr>
                <td className="sticky left-0 z-10 bg-white py-3 pr-4 font-semibold dark:bg-gray-900">
                  Total
                </td>
                {OWNERSHIP_COLUMNS.map((col) => (
                  <td
                    key={col.key}
                    className="px-2 py-3 text-right font-semibold"
                  >
                    {formatCount(totals[col.key])}
                  </td>
                ))}
                <td className="py-3 pl-2 text-right font-semibold">
                  {formatCount(grandTotal)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}

      <p className="mt-3 text-theme-xs text-gray-400 dark:text-gray-500">
        Sumber : Tabel 4 Profil Kesehatan Kabupaten Situbondo 2026 (Dinas Kesehatan Kabupaten Situbondo, 2026)
      </p>
    </div>
  );
}
