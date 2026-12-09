import type { NextConfig } from "next";

/**
 * Two builds from the same code:
 * - `npm run build` (default): the full app with its API routes, for a server with Sarvam / Wispr keys.
 * - `PAGES=1 NEXT_PUBLIC_BASE_PATH=/aasravaani npm run build`: a static export for the GitHub Pages demo.
 *   It has no API routes (CI removes them first), so the app runs exactly as it does with no keys:
 *   the example families, the browser's own speech, and typing.
 */
const pages = process.env.PAGES === "1";

const nextConfig: NextConfig = pages
  ? {
      output: "export",
      basePath: process.env.NEXT_PUBLIC_BASE_PATH || undefined,
      images: { unoptimized: true },
      // Export /chat as chat/index.html. Without it the export has both chat.html and a chat/ folder
      // (Next's segment data), and a static host can redirect /chat into the folder, which has no page.
      trailingSlash: true,
    }
  : {
      async headers() {
        return [
          {
            source: "/(.*)",
            headers: [
              { key: "X-Content-Type-Options", value: "nosniff" },
              { key: "Referrer-Policy", value: "no-referrer" },
              { key: "Permissions-Policy", value: "microphone=(self), camera=(self)" },
            ],
          },
        ];
      },
    };

export default nextConfig;
