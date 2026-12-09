import type { ApexOptions } from "apexcharts";
import PageMeta from "@/components/common/PageMeta";
import {
  fetchKiaSummary,
  fetchKiaTable,
  type KiaSummary,
  type KiaTableRow,
} from "@/components/ecommerce/profilkesApi";
import { useEffect, useMemo, useState } from "react";
import ReactApexChart from "react-apexcharts";

// Batch 3A (2026-11-25): KIA — Tabel 21-40 (Seksi KIA, Profilkes 2025).
// Pola sama seperti SdmkBatch2.tsx: halaman mengambil datanya sendiri lewat
// /api/kia/summary (angka kunci kabupaten) dan /api/kia/table (per puskesmas).
// Nilai yang di-flag di seed ("perlu konfirmasi Dinkes") tampil apa adanya
// dengan badge, sesuai aturan default Batch 1.

export interface KiaTableDef {
  table: string;
  title: string;
}

function fmt(value: number | null, digits = 0): string {
  if (value === null || value === undefined) return "—";
  return value.toLocaleString("id-ID", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

function Flag({ flag }: { flag: string | null }) {
  if (!flag) return null;
  return (
    <span
      className="ms-1 inline-block rounded bg-amber-100 px-1.5 py-0.5 text-[11px] font-medium text-amber-800 dark:bg-amber-900/40 dark:text-amber-300"
      title="Nilai dari sumber Excel meragukan — perlu konfirmasi Dinkes"
    >
      ⚠ perlu konfirmasi
    </span>
  );
}

function Card({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white px-5 pt-5 pb-5 sm:px-6 sm:pt-6 dark:border-gray-800 dark:bg-white/3">
      <h3 className="text-lg font-semibold text-gray-800 dark:text-white/90">
        {title}
      </h3>
      <p className="mt-1 text-theme-sm text-gray-500 dark:text-gray-400">
        {subtitle}
      </p>
      {children}
    </div>
  );
}

export function KiaSummaryCards({
  data,
  isLoading,
  error,
}: {
  data: KiaSummary | null;
  isLoading: boolean;
  error: string | null;
}) {
  if (isLoading) {
    return (
      <div className="col-span-12">
        <p className="py-10 text-center text-theme-sm text-gray-500 dark:text-gray-400">
          Memuat ringkasan KIA...
        </p>
      </div>
    );
  }
  if (error) {
    return (
      <div className="col-span-12">
        <p className="py-10 text-center text-theme-sm text-error-500" role="alert">
          {error}
        </p>
      </div>
    );
  }
  if (!data) return null;
  const cards = [
    {
      label: "Jumlah Kelahiran",
      value: fmt(data.births.total),
      sub: `Hidup ${fmt(data.births.liveBirths)} · Mati ${fmt(data.births.stillbirths)}`,
    },
    {
      label: "Kematian Ibu",
      value: fmt(data.maternalDeaths.total),
      sub: `Hamil ${fmt(data.maternalDeaths.pregnant)} · Bersalin ${fmt(data.maternalDeaths.childbirth)} · Nifas ${fmt(data.maternalDeaths.postpartum)}`,
    },
    {
      label: "Cakupan K1",
      value: `${fmt(data.coverage.k1Pct, 2)}%`,
      sub: `K6 ${fmt(data.coverage.k6Pct, 2)}% · Persalinan fasyankes ${fmt(data.coverage.facilityDeliveryPct, 2)}%`,
    },
    {
      label: "Kematian Bayi",
      value: fmt(data.infantDeaths.infant),
      sub: `Neonatal ${fmt(data.infantDeaths.neonatal)} · Anak balita ${fmt(data.infantDeaths.underFive)}`,
    },
  ];
  return (
    <div className="col-span-12 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4 md:gap-6">
      {cards.map((c) => (
        <div
          key={c.label}
          className="rounded-2xl border border-gray-200 bg-white p-5 md:p-6 dark:border-gray-800 dark:bg-white/3"
        >
          <span className="text-sm text-gray-500 dark:text-gray-400">{c.label}</span>
          <h4 className="mt-2 text-title-sm font-bold text-gray-800 dark:text-white/90">
            {c.value}
          </h4>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{c.sub}</p>
        </div>
      ))}
    </div>
  );
}

export function KiaBarChart({
  title,
  subtitle,
  rows,
  metricCode,
  valueKind,
  unit,
  isLoading,
  error,
}: {
  title: string;
  subtitle: string;
  rows: KiaTableRow[];
  metricCode: string;
  valueKind: "total" | "percentage";
  unit: string;
  isLoading: boolean;
  error: string | null;
}) {
  const facilities = rows.filter(
    (r) => r.regionType === "puskesmas" && r.metricCode === metricCode,
  );
  const values = facilities.map((r) =>
    valueKind === "percentage" ? r.percentage : r.total,
  );
  const options: ApexOptions = {
    chart: { fontFamily: "Outfit, sans-serif", type: "bar", height: 480, toolbar: { show: false } },
    colors: ["#465fff"],
    plotOptions: { bar: { horizontal: true, barHeight: "70%" } },
    dataLabels: { enabled: false },
    xaxis: {
      categories: facilities.map((r) =>
        r.regionName.length > 30 ? `${r.regionName.slice(0, 30)}…` : r.regionName,
      ),
    },
    tooltip: {
      y: {
        formatter: (value: number) =>
          `${value.toLocaleString("id-ID", { maximumFractionDigits: 2 })} ${unit}`,
      },
    },
  };
  return (
    <Card title={title} subtitle={subtitle}>
      {isLoading && (
        <p className="py-20 text-center text-theme-sm text-gray-500 dark:text-gray-400">
          Memuat chart...
        </p>
      )}
      {error && (
        <p className="py-20 text-center text-theme-sm text-error-500" role="alert">
          {error}
        </p>
      )}
      {!isLoading && !error && facilities.length > 0 && (
        <ReactApexChart
          options={options}
          series={[
            {
              name: title,
              data: values.map((v) => v ?? 0),
            },
          ]}
          type="bar"
          height={480}
        />
      )}
    </Card>
  );
}

export function KiaTableViewer({ tables }: { tables: KiaTableDef[] }) {
  const [selectedTable, setSelectedTable] = useState(tables[0].table);
  const [rows, setRows] = useState<KiaTableRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    let isActive = true;
    setIsLoading(true);
    setError(null);
    fetchKiaTable(selectedTable, controller.signal)
      .then((data) => {
        if (isActive) setRows(data);
      })
      .catch((err: unknown) => {
        if (isActive && !(err instanceof Error && err.name === "AbortError")) {
          setError(err instanceof Error ? err.message : "Unable to load KIA table data.");
        }
      })
      .finally(() => {
        if (isActive) setIsLoading(false);
      });
    return () => {
      isActive = false;
      controller.abort();
    };
  }, [selectedTable]);

  const metrics = useMemo(() => {
    const seen = new Map<string, string>();
    for (const r of rows) {
      if (!seen.has(r.metricCode)) seen.set(r.metricCode, r.metricName);
    }
    return [...seen.entries()].map(([code, name]) => ({ code, name }));
  }, [rows]);
  const facilities = useMemo(
    () => rows.filter((r) => r.regionType === "puskesmas"),
    [rows],
  );
  const facilityNames = useMemo(
    () => [...new Set(facilities.map((r) => r.regionName))],
    [facilities],
  );
  const totalRows = useMemo(
    () => rows.filter((r) => r.regionType === "total"),
    [rows],
  );
  const selectedDef = tables.find((t) => t.table === selectedTable) ?? tables[0];

  const cell = (facility: string, metricCode: string, isTotalRow: boolean) => {
    const row = rows.find(
      (r) => r.regionName === facility && r.metricCode === metricCode,
    );
    if (!row) return <span className="text-gray-400">—</span>;
    const value =
      row.percentage !== null
        ? `${fmt(row.percentage, 2)}%`
        : fmt(row.total, 2);
    return (
      <span className={isTotalRow ? "font-semibold" : "font-medium"}>
        {value}
        <Flag flag={row.dataQualityFlag} />
      </span>
    );
  };

  return (
    <Card
      title="Data per Puskesmas"
      subtitle={`${selectedDef.title} — 20 puskesmas, 2025. Nilai % tampil dengan 2 desimal; nilai yang ditandai ⚠ perlu konfirmasi Dinkes.`}
    >
      <div className="mt-4 flex flex-wrap gap-2">
        {tables.map((t) => (
          <button
            key={t.table}
            onClick={() => setSelectedTable(t.table)}
            className={`rounded-full border px-3 py-1 text-sm ${t.table === selectedTable ? "border-brand-500 bg-brand-500 text-white" : "border-gray-300 text-gray-600 dark:border-gray-700 dark:text-gray-300"}`}
          >
            Tabel {t.table}
          </button>
        ))}
      </div>
      {isLoading && (
        <p className="py-20 text-center text-theme-sm text-gray-500 dark:text-gray-400">
          Memuat data puskesmas...
        </p>
      )}
      {error && (
        <p className="py-20 text-center text-theme-sm text-error-500" role="alert">
          {error}
        </p>
      )}
      {!isLoading && !error && rows.length > 0 && (
        <div className="custom-scrollbar mt-5 max-h-120 overflow-auto">
          <table className="w-full min-w-200 text-left text-theme-sm">
            <thead className="sticky top-0 border-b border-gray-100 bg-white text-gray-500 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-400">
              <tr>
                <th className="pb-3 font-medium">Puskesmas</th>
                <th className="pb-3 font-medium">Kecamatan</th>
                {metrics.map((m) => (
                  <th key={m.code} className="pb-3 text-right font-medium">
                    {m.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {facilityNames.map((name) => {
                const first = facilities.find((r) => r.regionName === name);
                return (
                  <tr key={name} className="text-gray-700 dark:text-gray-300">
                    <td className="py-3 font-medium">{name}</td>
                    <td className="py-3">{first?.section ?? "—"}</td>
                    {metrics.map((m) => (
                      <td key={m.code} className="py-3 text-right">
                        {cell(name, m.code, false)}
                      </td>
                    ))}
                  </tr>
                );
              })}
              {totalRows.length > 0 && (
                <tr className="font-semibold text-gray-800 dark:text-white">
                  <td className="py-3">TOTAL</td>
                  <td className="py-3">Kabupaten</td>
                  {metrics.map((m) => (
                    <td key={m.code} className="py-3 text-right">
                      {cell("TOTAL", m.code, true)}
                    </td>
                  ))}
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

export interface KiaChartDef {
  table: string;
  metricCode: string;
  title: string;
  valueKind: "total" | "percentage";
  unit: string;
}

// Layout bersama halaman KIA 3A: kartu ringkasan + 1 chart + tabel per puskesmas.
export function KiaPageLayout({
  title,
  description,
  tables,
  chart,
}: {
  title: string;
  description: string;
  tables: KiaTableDef[];
  chart: KiaChartDef;
}) {
  const [summary, setSummary] = useState<KiaSummary | null>(null);
  const [summaryIsLoading, setSummaryIsLoading] = useState(true);
  const [summaryError, setSummaryError] = useState<string | null>(null);
  const [chartRows, setChartRows] = useState<KiaTableRow[]>([]);
  const [chartIsLoading, setChartIsLoading] = useState(true);
  const [chartError, setChartError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    let isActive = true;
    fetchKiaSummary(controller.signal)
      .then((data) => {
        if (isActive) setSummary(data);
      })
      .catch((err: unknown) => {
        if (isActive && !(err instanceof Error && err.name === "AbortError")) {
          setSummaryError(err instanceof Error ? err.message : "Unable to load KIA summary.");
        }
      })
      .finally(() => {
        if (isActive) setSummaryIsLoading(false);
      });
    return () => {
      isActive = false;
      controller.abort();
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let isActive = true;
    setChartIsLoading(true);
    setChartError(null);
    fetchKiaTable(chart.table, controller.signal)
      .then((data) => {
        if (isActive) setChartRows(data);
      })
      .catch((err: unknown) => {
        if (isActive && !(err instanceof Error && err.name === "AbortError")) {
          setChartError(err instanceof Error ? err.message : "Unable to load KIA chart data.");
        }
      })
      .finally(() => {
        if (isActive) setChartIsLoading(false);
      });
    return () => {
      isActive = false;
      controller.abort();
    };
  }, [chart.table]);

  return (
    <>
      <PageMeta
        title={`${title} | Profil Kesehatan Kabupaten Situbondo 2025`}
        description={description}
      />
      <div className="grid grid-cols-12 gap-4 md:gap-6">
        <KiaSummaryCards data={summary} isLoading={summaryIsLoading} error={summaryError} />

        <div className="col-span-12">
          <KiaBarChart
            title={chart.title}
            subtitle="Per puskesmas, 2025"
            rows={chartRows}
            metricCode={chart.metricCode}
            valueKind={chart.valueKind}
            unit={chart.unit}
            isLoading={chartIsLoading}
            error={chartError}
          />
        </div>

        <div className="col-span-12">
          <KiaTableViewer tables={tables} />
        </div>
      </div>
    </>
  );
}
