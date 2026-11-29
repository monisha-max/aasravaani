import { sarvamConfigured } from "@/lib/providers/sarvam";
import { wisprConfigured } from "@/lib/providers/wispr";
import { route } from "@/lib/providers/http";

/** Which live capabilities this server has keys for. The client falls back to browser speech / demo data for the rest. */
export const GET = route("config", async () => {
  const sarvam = sarvamConfigured();
  return Response.json(
    {
      stt: wisprConfigured() ? "wispr" : sarvam ? "sarvam" : null,
      tts: sarvam ? "sarvam" : null,
      hints: sarvam,
      vision: sarvam,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
});
