import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "QuestLog — Catatan Disiplin & Keuangan",
    short_name: "QuestLog",
    description:
      "Catatan tugas harian, statistik progres, timer fokus, dan keuangan pribadi.",
    start_url: "/",
    display: "standalone",
    background_color: "#000000",
    theme_color: "#000000",
    orientation: "portrait",
    icons: [
      {
        src: "/icons/icon-192.svg",
        sizes: "192x192",
        type: "image/svg+xml",
        purpose: "maskable",
      },
      {
        src: "/icons/icon-512.svg",
        sizes: "512x512",
        type: "image/svg+xml",
        purpose: "maskable",
      },
    ],
    shortcuts: [
      { name: "Tugas Hari Ini", short_name: "Tugas", url: "/" },
      { name: "Kelola Tugas", short_name: "Kelola", url: "/quests" },
      { name: "Statistik & Kalender", short_name: "Statistik", url: "/dashboard" },
    ],
  };
}
