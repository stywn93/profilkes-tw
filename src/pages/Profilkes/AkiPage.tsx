import { KiaPageLayout } from "@/components/ecommerce/KiaBatch3";

// KIA → AKI: kelahiran, kematian ibu & penyebabnya (Tabel 21, 23, 25).
export default function AkiPage() {
  return (
    <KiaPageLayout
      title="Angka Kematian Ibu (AKI)"
      description="Kematian ibu hamil, bersalin, dan nifas per puskesmas Kabupaten Situbondo 2025, serta penyebab kematian ibu."
      tables={[
        { table: "21", title: "Tabel 21 — Jumlah kelahiran menurut jenis kelamin" },
        { table: "23", title: "Tabel 23 — Jumlah kematian ibu" },
        { table: "25", title: "Tabel 25 — Jumlah kematian ibu menurut penyebab" },
      ]}
      chart={{
        table: "23",
        metricCode: "T23-kematian_ibu_total",
        title: "Kematian Ibu per Puskesmas",
        valueKind: "total",
        unit: "orang",
      }}
    />
  );
}
