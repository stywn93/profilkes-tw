import { KiaPageLayout } from "@/components/ecommerce/KiaBatch3";

// KIA → BBLR: BBLR & prematur, kunjungan neonatal, IMD & ASI eksklusif
// (Tabel 38, 39, 40).
export default function BblrPage() {
  return (
    <KiaPageLayout
      title="Berat Bayi Lahir Rendah (BBLR)"
      description="BBLR dan prematur, kunjungan neonatal (KN1, KN lengkap, screening hipotiroid), serta IMD dan ASI eksklusif per puskesmas Kabupaten Situbondo 2025."
      tables={[
        { table: "38", title: "Tabel 38 — BBLR & prematur" },
        { table: "39", title: "Tabel 39 — Kunjungan neonatal" },
        { table: "40", title: "Tabel 40 — IMD & ASI eksklusif" },
      ]}
      chart={{
        table: "38",
        metricCode: "T38-bblr_total_pct",
        title: "BBLR (%) per Puskesmas",
        valueKind: "percentage",
        unit: "%",
      }}
    />
  );
}
