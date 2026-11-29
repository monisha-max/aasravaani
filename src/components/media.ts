/**
 * Browser-only helpers: shrinking a passbook photo before upload, and building the filled PDF.
 * The PDF is made in the browser from the official form in /public/forms, so the family's details
 * never leave the phone for this step.
 */
import { withBase } from "@/lib/base";
import type { DialogueState } from "@/lib/dialogue";
import { currentAssessment } from "@/lib/dialogue";
import type { ISODate } from "@/lib/dates";
import type { Scheme } from "@/lib/types";

/** Phone photos are 3-12 MB. 2000 px on the long side is plenty to read a passbook and keeps uploads quick on 3G. */
export async function shrinkImage(file: File, maxSide = 2000): Promise<Blob> {
  if (!/^image\/(jpeg|png|webp|heic|heif)$/.test(file.type) && file.type !== "") return file;
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
    const w = Math.round(bmp.width * scale);
    const h = Math.round(bmp.height * scale);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    canvas.getContext("2d")!.drawImage(bmp, 0, 0, w, h);
    bmp.close();
    return await new Promise<Blob>((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error("encode failed"))), "image/jpeg", 0.85));
  } catch {
    return file; // the server checks type and size and says what to fix
  }
}

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "claim";

/** Fills the official form for one scheme and starts the download. */
export async function downloadPacket(scheme: Scheme, state: DialogueState, today: ISODate): Promise<void> {
  const [{ fillOfficialForm }, { buildPacket }] = await Promise.all([import("@/lib/pdf"), import("@/lib/packet")]);
  const res = await fetch(withBase(`/forms/${scheme.toLowerCase()}-claim-form.pdf`));
  if (!res.ok) throw new Error(`form ${res.status}`);
  const template = new Uint8Array(await res.arrayBuffer());
  const packet = buildPacket(scheme, state.claim, state.passbook, currentAssessment(state, today), today);
  const bytes = await fillOfficialForm(template, scheme, packet.values, packet.cover);
  const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type: "application/pdf" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `${scheme}-claim-${slug(state.claim.deceasedName ?? "")}.pdf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export function localToday(): ISODate {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    if (signal?.aborted) return resolve();
    const t = setTimeout(done, ms);
    function done() {
      clearTimeout(t);
      signal?.removeEventListener("abort", done);
      resolve();
    }
    signal?.addEventListener("abort", done);
  });
}
