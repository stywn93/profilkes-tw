import PageMeta from "@/components/common/PageMeta";
import {
  KunjunganPasienBarChart,
  KunjunganPasienPieChart,
  KunjunganPasienTable,
} from "@/components/ecommerce/KunjunganPasien";
import {
  KUNJUNGAN_KATEGORI,
  kategoriKunjungan,
  type KunjunganKategori,
} from "@/components/ecommerce/kunjunganPasienUtils";
import {
  fetchKunjunganPasien,
  type KunjunganPasienRow,
} from "@/components/ecommerce/profilkesApi";
import { useEffect, useMemo, useState } from "react";

type FilterKey = "semua" | KunjunganKategori;

function fmt(value: number): string {
  return value.toLocaleString("id-ID");
}

// Kunjungan Pasien — ringkasan, chart, dan tabel kunjungan rajal/ranap.
// Sumber data: tabel sarana_kunjungan_pasien via /api/facilities/visits.
export default function KunjunganPasienPage() {
  const [data, setData] = useState<KunjunganPasienRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<FilterKey>("semua");

  useEffect(() => {
    const controller = new AbortController();
    let isActive = true;

    fetchKunjunganPasien(controller.signal)
      .then((rows) => {
        if (isActive) setData(rows);
      })
      .catch((err: unknown) => {
        if (!isActive || (err instanceof Error && err.name === "AbortError")) return;
        setError(
          err instanceof Error
            ? err.message
            : "Gagal memuat data kunjungan pasien.",
        );
      })
      .finally(() => {
        if (isActive) setIsLoading(false);
      });

    return () => {
      isActive = false;
      controller.abort();
    };
  }, []);

  const counts = useMemo(() => {
    const result: Record<FilterKey, number> = {
      semua: data.length,
      puskesmas: 0,
      klinik: 0,
      rumahSakit: 0,
    };
    for (const row of data) {
      result[kategoriKunjungan(row.fasilitasKesehatan)] += 1;
    }
    return result;
  }, [data]);

  const filteredData = useMemo(
    () =>
      filter === "semua"
        ? data
        : data.filter(
            (row) => kategoriKunjungan(row.fasilitasKesehatan) === filter,
          ),
    [data, filter],
  );

  const summary = useMemo(() => {
    let total = 0;
    let rajal = 0;
    let rajalLaki = 0;
    let rajalPerempuan = 0;
    let ranap = 0;
    let ranapLaki = 0;
    let ranapPerempuan = 0;
    let active = 0;

    for (const row of filteredData) {
      total += row.total;
      rajal += row.rajalTotal;
      rajalLaki += row.rajalLaki;
      rajalPerempuan += row.rajalPerempuan;
      ranap += row.ranapTotal;
      ranapLaki += row.ranapLaki;
      ranapPerempuan += row.ranapPerempuan;
      if (row.total > 0) active += 1;
    }

    return {
      total,
      rajal,
      rajalLaki,
      rajalPerempuan,
      ranap,
      ranapLaki,
      ranapPerempuan,
      active,
    };
  }, [filteredData]);

  const hasData = !isLoading && !error && filteredData.length > 0;
  const cards = [
    {
      label: "Total Kunjungan",
      value: hasData ? fmt(summary.total) : "—",
      sub: `${filteredData.length} fasilitas`,
    },
    {
      label: "Rawat Jalan",
      value: hasData ? fmt(summary.rajal) : "—",
      sub: hasData
        ? `L ${fmt(summary.rajalLaki)} · P ${fmt(summary.rajalPerempuan)}`
        : "—",
    },
    {
      label: "Rawat Inap",
      value: hasData ? fmt(summary.ranap) : "—",
      sub: hasData
        ? `L ${fmt(summary.ranapLaki)} · P ${fmt(summary.ranapPerempuan)}`
        : "—",
    },
    {
      label: "Fasilitas Aktif",
      value: hasData ? `${summary.active} / ${filteredData.length}` : "—",
      sub: "fasilitas dengan kunjungan",
    },
  ];

  const filters: { key: FilterKey; label: string }[] = [
    { key: "semua", label: "Semua" },
    ...KUNJUNGAN_KATEGORI,
  ];

  return (
    <>
      <PageMeta
        title="Kunjungan Pasien | Profil Kesehatan Kabupaten Situbondo 2025"
        description="Kunjungan pasien Kabupaten Situbondo 2025 — rawat jalan dan rawat inap per fasilitas kesehatan."
      />
      <div className="grid grid-cols-12 gap-4 md:gap-6">
        <div className="col-span-12 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-lg font-semibold text-gray-800 dark:text-white/90">
              Kunjungan Pasien
            </h1>
            <p className="mt-1 text-theme-sm text-gray-500 dark:text-gray-400">
              Kunjungan rawat jalan dan rawat inap menurut fasilitas kesehatan.
            </p>
          </div>

          <div
            className="flex flex-wrap gap-2"
            role="group"
            aria-label="Filter kategori fasilitas"
          >
            {filters.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setFilter(item.key)}
                aria-pressed={filter === item.key}
                className={`rounded-full border px-3 py-1.5 text-theme-xs font-medium transition ${
                  filter === item.key
                    ? "border-brand-500 bg-brand-500 text-white"
                    : "border-gray-300 text-gray-600 hover:border-brand-300 hover:text-brand-500 dark:border-gray-700 dark:text-gray-300 dark:hover:border-brand-500"
                }`}
              >
                {item.label}
                {!isLoading && !error ? ` (${counts[item.key]})` : ""}
              </button>
            ))}
          </div>
        </div>

        <div className="col-span-12 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4 md:gap-6">
          {cards.map((card) => (
            <div
              key={card.label}
              className="rounded-2xl border border-gray-200 bg-white p-5 md:p-6 dark:border-gray-800 dark:bg-white/3"
            >
              <span className="text-sm text-gray-500 dark:text-gray-400">
                {card.label}
              </span>
              <h4 className="mt-2 text-title-sm font-bold text-gray-800 dark:text-white/90">
                {card.value}
              </h4>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                {card.sub}
              </p>
            </div>
          ))}
        </div>

        <div className="col-span-12 xl:col-span-7">
          <KunjunganPasienBarChart
            data={filteredData}
            isLoading={isLoading}
            error={error}
          />
        </div>

        <div className="col-span-12 xl:col-span-5">
          <KunjunganPasienPieChart
            data={filteredData}
            isLoading={isLoading}
            error={error}
          />
        </div>

        <div className="col-span-12">
          <KunjunganPasienTable
            data={filteredData}
            isLoading={isLoading}
            error={error}
          />
        </div>
      </div>
    </>
  );
}
