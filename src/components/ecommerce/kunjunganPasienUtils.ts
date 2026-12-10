import type { KunjunganPasienRow } from "./profilkesApi";

export type KunjunganKategori = "puskesmas" | "klinik" | "rumahSakit";

export const KUNJUNGAN_KATEGORI: { key: KunjunganKategori; label: string }[] = [
  { key: "puskesmas", label: "Puskesmas" },
  { key: "klinik", label: "Klinik" },
  { key: "rumahSakit", label: "Rumah Sakit" },
];

// 51 baris sumber terdiri dari puskesmas kecamatan (huruf kapital),
// klinik (prefix "Klinik"), dan rumah sakit (prefix "RS"/"RSUD"/"RSIA").
export function kategoriKunjungan(fasilitas: string): KunjunganKategori {
  const name = fasilitas.trim().toUpperCase();
  if (name.startsWith("KLINIK")) return "klinik";
  if (name.startsWith("RS")) return "rumahSakit";
  return "puskesmas";
}

export function labelKunjungan(row: KunjunganPasienRow): string {
  const name = row.fasilitasKesehatan.trim();
  if (kategoriKunjungan(name) !== "puskesmas") return name;
  const title = name
    .toLowerCase()
    .replace(/\b\w/g, (char) => char.toUpperCase());
  return `Puskesmas ${title}`;
}
