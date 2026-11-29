import { ClientError } from "@/lib/providers/errors";
import { formData, route } from "@/lib/providers/http";
import { sarvamReadPassbook } from "@/lib/providers/sarvam";

export const maxDuration = 60;

const MAX_IMAGE_BYTES = 7 * 1024 * 1024; // the vision API caps the whole request at 10 MiB, and base64 adds a third
const IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

/** Passbook photo -> structured rows. The image is sent to the vision model and not stored. */
export const POST = route("passbook", async (req) => {
  const form = await formData(req);
  const image = form.get("image");
  if (!(image instanceof Blob) || image.size === 0) throw new ClientError("no image received");
  if (image.size > MAX_IMAGE_BYTES) throw new ClientError("photo too large; please retake it a little further away", 413);
  if (!IMAGE_TYPES.has(image.type)) throw new ClientError("please send a JPEG, PNG or WebP photo", 415);
  const passbook = await sarvamReadPassbook(new Uint8Array(await image.arrayBuffer()), image.type);
  if (!passbook.txns.length && !passbook.accountNumber) {
    throw new ClientError("could not read this page; try the page with the most recent entries, in good light", 422);
  }
  return Response.json({ passbook }, { headers: { "Cache-Control": "no-store" } });
});
