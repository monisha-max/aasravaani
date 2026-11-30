# AasraVaani (आसरावाणी)

A voice-first claim companion for bereaved families. A family member describes what happened, in Hindi, Tamil or English. AasraVaani then:

- checks the passbook photo for the insurance premium debits,
- tells them honestly whether a trip to the bank is worth it, and
- fills the official government claim forms for **PMSBY** (₹2 lakh, accidental death) and **PMJJBY** (₹2 lakh, death from any cause).

The forms are the unchanged claim-cum-discharge PDFs from jansuraksha.gov.in. The family watches each answer being written onto the real form as they speak, then downloads a filled PDF to print, sign and carry to the bank.

**Live demo:** https://monisha-max.github.io/aasravaani/ (no keys: the four example families, the browser's own speech, and typing)

## Architecture

![AasraVaani architecture. The family talks to the screen in Hindi, Tamil or English. In the browser, the conversation (dialogue.ts) uses the local parsers and the rules (rules.ts), which produce the live form, the filled official PDF and the bank brief. Only when the server has keys, the screen sends audio, text and photos to three API routes, which call Wispr Flow and Sarvam.](docs/diagrams/architecture.png)

Everything that decides runs in the browser and works with no keys. The server only exists to hold the API keys for speech and vision, and the family's answers are not stored on it.

## Models listen, code decides

![Models listen, code decides. Speech to text sends the transcript to the local parsers and to the slot-hint model. Slot hints pass through sanitizeHints and passbook photos through sanitizePassbook before reaching the conversation and the rules. Only the rules give the verdict: go to the bank, ask the bank first, or don't make the trip.](docs/diagrams/models-and-rules.png)

- **Rules** ([src/lib/rules.ts](src/lib/rules.ts)) are written from the published scheme rules: age limits, cause of death, PMJJBY's 30-day lien, the ₹20 and ₹436 premiums (and PMJJBY's pro-rata ₹342, ₹228, ₹114), failed auto-debits, and snakebite or a fall from a tree, where the hospital record replaces the FIR and post-mortem.
- **Spoken digits** (account number, IFSC, mobile, PIN, Aadhaar) are parsed from what was said, in words or numerals, in all three languages. They are read back digit by digit and never taken from the language model. Details read off a passbook photo go through `sanitizePassbook`, which drops any account number or IFSC that is not well formed.
- **Hints** from the language model only get in after `sanitizeHints` accepts them. They are preferred for free text such as names and places; for dates and the cause of death the local parsers come first.
- **The form, the brief and the voice** are all built from the same rules and copy, so they cannot disagree. The PDF is filled in the browser with the same coordinates ([src/lib/formmap.ts](src/lib/formmap.ts)) as the on-screen form.

## Speech in and out

![If one way fails, the next takes over. Hearing the family: Wispr Flow, then Sarvam saaras, then the browser's speech recognition, then typing, which is always on screen. Speaking to them: Sarvam bulbul, then the browser's voice, then captions only.](docs/diagrams/fallbacks.png)

The typing box is always on screen, and every line Aasra says is also written as a caption.

The diagrams are drawn from [docs/diagrams/diagrams.html](docs/diagrams/diagrams.html). After editing it, run `node scripts/render-diagrams.mjs`.

## Run it

```bash
npm install
npm run dev          # http://localhost:3000, works with no keys
npm test             # vitest: rules, dialogue, the bank brief, number/date/place parsing, provider sanitising
npm run typecheck
npx tsx scripts/run-personas.ts sunita   # print a whole example conversation in the terminal
```

To use the speech and vision services, copy `.env.example` to `.env.local` and fill in the keys.

| Variable | What it enables |
| --- | --- |
| `SARVAM_API_KEY` | Speech to text (saaras), the spoken voice (bulbul), slot hints and passbook-photo reading. |
| `WISPR_API_KEY` + `WISPR_API_URL` | Wispr Flow for speech to text, used first when both are set. |
| `WISPR_AUTH_HEADER` | Only needed if your Wispr dashboard shows an auth header other than `Authorization: Bearer <key>`. |

`GET /api/config` reports which services the server has keys for. The API routes return 4xx for bad input, 503 when a service has no key, and 502/504 when an upstream service fails.

The live demo is a static export of the same code (`PAGES=1 NEXT_PUBLIC_BASE_PATH=/aasravaani next build`, with the API routes removed). [.github/workflows/pages.yml](.github/workflows/pages.yml) runs the tests and publishes it on every push to `main`.

## Limits we know about

- Aasra's check is not the bank's decision. The bank and the insurer decide every claim.
- Passbook-photo reading has not been tested on worn, faded or handwritten passbooks.
- The Tamil copy still needs review by a native speaker.
- Only death claims are covered. PMSBY disability claims are not.
- `pdf-lib` has had no release since 2021. `@cantoo/pdf-lib` is a maintained fork and the swap to consider.
