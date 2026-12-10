import PageMeta from "@/components/common/PageMeta";
import DemografiPendidikanChart from "@/components/ecommerce/DemografiPendidikanChart";
import DemografiPendudukPyramid from "@/components/ecommerce/DemografiPendudukPyramid";
import {
  fetchPendidikan,
  fetchPenduduk,
  fetchWilayah,
  type PendidikanRow,
  type PendudukAgeGroup,
  type WilayahDistrict,
} from "@/components/ecommerce/profilkesApi";
import SitubondoDistrictMap from "@/components/maps/SitubondoDistrictMap";
import { useEffect, useMemo, useState } from "react";

function fmt(value: number, digits = 0): string {
  return value.toLocaleString("id-ID", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

// Gambaran Umum — ringkasan wilayah dan peta kecamatan Situbondo.
// Sumber data: tabel demografi_wilayah (17 kecamatan) via /api/demography/wilayah.
export default function GambaranUmumPage() {
  const [data, setData] = useState<WilayahDistrict[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pendudukData, setPendudukData] = useState<PendudukAgeGroup[]>([]);
  const [pendudukIsLoading, setPendudukIsLoading] = useState(true);
  const [pendudukError, setPendudukError] = useState<string | null>(null);
  const [pendidikanData, setPendidikanData] = useState<PendidikanRow[]>([]);
  const [pendidikanIsLoading, setPendidikanIsLoading] = useState(true);
  const [pendidikanError, setPendidikanError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    let isActive = true;
    const isAbort = (err: unknown) =>
      !isActive || (err instanceof Error && err.name === "AbortError");

    fetchWilayah(controller.signal)
      .then((rows) => {
        if (isActive) setData(rows);
      })
      .catch((err: unknown) => {
        if (isAbort(err)) return;
        setError(
          err instanceof Error ? err.message : "Gagal memuat data wilayah.",
        );
      })
      .finally(() => {
        if (isActive) setIsLoading(false);
      });

    fetchPenduduk(controller.signal)
      .then((rows) => {
        if (isActive) setPendudukData(rows);
      })
      .catch((err: unknown) => {
        if (isAbort(err)) return;
        setPendudukError(
          err instanceof Error ? err.message : "Gagal memuat data penduduk.",
        );
      })
      .finally(() => {
        if (isActive) setPendudukIsLoading(false);
      });

    fetchPendidikan(controller.signal)
      .then((rows) => {
        if (isActive) setPendidikanData(rows);
      })
      .catch((err: unknown) => {
        if (isAbort(err)) return;
        setPendidikanError(
          err instanceof Error ? err.message : "Gagal memuat data pendidikan.",
        );
      })
      .finally(() => {
        if (isActive) setPendidikanIsLoading(false);
      });

    return () => {
      isActive = false;
      controller.abort();
    };
  }, []);

  const totals = useMemo(
    () =>
      data.reduce(
        (acc, row) => ({
          luas: acc.luas + (row.luasWilayah ?? 0),
          penduduk: acc.penduduk + (row.jumlahPenduduk ?? 0),
          rumahTangga: acc.rumahTangga + (row.jumlahRumahTangga ?? 0),
          desa: acc.desa + (row.jumlahDesa ?? 0),
        }),
        { luas: 0, penduduk: 0, rumahTangga: 0, desa: 0 },
      ),
    [data],
  );

  const hasData = !isLoading && !error && data.length > 0;
  const cards = [
    {
      label: "Luas Wilayah",
      value: hasData ? `${fmt(totals.luas, 2)} km²` : "—",
      sub: `Total ${data.length || 17} kecamatan`,
    },
    {
      label: "Jumlah Penduduk",
      value: hasData ? fmt(totals.penduduk) : "—",
      sub: "jiwa",
    },
    {
      label: "Jumlah Rumah Tangga",
      value: hasData ? fmt(totals.rumahTangga) : "—",
      sub: "rumah tangga",
    },
    {
      label: "Jumlah Desa",
      value: hasData ? fmt(totals.desa) : "—",
      sub: "desa",
    },
  ];

  return (
    <>
      <PageMeta
        title="Gambaran Umum | Profil Kesehatan Kabupaten Situbondo 2025"
        description="Gambaran umum Kabupaten Situbondo 2025 — luas wilayah, jumlah penduduk, rumah tangga, dan desa per kecamatan."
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

        <div className="col-span-12">
          <SitubondoDistrictMap
            data={data}
            isLoading={isLoading}
            error={error}
          />
        </div>

        <div className="col-span-12">
          <DemografiPendudukPyramid
            data={pendudukData}
            isLoading={pendudukIsLoading}
            error={pendudukError}
          />
        </div>

        <div className="col-span-12">
          <DemografiPendidikanChart
            data={pendidikanData}
            isLoading={pendidikanIsLoading}
            error={pendidikanError}
          />
        </div>
      </div>
    </>
  );
}
