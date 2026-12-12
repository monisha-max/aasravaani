import { withBase } from "@/lib/base";

/**
 * Photos from the field test, between the app and the "how it works" section. In English, like that
 * section: it is for judges and partners, not for the family. Every line here says only what the photos
 * show; the people in them agreed to have them shared.
 */
const PHOTOS = [
  {
    src: "/field/field-1.jpg",
    width: 720,
    height: 1088,
    alt: "A woman in a pink sari, standing in a kitchen, holds a phone flat near her mouth and speaks into it.",
  },
  {
    src: "/field/field-2.jpg",
    width: 720,
    height: 1160,
    alt: "A woman in a purple sari speaks into a phone held in front of her, against a plain wall.",
  },
];

export function FieldTest() {
  return (
    <section className="field" aria-labelledby="field-h" lang="en">
      <div className="field-inner">
        <div className="field-text">
          <p className="field-eyebrow">Field test</p>
          <h2 id="field-h">They held it like a voice note.</h2>
          <p>
            Two women tried AasraVaani on a phone. Both held it flat, close to the mouth, the way people already send voice
            notes, and talked. That is the habit AasraVaani is built on: the family speaks, and the form fills in.
          </p>
          <p className="field-consent">Shared with their consent.</p>
        </div>
        <div className="field-photos">
          {PHOTOS.map((p) => (
            <figure key={p.src} className="field-print">
              {/* eslint-disable-next-line @next/next/no-img-element -- static export: no image optimiser */}
              <img src={withBase(p.src)} width={p.width} height={p.height} alt={p.alt} loading="lazy" decoding="async" />
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
