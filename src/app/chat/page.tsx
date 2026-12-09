import type { Metadata, Viewport } from "next";
import Chat from "@/components/Chat";

export const metadata: Metadata = {
  title: "Aasra on chat (preview): check, join or claim PMSBY / PMJJBY by voice",
  description:
    "A preview of AasraVaani as a chat. Send a voice note in Hindi, Tamil or English: Aasra reads your passbook to say if your ₹20 and ₹436 covers are on, fills the official joining form, or helps the family claim.",
  robots: { index: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#15232d",
  interactiveWidget: "resizes-content",
};

export default function Page() {
  return <Chat />;
}
