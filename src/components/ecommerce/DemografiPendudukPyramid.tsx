import type { ApexOptions } from "apexcharts";
import { useMemo } from "react";
import ReactApexChart from "react-apexcharts";
import { useTheme } from "@/context/ThemeContext";
import type { PendudukAgeGroup } from "./profilkesApi";

interface DemografiPendudukPyramidProps {
  data: PendudukAgeGroup[];
  isLoading: boolean;
  error: string | null;
}

function formatCount(value: number): string {
  return value.toLocaleString("id-ID");
}

// Batas sumbu X dibulatkan ke kelipatan 5.000 / 10.000 agar tick rapi.
function axisMaxFor(data: PendudukAgeGroup[]): number {
  const largest = Math.max(
    ...data.flatMap(({ lakiLaki, perempuan }) => [
      lakiLaki ?? 0,
      perempuan ?? 0,
    ]),
    1,
  );
  const step = largest > 50_000 ? 10_000 : 5_000;
  return Math.ceil(largest / step) * step;
}

function getChartOptions(
  data: PendudukAgeGroup[],
  isDark: boolean,
): ApexOptions {
  const axisMax = axisMaxFor(data);
  const labelColor = isDark ? "#98a2b3" : "#6b7280";
  const gridColor = isDark ? "#1d2939" : "#e5e7eb";
  // ApexCharts menaruh kategori pertama di atas; balik agar kelompok
  // termuda berada di bawah seperti piramida penduduk standar.
  const chartRows = [...data].reverse();

  return {
    chart: {
      fontFamily: "Outfit, sans-serif",
      type: "bar",
      stacked: true,
      height: 420,
      toolbar: { show: false },
      background: "transparent",
      foreColor: labelColor,
    },
    colors: ["#465fff", "#9b8afb"],
    plotOptions: {
      bar: {
        horizontal: true,
        barHeight: "72%",
        borderRadius: 3,
        borderRadiusApplication: "end",
      },
    },
    dataLabels: { enabled: false },
    stroke: {
      width: 1,
      colors: [isDark ? "#101828" : "#ffffff"],
    },
    grid: {
      borderColor: gridColor,
      xaxis: { lines: { show: true } },
      yaxis: { lines: { show: false } },
    },
    legend: {
      position: "top",
      horizontalAlign: "left",
      fontFamily: "Outfit, sans-serif",
      labels: { colors: labelColor },
    },
    xaxis: {
      categories: chartRows.map(({ umur }) => umur),
      min: -axisMax,
      max: axisMax,
      tickAmount: 4,
      labels: {
        formatter: (value: string) =>
          Math.abs(Number(value)).toLocaleString("id-ID"),
        style: { colors: labelColor, fontFamily: "Outfit, sans-serif" },
      },
      axisBorder: { show: false },
      axisTicks: { show: false },
    },
    yaxis: {
      labels: {
        style: { colors: labelColor, fontFamily: "Outfit, sans-serif" },
      },
    },
    tooltip: {
      theme: isDark ? "dark" : "light",
      shared: false,
      y: {
        formatter: (value: number) => `${formatCount(Math.abs(value))} jiwa`,
      },
    },
  };
}

function getChartSeries(data: PendudukAgeGroup[]) {
  const chartRows = [...data].reverse();
  return [
    {
      name: "Laki-laki",
      data: chartRows.map(({ lakiLaki }) => -(lakiLaki ?? 0)),
    },
    {
      name: "Perempuan",
      data: chartRows.map(({ perempuan }) => perempuan ?? 0),
    },
  ];
}

