import PageMeta from "@/components/common/PageMeta";
import {
  SaranaFasilitasBarChart,
  SaranaFasilitasPieChart,
  SaranaFasilitasTable,
} from "@/components/ecommerce/SaranaFasilitas";
import {
  fetchSaranaFasilitas,
  type SaranaFasilitasRow,
} from "@/components/ecommerce/profilkesApi";
import { useEffect, useMemo, useState } from "react";

function fmt(value: number): string {
  return value.toLocaleString("id-ID");
}

// Fasilitas Kesehatan — ringkasan sarana, chart, dan tabel per kepemilikan.
// Sumber data: tabel sarana_fasilitas_kesehatan via /api/facilities/sarana.
export default function FasilitasKesehatanPage() {
  const [data, setData] = useState<SaranaFasilitasRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    let isActive = true;

    fetchSaranaFasilitas(controller.signal)
      .then((rows) => {
        if (isActive) setData(rows);
      })
      .catch((err: unknown) => {
        if (!isActive || (err instanceof Error && err.name === "AbortError")) return;
        setError(
          err instanceof Error
            ? err.message
            : "Gagal memuat data sarana kesehatan.",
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

  const summary = useMemo(() => {
    let total = 0;
    let puskesmas = 0;
    let rumahSakit = 0;
    let apotek = 0;

    for (const row of data) {
      total += row.total;
      const name = row.fasilitasKesehatan.trim().toUpperCase();
      if (name.startsWith("PUSKESMAS")) puskesmas += row.total;
      if (name.startsWith("RUMAH SAKIT")) rumahSakit += row.total;
      if (name === "APOTEK" || name === "TOKO OBAT") apotek += row.total;
    }

    return { total, puskesmas, rumahSakit, apotek };
  }, [data]);

  const hasData = !isLoading && !error && data.length > 0;
  const cards = [
    {
      label: "Total Sarana",
      value: hasData ? fmt(summary.total) : "—",
      sub: `${data.length || 29} jenis fasilitas`,
    },
    {
      label: "Puskesmas",
      value: hasData ? fmt(summary.puskesmas) : "—",
      sub: "rawat inap, non rawat inap, keliling, pembantu",
    },
    {
      label: "Rumah Sakit",
      value: hasData ? fmt(summary.rumahSakit) : "—",
      sub: "umum & khusus",
    },
    {
      label: "Apotek & Toko Obat",
      value: hasData ? fmt(summary.apotek) : "—",
      sub: "sarana pelayanan kefarmasian",
    },
  ];

  return (
    <>
      <PageMeta
        title="Fasilitas Kesehatan | Profil Kesehatan Kabupaten Situbondo 2025"
        description="Sarana fasilitas kesehatan Kabupaten Situbondo 2025 — jumlah sarana menurut jenis dan kepemilikan."
      />
      <div className="grid grid-cols-12 gap-4 md:gap-6">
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
          <SaranaFasilitasBarChart
            data={data}
            isLoading={isLoading}
            error={error}
          />
        </div>

        <div className="col-span-12 xl:col-span-5">
          <SaranaFasilitasPieChart
            data={data}
            isLoading={isLoading}
            error={error}
          />
        </div>

        <div className="col-span-12">
          <SaranaFasilitasTable
            data={data}
            isLoading={isLoading}
            error={error}
          />
        </div>
      </div>
    </>
  );
}
