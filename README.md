# AasraVaani (आसरावाणी)

A voice-first claim companion for bereaved families. A family member describes what happened, in Hindi, Tamil or English. AasraVaani then:

- checks the passbook photo for the insurance premium debits,
- tells them honestly whether a trip to the bank is worth it, and
- fills the official government claim forms for **PMSBY** (₹2 lakh, accidental death) and **PMJJBY** (₹2 lakh, death from any cause).

The forms are the unchanged claim-cum-discharge PDFs from jansuraksha.gov.in. The family watches each answer being written onto the real form as they speak. They then download a filled PDF to print, sign and carry to the bank.

**Live demo:** https://monisha-max.github.io/aasravaani/

The live demo runs with no keys. The four example families play end to end, and live mode uses the browser's own speech recognition and voice, or typing.

## Run it

```bash
npm install
npm run dev          # http://localhost:3000
```

It runs with **no keys at all**:

- The four example families play end to end.
- Live mode falls back to the browser's own speech recognition and voice, or to typing.

To use the speech and vision services, copy `.env.example` to `.env.local` and fill in the keys.

| Variable | What it enables |
| --- | --- |
| `SARVAM_API_KEY` | Speech to text (saaras), the spoken voice (bulbul), slot hints and passbook-photo reading. |
| `WISPR_API_KEY` + `WISPR_API_URL` | Wispr Flow for speech to text. When both are set it is used first, with Sarvam as the fallback if Wispr fails. |
| `WISPR_AUTH_HEADER` | Only needed if your Wispr dashboard shows an auth header other than `Authorization: Bearer <key>`. |

The order for speech recognition is:

1. Wispr Flow
2. Sarvam
3. The browser's own speech recognition
4. Typing

`GET /api/config` reports which services this server has keys for.

```bash
npm test             # vitest: rules, dialogue, the bank brief, number/date/place parsing, provider sanitising
npm run typecheck
npm run build && npm start
npx tsx scripts/run-personas.ts sunita   # print a whole example conversation in the terminal
```

## How a decision is made

The AI never decides eligibility. Speech-to-text turns speech into words, and the vision model reads the passbook photo. Everything after that is plain, tested code.

- **Rules** ([src/lib/rules.ts](src/lib/rules.ts)), written from the scheme rules:
  - Age limits and the cause of death.
  - PMJJBY's 30-day lien.
  - PMSBY's ₹20 premium and PMJJBY's ₹436 premium, plus the pro-rata amounts ₹342, ₹228 and ₹114.
  - Failed auto-debits.
  - Snakebite and falls from a tree, where the hospital record replaces the FIR and post-mortem.
- **Digits** (account number, IFSC, mobile, PIN, Aadhaar) are parsed by rules from what was said, in words or numerals, in all three languages. They are always read back digit by digit, and are never taken from the language model.
- **Language model hints** are only suggestions. They pass through a sanitiser ([src/lib/providers/sarvam.ts](src/lib/providers/sarvam.ts)), and the local parsers have the final say.
- **The PDF** is filled in the browser ([src/lib/pdf.ts](src/lib/pdf.ts)), using the same coordinates ([src/lib/formmap.ts](src/lib/formmap.ts)) as the on-screen form. The family's answers are not stored on the server.

API routes return 4xx for bad input, 503 when a service has no key, and 502/504 when an upstream service fails.

## A two-minute demo

1. **Landing (10 s).** A passbook page with the ₹20 and ₹436 lines circled: "बीमा पहले से पासबुक में है" (the insurance is already in the passbook), worth up to ₹4 lakh. Most families never notice those two lines.
2. **Sunita, Samastipur, Hindi (60 s).** Her husband died in a road accident.
   - She tells the story once. Aasra asks only for what is still missing.
   - The passbook comes next, and the verdict comes before any more questions: both schemes are active, and the stamp lands: **बैंक जाइए (go to the bank), ₹4,00,000**.
   - Each answer appears in blue ink on the real PMSBY form as she speaks. Anything she says aloud, like her mobile number, is read back digit by digit. Details taken from the passbook are not.
   - The one-minute brief appears last. It covers:
     - the branch, and whose claim it is (account ending 9563);
     - the premium debit date;
     - the papers to pack;
     - the post-mortem report she doesn't have yet. She shouldn't wait at home for it, and should ask whether she can submit now and bring it later.
   - Press **सुनिए (Listen)** and the highlighter follows the voice down the card.
   - **काउंटर पर दिखाइए (Show at the counter)** turns the phone into large text for the bank officer. It ends with a polite request for a dated acknowledgement.
3. **Rekha, Rosera (20 s).** A failed auto-debit means there is no cover. Aasra says so plainly, which saves a day's wages and the bus fare. It still offers to prepare the form if the premium was paid from another account, and it gives the helpline.
4. **Lakshmi, Thanjavur, Tamil (20 s).** Snakebite in the field. The form jumps to page 3, where footnote 6(3) is highlighted with the tag "show this line at the bank": a hospital record takes the place of the FIR and post-mortem. Filing after 30 days gets a note ("preferably within 30 days"), not a rejection.
5. **Close (10 s).** Every brief ends on the same line: this is Aasra's check, and the bank and the insurer decide the claim. Then open "how it works": the rules are written down, the limits are stated, and the next step is Bank Mitras and CSC counters.

Use **Fast forward** to keep each example short.

The brief is built from the same rules, checklist and copy as the spoken conversation, so the card, the voice and the PDF cannot disagree. `npm test` covers it ([src/lib/brief.test.ts](src/lib/brief.test.ts)):

- every example family's brief;
- no "free" claims;
- the acknowledgement request comes last;
- the nominee tip matches Part 3 of both forms;
- every voice request stays under the size limit.

## Limits we know about

- Aasra's check is not the bank's decision. The bank and the insurer decide every claim.
- Passbook-photo reading has not been tested on worn, faded or handwritten passbooks.
- The Tamil copy still needs review by a native speaker.
- Only death claims are covered. PMSBY disability claims are not.
- `pdf-lib` has had no release since 2021. `@cantoo/pdf-lib` is a maintained fork and the swap to consider.

## Fonts

All fonts are self-hosted through `@fontsource` (SIL OFL):

- **Mukta**: body text.
- **Tiro Devanagari Hindi** and **Tiro Tamil**: headings.
- **Noto Sans Tamil**: Tamil body text.
- **Kalam**: the ballpoint ink on the form.
- **Doto**: the dot-matrix passbook print.
