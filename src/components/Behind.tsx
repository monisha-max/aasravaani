/**
 * The "how it works" section under the landing view, for judges, bank staff and builders. It is in
 * English on purpose: the family never needs it, and the people who do read the scheme rules in English.
 */
export function Behind({ stt }: { stt: "wispr" | "sarvam" | null }) {
  return (
    <section className="behind" aria-labelledby="behind-h" lang="en">
      <div className="behind-inner">
        <h2 id="behind-h">The voice does the talking. Written rules make the decision.</h2>
        <p>
          The AI only turns speech into words and reads the passbook photo. Whether a scheme is likely to pay is decided by
          plain code written from the scheme rules, so every answer can be traced to a clause and checked by the bank.
        </p>
        <div className="flow" aria-label="How one answer moves through AasraVaani">
          <span className="key">Family speaks</span>
          <i aria-hidden="true">→</i>
          <span>{stt === "wispr" ? "Wispr Flow" : stt === "sarvam" ? "Sarvam saaras:v4" : "Speech to text"} (Wispr Flow, Sarvam, or the browser)</span>
          <i aria-hidden="true">→</i>
          <span>Rules engine (scheme rules, no AI)</span>
          <i aria-hidden="true">→</i>
          <span>Official form, same coordinates as the PDF</span>
          <i aria-hidden="true">→</i>
          <span className="key">Aasra answers aloud</span>
        </div>
        <div className="behind-grid">
          <section>
            <h3>Working today</h3>
            <ul>
              <li>Fills the official PMSBY and PMJJBY claim-cum-discharge forms from jansuraksha.gov.in, unchanged, in blue ink.</li>
              <li>
                Finds the cover in the passbook: the <strong>₹20</strong> PMSBY debit and the <strong>₹436</strong> PMJJBY debit (or
                its pro-rata ₹342 / ₹228 / ₹114). When the bank sent a premium back, it reads the balance that day: if the money
                was there, the claim packet adds a page of questions for the branch.
              </li>
              <li>PMSBY: accidental death, age 18 to 70. PMJJBY: any cause, except a non-accidental death in the first 30 days; cover ends at 55.</li>
              <li>Snakebite or a fall from a tree: the hospital record replaces the FIR and post-mortem, as the form itself says.</li>
              <li>
                Spoken account numbers, IFSC, mobile and PIN are parsed by rules, never by the AI, and read back digit by digit. Details
                read off a passbook photo are kept only if their format checks out, and are printed on the form for the family to check.
              </li>
              <li>Runs with no keys at all: example families, the browser&apos;s own speech, or typing.</li>
            </ul>
          </section>
          <section>
            <h3>Honest limits</h3>
            <ul>
              <li>Aasra&apos;s check is not the bank&apos;s decision. The bank and insurer decide every claim.</li>
              <li>Passbook photo reading has not yet been tested on worn, faded or handwritten passbooks.</li>
              <li>The Tamil text still needs a native speaker&apos;s review.</li>
              <li>Death claims only. PMSBY disability claims are not covered yet.</li>
              <li>Nothing is submitted for the family. They carry the printout, and sign at the bank.</li>
            </ul>
          </section>
          <section>
            <h3>Next, to reach families</h3>
            <ul>
              <li>
                <strong>Bank Mitras and CSC operators first.</strong> One phone at the village counter can serve every bereaved family that
                comes in.
              </li>
              <li>Hand the filled claim to the bank digitally instead of on paper, where banks accept it.</li>
              <li>More languages: the speech services already cover more Indian languages; the work is writing and reviewing the dialogue.</li>
              <li>Keep it stateless. The family&apos;s answers stay on their phone; the bank keeps the record.</li>
              <li>Field trials with families and bank staff, and every sentence reviewed with grief counsellors.</li>
            </ul>
          </section>
        </div>
      </div>
    </section>
  );
}
