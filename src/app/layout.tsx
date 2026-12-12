import type { Metadata, Viewport } from "next";
import "@fontsource/mukta/400.css";
import "@fontsource/mukta/500.css";
import "@fontsource/mukta/700.css";
import "@fontsource/mukta/800.css";
import "@fontsource/tiro-devanagari-hindi/400.css";
import "@fontsource/kalam/400.css";
import "@fontsource/kalam/700.css";
import "@fontsource/noto-sans-tamil/400.css";
import "@fontsource/noto-sans-tamil/700.css";
import "@fontsource/doto/700.css";
import "@fontsource/tiro-tamil/400.css";
import "./globals.css";
import { Offline } from "@/components/Offline";

export const metadata: Metadata = {
  title: "AasraVaani: say it, and the claim form fills itself",
  description:
    "A voice companion for bereaved families in India. Speak in Hindi, Tamil or English; Aasra checks the passbook for PMSBY / PMJJBY cover and fills the official claim form.",
  robots: { index: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#E4EBE1",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="hi">
      <body>
        <a className="skip" href="#main">
          Skip to the conversation
        </a>
        {children}
        <Offline />
      </body>
    </html>
  );
}
