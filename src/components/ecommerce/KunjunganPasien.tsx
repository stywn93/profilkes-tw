import type { ApexOptions } from "apexcharts";
import { useMemo } from "react";
import ReactApexChart from "react-apexcharts";
import { useTheme } from "@/context/ThemeContext";
import type { KunjunganPasienRow } from "./profilkesApi";
import { labelKunjungan } from "./kunjunganPasienUtils";

function formatCount(value: number): string {
  return Math.round(value).toLocaleString("id-ID");
}

function getBarOptions(
  data: KunjunganPasienRow[],
  isDark: boolean,
): ApexOptions {
  const labelColor = isDark ? "#98a2b3" : "#6b7280";
  const gridColor = isDark ? "#1d2939" : "#e5e7eb";
  const top = getTopRows(data);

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
      categories: top.map(labelKunjungan),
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
      y: { formatter: (value: number) => `${formatCount(value)} kunjungan` },
    },
  };
}

function getTopRows(data: KunjunganPasienRow[]): KunjunganPasienRow[] {
  return [...data]
    .filter((row) => row.total > 0)
    .sort((a, b) => b.total - a.total)
    .slice(0, 10);
}

function getBarSeries(data: KunjunganPasienRow[]) {
  return [
    {
      name: "Total kunjungan",
      data: getTopRows(data).map((row) => row.total),
    },
  ];
}

type PieSlice = { label: string; value: number; color: string };

function getPieSlices(data: KunjunganPasienRow[]): PieSlice[] {
  const sum = (pick: (row: KunjunganPasienRow) => number) =>
    data.reduce((total, row) => total + pick(row), 0);

  return [
    {
      label: "Rawat Jalan Laki-laki",
      value: sum((row) => row.rajalLaki),
      color: "#465fff",
    },
    {
      label: "Rawat Jalan Perempuan",
      value: sum((row) => row.rajalPerempuan),
      color: "#9b8afb",
    },
    {
      label: "Rawat Inap Laki-laki",
      value: sum((row) => row.ranapLaki),
      color: "#12b76a",
    },
    {
      label: "Rawat Inap Perempuan",
      value: sum((row) => row.ranapPerempuan),
      color: "#f79009",
    },
  ].filter((slice) => slice.value > 0);
}

function getPieOptions(
  slices: PieSlice[],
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
    colors: slices.map((slice) => slice.color),
    labels: slices.map((slice) => slice.label),
    stroke: {
      width: 2,
      colors: [isDark ? "#101828" : "#ffffff"],
    },
    dataLabels: {
      enabled: true,
      formatter: (value: number) =>
        value >= 3 ? `${value.toFixed(1)}%` : "",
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
          return `${formatCount(value)} kunjungan (${percent.toLocaleString(
            "id-ID",
            { maximumFractionDigits: 1 },
          )}%)`;
        },
      },
    },
  };
}

interface KunjunganSectionProps {
  data: KunjunganPasienRow[];
  isLoading: boolean;
  error: string | null;
}

function DataState({
  isLoading,
  error,
  empty,
}: {
  isLoading: boolean;
  error: string | null;
  empty: boolean;
}) {
  if (isLoading) {
    return (
      <p className="py-20 text-center text-theme-sm text-gray-500 dark:text-gray-400">
        Memuat data kunjungan pasien...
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
        Data kunjungan pasien tidak tersedia.
      </p>
    );
  }
  return null;
}

