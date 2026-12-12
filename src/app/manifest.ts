import type { MetadataRoute } from "next";
import { withBase } from "@/lib/base";

/**
 * Lets a family put Aasra on the home screen: it then opens full-screen with its own icon, like an app.
 * Paths carry the GitHub Pages base path (/aasravaani) when the static demo is built.
 */
export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "AasraVaani",
    short_name: "Aasra",
    description:
      "Speak in Hindi, Tamil or English. Aasra checks the passbook for PMSBY / PMJJBY cover and fills the official claim form.",
    lang: "hi",
    start_url: withBase("/"),
    scope: withBase("/"),
    display: "standalone",
    orientation: "portrait",
    background_color: "#e4ebe1",
    theme_color: "#e4ebe1",
    categories: ["finance", "utilities"],
    icons: [
      { src: withBase("/icons/icon-192.png"), sizes: "192x192", type: "image/png", purpose: "any" },
      { src: withBase("/icons/icon-512.png"), sizes: "512x512", type: "image/png", purpose: "any" },
      { src: withBase("/icons/maskable-512.png"), sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "File a claim", short_name: "Claim", url: withBase("/") },
      { name: "Voice only, for someone who cannot see the screen well", short_name: "Voice only", url: withBase("/?voice=1") },
      { name: "Check cover or join", short_name: "Chat", url: withBase("/chat/") },
    ],
  };
}
