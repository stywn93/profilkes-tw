import { KiaPageLayout } from "@/components/ecommerce/KiaBatch3";

// KIA → K1 dan K6: pelayanan ibu hamil, bersalin, nifas, KB & komplikasi
// kebidanan (Tabel 26-32).
export default function K1K6Page() {
  return (
    <KiaPageLayout
      title="K1 dan K6"
      description="Cakupan pelayanan ibu hamil (K1), ibu bersalin dan nifas (K6, KF), imunisasi Td, suplementasi gizi, KB aktif, dan komplikasi kebidanan per puskesmas Kabupaten Situbondo 2025."
      tables={[
        { table: "26", title: "Tabel 26 — Cakupan pelayanan ibu hamil, bersalin, nifas" },
        { table: "27", title: "Tabel 27 — Cakupan imunisasi Td pada WUS / ibu hamil" },
        { table: "28", title: "Tabel 28 — Suplementasi gizi ibu hamil & remaja putri" },
        { table: "29", title: "Tabel 29 — KB aktif metode modern" },
        { table: "30", title: "Tabel 30 — PUS 4T & ALKI peserta KB aktif" },
        { table: "31", title: "Tabel 31 — KB pasca persalinan" },
        { table: "32", title: "Tabel 32 — Komplikasi kebidanan" },
      ]}
      chart={{
        table: "26",
        metricCode: "T26-k1_pct",
        title: "Cakupan K1 per Puskesmas",
        valueKind: "percentage",
        unit: "%",
      }}
    />
  );
}