export function KunjunganPasienBarChart({
  data,
  isLoading,
  error,
}: KunjunganSectionProps) {
  const { theme } = useTheme();
  const hasData = !isLoading && !error && data.length > 0;

  return (
    <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white p-5 sm:p-6 dark:border-gray-800 dark:bg-white/3">
      <h3 className="text-lg font-semibold text-gray-800 dark:text-white/90">
        10 Fasilitas dengan Kunjungan Terbanyak
      </h3>
      <p className="mt-1 text-theme-sm text-gray-500 dark:text-gray-400">
        Total kunjungan rawat jalan dan rawat inap per fasilitas.
      </p>

      <DataState
        isLoading={isLoading}
        error={error}
        empty={data.length === 0}
      />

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

export function KunjunganPasienPieChart({
  data,
  isLoading,
  error,
}: KunjunganSectionProps) {
  const { theme } = useTheme();
  const slices = useMemo(() => getPieSlices(data), [data]);
  const total = slices.reduce((sum, slice) => sum + slice.value, 0);
  const hasData = !isLoading && !error && slices.length > 0;

  return (
    <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white p-5 sm:p-6 dark:border-gray-800 dark:bg-white/3">
      <h3 className="text-lg font-semibold text-gray-800 dark:text-white/90">
        Komposisi Kunjungan
      </h3>
      <p className="mt-1 text-theme-sm text-gray-500 dark:text-gray-400">
        Sebaran kunjungan menurut jenis layanan dan jenis kelamin.
      </p>

      <DataState
        isLoading={isLoading}
        error={error}
        empty={data.length === 0}
      />

      {hasData && (
        <>
          <p className="mt-4 text-theme-sm text-gray-500 dark:text-gray-400">
            Total:{" "}
            <span className="font-semibold text-gray-800 dark:text-white/90">
              {formatCount(total)}
            </span>{" "}
            kunjungan
          </p>
          <div className="custom-scrollbar mt-2 max-w-full overflow-x-auto">
            <div className="min-w-100">
              <ReactApexChart
                options={getPieOptions(
                  slices,
                  total,
                  theme === "dark",
                )}
                series={slices.map((slice) => slice.value)}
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

export function KunjunganPasienTable({
  data,
  isLoading,
  error,
}: KunjunganSectionProps) {
  const totals = useMemo(
    () =>
      data.reduce(
        (acc, row) => ({
          rajalLaki: acc.rajalLaki + row.rajalLaki,
          rajalPerempuan: acc.rajalPerempuan + row.rajalPerempuan,
          rajalTotal: acc.rajalTotal + row.rajalTotal,
          ranapLaki: acc.ranapLaki + row.ranapLaki,
          ranapPerempuan: acc.ranapPerempuan + row.ranapPerempuan,
          ranapTotal: acc.ranapTotal + row.ranapTotal,
          total: acc.total + row.total,
        }),
        {
          rajalLaki: 0,
          rajalPerempuan: 0,
          rajalTotal: 0,
          ranapLaki: 0,
          ranapPerempuan: 0,
          ranapTotal: 0,
          total: 0,
        },
      ),
    [data],
  );
  const hasData = !isLoading && !error && data.length > 0;

  return (
    <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white p-5 sm:p-6 dark:border-gray-800 dark:bg-white/3">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h3 className="text-lg font-semibold text-gray-800 dark:text-white/90">
            Kunjungan Pasien
          </h3>
          <p className="mt-1 text-theme-sm text-gray-500 dark:text-gray-400">
            Kunjungan rawat jalan dan rawat inap menurut fasilitas kesehatan.
          </p>
        </div>
        {hasData && (
          <p className="text-theme-sm text-gray-500 dark:text-gray-400">
            {data.length} fasilitas ·{" "}
            <span className="font-semibold text-gray-800 dark:text-white/90">
              {formatCount(totals.total)}
            </span>{" "}
            kunjungan
          </p>
        )}
      </div>

      <DataState
        isLoading={isLoading}
        error={error}
        empty={data.length === 0}
      />

      {hasData && (
        <div className="custom-scrollbar mt-5 overflow-auto">
          <table className="w-full min-w-200 text-left text-theme-sm">
            <thead className="sticky top-0 z-10 bg-white text-gray-500 dark:bg-gray-900 dark:text-gray-400">
              <tr className="border-b border-gray-100 dark:border-gray-800">
                <th className="sticky left-0 z-20 bg-white py-3 pr-4 font-medium dark:bg-gray-900">
                  Fasilitas Kesehatan
                </th>
                <th className="whitespace-nowrap px-2 py-3 text-right font-medium">
                  Rajal L
                </th>
                <th className="whitespace-nowrap px-2 py-3 text-right font-medium">
                  Rajal P
                </th>
                <th className="whitespace-nowrap px-2 py-3 text-right font-medium">
                  Rajal Total
                </th>
                <th className="whitespace-nowrap px-2 py-3 text-right font-medium">
                  Ranap L
                </th>
                <th className="whitespace-nowrap px-2 py-3 text-right font-medium">
                  Ranap P
                </th>
                <th className="whitespace-nowrap px-2 py-3 text-right font-medium">
                  Ranap Total
                </th>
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
                    {labelKunjungan(row)}
                  </td>
                  {(
                    [
                      ["rajalLaki", row.rajalLaki],
                      ["rajalPerempuan", row.rajalPerempuan],
                      ["rajalTotal", row.rajalTotal],
                      ["ranapLaki", row.ranapLaki],
                      ["ranapPerempuan", row.ranapPerempuan],
                      ["ranapTotal", row.ranapTotal],
                    ] as const
                  ).map(([key, value]) => (
                    <td
                      key={key}
                      className={`px-2 py-2.5 text-right ${
                        value === 0 ? "text-gray-400 dark:text-gray-600" : ""
                      }`}
                    >
                      {formatCount(value)}
                    </td>
                  ))}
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
                {(
                  [
                    ["rajalLaki", totals.rajalLaki],
                    ["rajalPerempuan", totals.rajalPerempuan],
                    ["rajalTotal", totals.rajalTotal],
                    ["ranapLaki", totals.ranapLaki],
                    ["ranapPerempuan", totals.ranapPerempuan],
                    ["ranapTotal", totals.ranapTotal],
                  ] as const
                ).map(([key, value]) => (
                  <td
                    key={key}
                    className="px-2 py-3 text-right font-semibold"
                  >
                    {formatCount(value)}
                  </td>
                ))}
                <td className="py-3 pl-2 text-right font-semibold">
                  {formatCount(totals.total)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}

      <p className="mt-3 text-theme-xs text-gray-400 dark:text-gray-500">
        Sumber: Tabel 5 Profil Kesehatan Kabupaten Situbondo 2026 (Dinas Kesehatan Kabupaten Situbondo, 2026).
      </p>
    </div>
  );
}
