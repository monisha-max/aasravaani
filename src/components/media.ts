/**
 * Browser-only helpers: shrinking a passbook photo before upload, building the filled PDFs, and the
 * renewal reminder. Every PDF is made in the browser from the official form in /public/forms, so the
 * family's details never leave the phone for this step.
 */
import { withBase } from "@/lib/base";
import { joinValues, KYC_EN } from "@/lib/joinvalues";
import type { DialogueState } from "@/lib/dialogue";
import { currentAssessment } from "@/lib/dialogue";
import { formatIndian, type ISODate } from "@/lib/dates";
import { reminderFileName, renewalIcs, type Reminder } from "@/lib/reminder";
import type { JoinData, Scheme } from "@/lib/types";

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
  saveFile(bytes, "application/pdf", `${scheme}-claim-${slug(state.claim.deceasedName ?? "")}.pdf`);
}

/** Fills the official joining (consent-cum-declaration) form for one scheme and starts the download. */
export async function downloadJoinForm(
  scheme: Scheme,
  join: JoinData,
  opts: { premiums: Record<Scheme, number>; today: ISODate; coverTo: ISODate; lien: boolean },
): Promise<void> {
  const { fillJoinForm } = await import("@/lib/joinform");
  const res = await fetch(withBase(`/forms/${scheme.toLowerCase()}-join-form.pdf`));
  if (!res.ok) throw new Error(`form ${res.status}`);
  const template = new Uint8Array(await res.arrayBuffer());
  const bytes = await fillJoinForm(template, scheme, joinValues(scheme, join), {
    name: join.name ?? "",
    schemes: join.schemes,
    premiums: opts.premiums,
    kycDoc: join.kycDoc ? KYC_EN[join.kycDoc] : null,
    preparedOn: formatIndian(opts.today),
    coverTo: formatIndian(opts.coverTo),
    lienNote: opts.lien,
    state: join.state,
  });
  saveFile(bytes, "application/pdf", `${scheme}-joining-${slug(join.name ?? "")}.pdf`);
}

/** Saves the renewal reminder (see renewalIcs) for the phone's calendar to open. */
export function downloadRenewalReminder(o: Reminder): void {
  saveFile(new TextEncoder().encode(renewalIcs(o, new Date())), "text/calendar", reminderFileName(o));
}

function saveFile(bytes: Uint8Array, type: string, name: string): void {
  const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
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
