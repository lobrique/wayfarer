import type { MetadataRoute } from "next";
import { DEFAULT_THEME, THEME_COLORS } from "@/components/theme";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Wayfarer",
    short_name: "Wayfarer",
    description: "Choose-your-own-adventure stories in worlds that remember you.",
    id: "/",
    start_url: "/",
    scope: "/",
    lang: "en",
    display: "standalone",
    background_color: THEME_COLORS[DEFAULT_THEME],
    theme_color: THEME_COLORS[DEFAULT_THEME],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
