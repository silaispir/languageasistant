import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Mochi English",
    short_name: "Mochi",
    description: "Mochi ile İngilizce sohbet pratiği",
    start_url: "/chat",
    display: "standalone",
    background_color: "#ffe9f2",
    theme_color: "#ffb3d1",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