// Piramida penduduk Kabupaten Situbondo.
// Sumber: tabel demografi_penduduk via /api/demography/penduduk.
export default function DemografiPendudukPyramid({
  data,
  isLoading,
  error,
}: DemografiPendudukPyramidProps) {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  const summary = useMemo(() => {
    let male = 0;
    let female = 0;
    for (const row of data) {
      male += row.lakiLaki ?? 0;
      female += row.perempuan ?? 0;
    }
    return {
      male,
      female,
      total: male + female,
      sexRatio: female > 0 ? (male / female) * 100 : null,
    };
  }, [data]);

  const hasData = !isLoading && !error && data.length > 0;
  const stats = [
    { label: "Laki-laki", value: hasData ? formatCount(summary.male) : "—" },
    { label: "Perempuan", value: hasData ? formatCount(summary.female) : "—" },
    {
      label: "Rasio Jenis Kelamin",
      value:
        hasData && summary.sexRatio !== null
          ? summary.sexRatio.toLocaleString("id-ID", {
              maximumFractionDigits: 1,
            })
          : "—",
      sub: "per 100 perempuan",
    },
    { label: "Total Penduduk", value: hasData ? formatCount(summary.total) : "—" },
  ];

  return (
    <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white p-5 sm:p-6 dark:border-gray-800 dark:bg-white/3">
      <div>
        <h3 className="text-lg font-semibold text-gray-800 dark:text-white/90">
          Piramida Penduduk
        </h3>
        <p className="mt-1 text-theme-sm text-gray-500 dark:text-gray-400">
          Distribusi penduduk Kabupaten Situbondo menurut kelompok umur dan
          jenis kelamin.
        </p>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="rounded-xl border border-gray-100 bg-gray-50 px-4 py-3 dark:border-gray-800 dark:bg-white/5"
          >
            <p className="text-theme-xs text-gray-500 dark:text-gray-400">
              {stat.label}
            </p>
            <p className="mt-1 text-lg font-semibold text-gray-800 dark:text-white/90">
              {stat.value}
            </p>
            {stat.sub && (
              <p className="text-theme-xs text-gray-400 dark:text-gray-500">
                {stat.sub}
              </p>
            )}
          </div>
        ))}
      </div>

      {isLoading && (
        <p className="py-20 text-center text-theme-sm text-gray-500 dark:text-gray-400">
          Memuat data penduduk...
        </p>
      )}

      {error && (
        <p className="py-20 text-center text-theme-sm text-error-500" role="alert">
          {error}
        </p>
      )}

      {!isLoading && !error && data.length === 0 && (
        <p className="py-20 text-center text-theme-sm text-gray-500 dark:text-gray-400">
          Data penduduk tidak tersedia.
        </p>
      )}

      {hasData && (
        <div className="custom-scrollbar mt-4 max-w-full overflow-x-auto">
          <div className="min-w-150 xl:min-w-full">
            <ReactApexChart
              options={getChartOptions(data, isDark)}
              series={getChartSeries(data)}
              type="bar"
              height={420}
            />
          </div>
        </div>
      )}

      {hasData && (
        <div className="mt-6 border-t border-gray-100 pt-5 dark:border-gray-800">
          <h4 className="text-theme-sm font-semibold text-gray-800 dark:text-white/90">
            Tabel Penduduk per Kelompok Umur
          </h4>
          <div className="custom-scrollbar mt-3 max-h-96 overflow-auto">
            <table className="w-full min-w-100 text-left text-theme-sm">
              <thead className="sticky top-0 border-b border-gray-100 bg-white text-gray-500 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-400">
                <tr>
                  <th className="pb-3 font-medium">Kelompok Umur</th>
                  <th className="pb-3 text-right font-medium">Laki-laki</th>
                  <th className="pb-3 text-right font-medium">Perempuan</th>
                  <th className="pb-3 text-right font-medium">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {data.map(({ umur, lakiLaki, perempuan, total }) => (
                  <tr key={umur} className="text-gray-700 dark:text-gray-300">
                    <td className="py-2.5 font-medium">{umur}</td>
                    <td className="py-2.5 text-right">
                      {lakiLaki === null ? "—" : formatCount(lakiLaki)}
                    </td>
                    <td className="py-2.5 text-right">
                      {perempuan === null ? "—" : formatCount(perempuan)}
                    </td>
                    <td className="py-2.5 text-right">
                      {total === null ? "—" : formatCount(total)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="border-t border-gray-200 text-gray-800 dark:border-gray-700 dark:text-white/90">
                <tr>
                  <td className="py-3 font-semibold">Total</td>
                  <td className="py-3 text-right font-semibold">
                    {formatCount(summary.male)}
                  </td>
                  <td className="py-3 text-right font-semibold">
                    {formatCount(summary.female)}
                  </td>
                  <td className="py-3 text-right font-semibold">
                    {formatCount(summary.total)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}

      <p className="mt-3 text-theme-xs text-gray-400 dark:text-gray-500">
        Sumber: Tabel 2 Profil Kesehatan Kabupaten Situbondo 2026 (Dinas Kesehatan Kabupaten Situbondo, 2026)
      </p>
    </div>
  );
}
