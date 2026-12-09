import { KiaPageLayout } from "@/components/ecommerce/KiaBatch3";

// KIA → AKB: kematian neonatal, bayi, balita & penyebabnya (Tabel 33, 34, 36, 37).
export default function AkbPage() {
  return (
    <KiaPageLayout
      title="Angka Kematian Bayi (AKB)"
      description="Kematian neonatal, post-neonatal, bayi, dan anak balita per puskesmas Kabupaten Situbondo 2025, serta penyebab kematian neonatal dan anak balita."
      tables={[
        { table: "33", title: "Tabel 33 — Komplikasi neonatal" },
        { table: "34", title: "Tabel 34 — Kematian neonatal, post-neonatal, bayi, balita" },
        { table: "36", title: "Tabel 36 — Kematian neonatal menurut penyebab utama" },
        { table: "37", title: "Tabel 37 — Kematian anak balita menurut penyebab utama" },
      ]}
      chart={{
        table: "34",
        metricCode: "T34-kematian_neonatal_total",
        title: "Kematian Neonatal per Puskesmas",
        valueKind: "total",
        unit: "orang",
      }}
    />
  );
}
