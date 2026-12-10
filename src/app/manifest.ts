import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "QuestLog — Discipline Quest Tracker",
    short_name: "QuestLog",
    description:
      "Multi-frequency discipline quest board, progress summary, and focus timer.",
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
      { name: "Today's Quests", short_name: "Quests", url: "/" },
      { name: "Manage Quests", short_name: "Manage", url: "/quests" },
      { name: "Dashboard & Heatmap", short_name: "Dashboard", url: "/dashboard" },
    ],
  };
}
