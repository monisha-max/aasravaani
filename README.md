<p align="center">
  <img src="docs/readme/hero.png" width="100%" alt="AasraVaani. Say it, and the claim form fills itself. A voice companion for bereaved families, in Hindi, Tamil and English. Two passbook lines, PMSBY PREM ATD 20.00 and PMJJBY PREM ATD 436.00, are circled in red ink with the note: equals up to 4 lakh rupees of cover. Beside them, the app in Hindi: the conversation on the left, the official claim form filling in blue ink on the right.">
</p>

<p align="center">
  <a href="https://monisha-max.github.io/aasravaani/"><b>Try a claim</b></a> &nbsp;·&nbsp;
  <a href="https://monisha-max.github.io/aasravaani/chat/"><b>Try the chat</b></a> &nbsp;·&nbsp;
  <a href="#run-it">Run it</a> &nbsp;·&nbsp;
  <a href="#how-it-works">How it works</a> &nbsp;·&nbsp;
  <a href="#revenue-model">Revenue model</a> &nbsp;·&nbsp;
  <a href="#limits-we-know-about">Limits</a>
</p>

# AasraVaani (आसरावाणी)

When someone dies, their family may be owed ₹2 lakh, or ₹4 lakh, from two government insurance schemes. The cover was bought with a bank auto-debit, so the only sign of it may be one line in a passbook.

AasraVaani is a voice companion for the family that is left. They tell it what happened, in Hindi, Tamil or English, the way they would tell a person. It then:

- finds the premium lines in a photo of the passbook,
- tells them honestly whether the trip to the bank is worth it, before they make it,
- writes their answers onto the **official claim form**, live, as they speak,
- and hands them a filled PDF to print, sign and carry, with a one-minute brief of what to say at the counter.

The schemes are **PMSBY** (Pradhan Mantri Suraksha Bima Yojana: ₹2 lakh on accidental death) and **PMJJBY** (Pradhan Mantri Jeevan Jyoti Bima Yojana: ₹2 lakh on death from any cause). The forms are the unchanged PDFs published on jansuraksha.gov.in.

## Try it

<img src="public/try-on-phone.svg" width="120" align="right" alt="QR code that opens monisha-max.github.io/aasravaani">

- **A claim:** [monisha-max.github.io/aasravaani](https://monisha-max.github.io/aasravaani/). Pick one of the four example families to watch a whole claim play out, then press **Start speaking** to try your own.
- **The chat:** [monisha-max.github.io/aasravaani/chat](https://monisha-max.github.io/aasravaani/chat/). The same engine as a messaging-style chat: claim, check cover, or join.
- **Voice only:** [monisha-max.github.io/aasravaani/?voice=1](https://monisha-max.github.io/aasravaani/?voice=1). One big button and everything spoken, for someone who cannot see the screen. See [Voice only](#voice-only-for-people-who-cannot-see-the-screen).
- **On a phone:** scan the code.

The live demo has no API keys. It uses the browser's own speech recognition and voice where the browser has them, and typing always works.

<br clear="right">

## Why it exists

| | PMSBY (Suraksha Bima) | PMJJBY (Jeevan Jyoti Bima) |
| --- | --- | --- |
| Pays on death | ₹2 lakh, accidental death only | ₹2 lakh, any cause |
| Premium | ₹20 a year | ₹436 a year (₹342, ₹228 or ₹114 when joining later in the year) |
| Ages | join from 18 to 70, covered up to 70 | join from 18 to 50, covered up to 55 |
| Fine print | suicide is not covered; murder and natural calamities are | in the first 30 days only an accidental death is covered |

*From the scheme Rules (w.e.f. 1 June 2022) and FAQs on jansuraksha.gov.in. See [Sources](#sources).*

The premium is auto-debited from a savings account each year, between 25 May and 1 June. What the family sees is a passbook line like `PMSBY PREM ATD  20.00`. To claim, a grieving family has to:

- find that line,
- work out which scheme pays for this death,
- fill in a four-page form in legal English whose footnotes decide which papers are needed,
- and get all of it right at a bank counter.

AasraVaani does that work with them, by voice, in their language.

## What it does

| Job | Where | What the family gets |
| --- | --- | --- |
| **Claim** after a death | the home page and the chat | an honest check before the trip, the official claim form filled, the papers to carry, a one-minute bank brief |
| **Check cover** | the chat | whether each cover is on, read from the passbook, and if it stopped, why |
| **Join** | the chat | the official joining form filled, this month's premium, and a calendar reminder for renewal |

## A claim, start to finish

The steps follow the bar at the top of the app: **What happened → Passbook → Check → Form → Papers**. After them comes what to do once the form is handed in.

### 1. What happened

The family tells the story once, in their own words: *"His name was Ramesh Kumar. He died on 20 November in a road accident."* Aasra takes the name, the date, the cause and the age from one paragraph, says back what it wrote, and asks only for what is still missing. Every number is read back digit by digit before it goes on the form.

### 2. Passbook

<img src="docs/readme/m-sunita-passbook.png" width="360" align="right" alt="The passbook card on a phone. The PMSBY and PMJJBY premium debits of 26 May 2026 are circled in red ink.">

A photo of the passbook. Aasra finds the premium debits and circles them in red, the way a helpful bank clerk would with a pen. That line is the proof the cover was paid for.

It also notices what a person would miss: a premium the bank **sent back** for low balance, a debit that only *might* be the premium, or no debit at all.

No passbook? The claim goes on without one, and the bank checks its own records.

<br clear="right">

### 3. Check

<p align="center"><img src="docs/readme/verdicts.png" width="100%" alt="Three verdict cards. Anand, Bengaluru, English: Go to the bank, likely payable 2 lakh rupees; a heart attack, so Suraksha Bima does not pay but Jeevan Jyoti is active. Rekha, Rosera, Hindi: Ask the bank in writing; the bank sent this year's premium back, though her balance covered it. Lakshmi, Thanjavur, Tamil: Go to the bank, likely 4 lakh rupees; snakebite, both covers active. Each card names the state's Jan Suraksha toll-free line."></p>

Before anyone travels to a branch, Aasra says one of four things:

- **Go to the bank**
- **Ask the bank first**
- **Ask the bank in writing**
- **Don't make the trip**

Each comes with the reason, in plain words. The verdict is given by rules written from the published scheme terms ([src/lib/rules.ts](src/lib/rules.ts)), never by a language model.

Every verdict says it is *Aasra's check, not the bank's decision*. It also gives the Jan Suraksha toll-free number for the family's own state, from the official state-wise list.

### 4. Form

<p align="center"><img src="docs/readme/d-sunita-done.png" width="100%" alt="The app in Hindi on a laptop. Left: the bank brief with the words to say at the counter. Right: the official PMSBY claim form, filled in blue handwriting-style ink: village Mohanpur, district Samastipur, state Bihar, the accident on Friday 20 November 2026 at 7:30 pm near Barauni Chowk on NH-31, nominee Sunita Devi, 35, wife."></p>

- **Blue ink, live:** each answer appears on the real form, in blue ink, as it is said. The line being asked about is highlighted.
- **Read as a list:** shows the same form as a plain list, for small screens and screen readers.
- **Check before signing:** the count at the bottom ("26/35 filled") and the note "Blue ink is what Aasra heard. Check every entry before you sign" keep the family in charge.
- **The download:** the downloaded PDF is the government's own form, filled in the browser at the same positions as on screen.

<p align="center"><img src="docs/readme/d-lakshmi-footnote.png" width="100%" alt="Lakshmi's claim, with the brief in Tamil. On the official form, footnote 6(3) is highlighted in yellow with a red tag reading Show this line at the bank: In case of death due to accidents such as snake bite or fall from tree, hospital record in lieu of FIR, panchnama and post-mortem report."></p>

**The form's own footnote, shown at the bank.** For snakebite or a fall from a tree, footnote 6(3) of the PMSBY form (5(3) on PMJJBY) says a hospital record replaces the FIR and post-mortem report. A family in a village may not have either. Aasra highlights that line on the real form, with **Show this line at the bank**.

### 5. Papers

<p align="center"><img src="docs/readme/brief.png" width="100%" alt="The one-minute bank brief: where to go (Canara Bank, Hosur Road branch), whose claim (Kamala Rao, Jeevan Jyoti, up to 2 lakh rupees), the premium circled in the passbook, a tick-as-you-pack checklist, what you don't need, the nominee, and the words to say at the counter, with a Show at the counter button."></p>

The one-minute brief is built from the same rules as the verdict, so the card, the voice and the PDF cannot disagree:

- **Listen** reads the whole brief aloud.
- **Show at the counter** puts the words in large type, to hand the phone across.

Every printed page carries Aasra's check note and the state toll-free line at its foot. A dense packet (an accident, a legal heir, a late claim) sets its type a little smaller until it clears that footer, never below 80%.

**Papers the bank may still ask for.** In a 2017 study of these claims, a third of claimants were asked for papers the form does not list, mostly proof of address and identity. So the bag includes a photocopy of an address proof, and the brief says: if the bank asks for another paper, ask them to write down which one, so you only need to come back once.

### After the form

The brief and the PDF go past the counter, because handing in the form is not the end.

- **Other money to ask about.** Each is said as a question to ask, never a promise, because each has its own rules and its own office decides:
  - the money in the person's **own account**, which is a separate claim;
  - **Atal Pension Yojana**, when the passbook shows its payments;
  - for an accidental death, the **RuPay card's** own accident cover on a Jan Dhan account: ₹1 lakh, or ₹2 lakh if the account was opened after 28 August 2018;
  - **EDLI**, the PF office's insurance, at least ₹2.5 lakh, if the person had PF cut from the salary and died while still in that job.
- **If they say no, or don't answer.** Both ombudsmen first need proof that the family complained in writing, so that comes first, with a dated copy kept. Then:
  - **the bank:** if there is no reply in 30 days, or the reply does not settle it, the RBI Ombudsman, within 90 days ([cms.rbi.org.in](https://cms.rbi.org.in));
  - **the insurer:** if it rejects the claim or does not reply in a month, the Insurance Ombudsman, within a year. It charges no fee ([cioins.co.in](https://www.cioins.co.in/)).
- **A page to keep.** The PDF has a page for after the counter: the date handed in, the acknowledgement number and who received it, then both lists again, each complaint route with its source.

The packet is printed in this order: the cover with the papers to carry, the questions for the branch (only when the premium is in doubt), the after page, and then the official form.

## Three languages, and a chat

<p align="center"><img src="docs/readme/languages.png" width="100%" alt="Three phones. Hindi: the home page, यह फ़ॉर्म आपको लिखना नहीं है (you don't have to write this form). Tamil: Selvi's chat, with her joining form, the next premium window and a calendar reminder. English: Arjun's joining form filling in as he talks, with premiums of 20 and 228 rupees."></p>

Hindi, Tamil and English run through the whole app: the questions, the verdicts, the brief, the spoken voice and the captions. Mixed speech works too: Hinglish, Hindi typed in Latin letters, and English loanwords in Tamil.

- **[/chat](https://monisha-max.github.io/aasravaani/chat/)** is the same engine in the shape of a messaging chat. It is a **preview and is not connected to WhatsApp**; the banner in the app says so.
- **Its share button** opens WhatsApp (a `wa.me` link) with a message the person chooses to send.
- **A family can also check cover and rejoin.** Selvi's premium was sent back when her balance was ₹12, so both covers stopped without her knowing.
- **Or join with no passbook at all.** Arjun joins by speaking, at this month's pro-rata premium.
- **Renewal is the next step.** A calendar reminder is set for the day before the next auto-debit window, with the amount to keep in the account.

## Field test

<table>
  <tr>
    <td width="50%"><img src="public/field/field-1.jpg" width="100%" alt="A woman in a pink sari, standing in a kitchen, holds a phone flat near her mouth and speaks into it."></td>
    <td width="50%"><img src="public/field/field-2.jpg" width="100%" alt="A woman in a purple sari speaks into a phone held in front of her, against a plain wall."></td>
  </tr>
</table>

**They held it like a voice note.** Two women tried AasraVaani on a phone. Both held it flat, close to the mouth, the way people already send voice notes, and talked. That is the habit AasraVaani is built on: the family speaks, and the form fills in.

*Shared with their consent.*

## Built for the hard moments

<p align="center"><img src="docs/readme/hard.png" width="100%" alt="Three phones. Grief comes first: after I can't do this, Aasra offers Tele-MANAS, 14416 or 1-800-891-4416, free, day and night. No signal: No internet right now. You can type your answer below, and we carry on. A dropped tab: Your answers are still here, nothing was lost. We carry on from the last question."></p>

People don't answer forms the way forms expect. Each of these is pinned by a test.

**Grief and safety**

- **Distress, at any step.** "I can't do this", crying: Aasra says there is no hurry and offers Tele-MANAS. The question waits, and no retry is counted.
- **Thoughts of self-harm.** Aasra answers first with Tele-MANAS, the government's free 24x7 mental health line (**14416**, or 1-800-891-4416), with a tap-to-call card. The story the family already told is kept.
- **Suicide as the cause.** One care line, said once. The rules are stated plainly: PMSBY does not pay; PMJJBY does.
- **A cause is the family's word.** Suicide and poisoning are never guessed from a language model's hint; poisoning is asked about once, gently.

**Said the way people talk**

- **The whole story in one go** fills several answers from a single paragraph.
- **Corrections:**
  - *"No wait, it was 21 November"* while another question is open.
  - *"Actually he was 39"* with no word for age in it.
  - *"Not an accident, an illness"*, which drops the accident details.
  - A correction after the verdict re-runs the rules and gives the verdict again.
- **Not answers, but requests:**
  - *"skip"* skips a line the form can do without.
  - *"I don't know"* leaves that line blank.
  - *"can I do this later"*, *"रुकिए जी"* wait where they are.
  - *"क्या?"*, *"फिर से बोलिए"* repeat the question.
  - *"switch to English"* switches mid-form and keeps everything.
  - *"start over"* asks first.
- **Off-script questions are answered:** *"is it free?"*, *"who are you?"*, *"AI or a person?"*, *"can you hear me?"*. Aasra never states a payout date.
- **Asking again is graded.** The first miss repeats the question. The second shows the shape of an answer and that typing works. A line the bank can fill is skipped rather than asked forever.
- **Numbers are spoken many ways:** +91, "double zero", Devanagari digits, an IFSC spelled "S for Sugar". Long numbers are read back in groups.
- **Dates are said loosely:**
  - "last Monday", "the day before", "three weeks ago".
  - "last week" gets one request for the exact date.
  - A date still to come is read back and asked again.
  - 12 am is midnight.

**The cases that decide the money**

- **Snakebite or a fall from a tree:** the hospital-record route, highlighted on the form.
- **Murder:** PMSBY pays, and the FIR goes on the checklist. **Natural calamities** are covered.
- **A premium the bank sent back:** Aasra reads the balance that day. A premium returned and then taken late is reinstated at the insurer's discretion for PMSBY. For PMJJBY a fresh 30-day lien counts from the late premium.
- **Age lines:** 70 for PMSBY and 55 for PMJJBY, by age nearer birthday. An age one under the line goes to the bank's record instead of a guess.
- **The 30-day lien:** 29 to 31 days goes to the bank's enrolment date.
- **The nominee:**
  - Under 18: an adult signs as guardian.
  - Died before the member: the legal-heir route, with their death proof on the list.
  - Someone other than the speaker: the questions follow them.
- **Two deaths:** one form at a time, starting with the first.
- **No death yet:** still in hospital, or missing. No form; kind words, and what the scheme says.
- **Other schemes:** an LIC question is named back, and the claim question waits.
- **Late filing:** the form says "preferably within 30 days". That becomes a note, never "time-barred".
- **Things missing:** no passbook, no phone or no bank account. The forms are still prepared, with those lines left blank.

## Voice only, for people who cannot see the screen

<p align="center"><img src="docs/readme/voice.png" width="100%" alt="Three phones in voice-only mode. One big button: a blue panel filling the screen says Touch anywhere on the screen to talk to Aasra, with Use the normal screen below it. Read it back: Aasra reads the form so far, Who died: your husband, Name: Ramesh Kumar, Date of death: 20 November 2026, Cause: a road accident, Place: Near Barauni Chowk, then asks the next question; below are a dark Aasra is speaking button and Hear again, Read it back and Help. The bank brief, spoken: Your one-minute brief for the bank, Go to Canara Bank, Hosur Road branch, with buttons for What do I say at the bank, Read it back and Save the form."></p>

A person who cannot see the screen well, or cannot read it, can still make the claim by ear. In voice only, the screen becomes one big button and Aasra speaks every line.

**Turning it on**

- **On the home page**, the first thing is *"Can't see the screen well? Use voice only"*.
- **A link:** [/?voice=1](https://monisha-max.github.io/aasravaani/?voice=1). `?voice=0` turns it off.
- **On the home screen:** the installed app has a **Voice only** shortcut.
- **The phone remembers** the choice for next time. **Use the normal screen** switches back, and the answers carry over.

**How it talks**

- **The consent is read aloud** before the microphone opens, since it cannot be read off the screen.
- **Aasra listens after every line**, with no second tap. A short rising tone says it is listening, and a falling one says it has stopped. Phones that can vibrate give a short buzz too.
- **Tap the big button while Aasra is speaking** to answer straight away. Tapping an answer button while the microphone is open closes it, so it does not take the next thing it hears as the next answer.
- **Her lines leave out the screen.** Where the normal screen would say *"below"*, *"tap the form"* or *"you can also type"*, voice only says the line without that part. Before every verdict she says *"This is Aasra's check, not the bank's decision"*, because the card that says so is not shown.
- **Aasra's voice comes back on** when voice only is turned on, even if it was switched off on the normal screen.
- **The words are on screen as well**, large, for people with some sight: what Aasra said, and what it heard.
- **Screen readers:** while Aasra's voice works, the screen reader is not given the same lines, so the two don't talk over each other. If no voice comes out, the screen reader announces each line instead.
- **The passbook photo needs eyes.** Aasra says that someone the family trusts can take it, or that they can say *"no passbook"*.
- **If nothing is heard,** Aasra says *"Here is the question again"*, asks it and listens once more. Google's conversation design guidance is to assume, after a silence, that the question was not heard. After a second silence in a row she says she will wait, and the big button starts again.
- **If the microphone is blocked or missing,** the big button would fail the same way every time. Aasra says why, out loud, then opens the normal screen with the typing box ready, for someone they trust to type in, or a screen reader.

**What they can say at any time**

| Say | What Aasra does |
| --- | --- |
| *"help"*, *"मदद"*, *"உதவி"* | says what can be said at this point |
| *"say that again"* | repeats the question |
| *"read it back"*, *"पढ़कर सुनाइए"* | reads the form so far, in three parts (the death, the home, the person claiming), with long numbers in small groups. Then it asks the open question again |
| *"how many questions are left"*, *"कितने सवाल"* | says about how many questions are left until the check, or until the form is ready |
| *"speak slowly"*, *"धीरे बोलिए"* / *"speak faster"* | changes the pace of the voice, in five steps, kept on this phone |
| *"what do I say at the bank"*, *"बैंक में क्या बोलूँ"* | reads the one-minute bank brief aloud, once the form is ready |
| *"save the form"*, *"सेव कीजिए"* | saves the filled PDF to the phone, for someone they trust to print |

The main ones are also buttons next to the big one: **Hear again**, **Read it back** and **Help**, and once the form is ready, the bank brief and **Save the form**. Things that sound alike are kept apart: *"how many more days"* asks when the money comes, so it is answered as that question, and in Hindi *"तेज़ बोलिए"* is not taken as "faster", because it can just as well mean "louder".

**At the bank,** the brief's counter line gains one sentence: *"I cannot see well. Before I sign, could you please read the form to me?"*

**In the chat** too, *"read it back"* and *"how many questions are left"* work.

## Ready for real families

**On a weak network**

- **Opens with no signal after one visit.** A service worker keeps:
  - both pages, their scripts and fonts,
  - and the four blank official forms (about 400 KB).

  A form's page images load the moment its scheme is chosen. Offline, the conversation, the check and the PDF all still work by typing, and Aasra says plainly that there is no internet.
- **Every request has a time limit.** It is retried once, and only after a dropped connection or a 502. The speech route works within a 27-second budget and skips a fallback it no longer has time for.
- **A dropped tab loses nothing.** Reload mid-claim and every answer comes back, with a note saying so.
  - The copy lives only in that browser tab, for at most 6 hours.
  - **Erase everything** removes it.
  - The examples are never saved.
- **Installable** as an app on the home screen, with its own icon and shortcuts.

**Private by default**

- **The server stores nothing about the family:** no database, no accounts. Its logs carry only a failing service's status and error message, never what was said.
- **A consent screen comes before the microphone.** The voice and the passbook photo go once to the speech service, to be read.
- **Aasra never asks for an Aadhaar number.** It is optional on the form.

**For everyone**

- **Captions and typing:** every line Aasra says is also written as a caption, and the typing box is always on screen.
- **Larger text** and **Read as a list**.
- **Screen readers and keyboards:** live regions announce new lines, and keyboard focus is visible.
- **Voice only** for people who cannot see the screen. See [Voice only](#voice-only-for-people-who-cannot-see-the-screen).
- **Reduced motion and forced colours** are respected.

**Safe to host**

- **The API routes check that requests come from the app's own pages**, allow 60 requests a minute per IP, and answer with clear errors:
  - 4xx for bad input,
  - 503 when a service has no key,
  - 502 or 504 when an upstream service fails.
- **Security headers:** `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, and a `Permissions-Policy` that gives the microphone and camera to this site only.
- **Keys** come only from the environment and are never built into the Docker image, which runs as a non-root user.

**Scales without a database**

- **Every decision runs in the family's browser:** the conversation, the rules, the verdict and the PDF fill. The server holds no state and only relays speech and vision calls, so it grows by adding instances.
- **The demo is static files,** and can be served from any CDN.
- **With no keys, a claim costs nothing to serve.** With keys, the only paid calls are speech and vision.

## Revenue model

**The family never pays.** No fee, no cut of the claim or the premium, no ads, and no data sold. A family in its first weeks of grief should not meet a fee on the way to money it is already owed.

The people who would pay are the ones who already spend money and staff time getting these claims filed. **No partner has signed yet.** These are the first we would go to:

| Who could pay | What they would pay for | Why it matters to them |
| --- | --- | --- |
| **State governments and State Rural Livelihood Missions** | A yearly licence for the state: its languages and its toll-free line, set up for its self-help-group and field workers. | Enrolment already runs through camps "at District and Gram Panchayat level across the country with active involvement of Banks, Business Correspondents and district administration" (Lok Sabha, 24 July 2023). This is the same kind of help, for the claim. |
| **Banks** | A flat yearly licence for their branches and Bank Mitrs: the pre-filled official form and the papers list, at the counter. | In MicroSave's 2017 study, 36% of claimants were asked for papers over and above the form. A claim that arrives complete saves a return visit for the family and for the branch. |
| **CSR and philanthropy** | A rollout in the districts they choose, with counts of claims prepared. | Haqdarshak, the nearest working model, says it offers "analytics and ground-up insights for government, CSR, and enterprise clients". |
| **Employers of informal workers** | Joining by voice, renewal reminders and the claim helper, for their workforce. | The premium is taken once a year. A worker whose balance is short that week loses the cover without knowing, as Selvi does in the chat. |

**What stays free:** the public site, and every claim a family makes on their own.

**What we would not do**

- **No fee per claim or per enrolment.** A fee per claim pays for volume, not for the claim being right. Bank Mitrs are paid per enrolment today: a stipulated ₹1 for PMSBY and ₹30 for PMJJBY, and in 2017, 64% of them were paid irregularly (MicroSave). We have not checked whether insurance rules would allow an app to be paid that way, so we do not plan on it.
- **No data kept without consent.** Today the server keeps nothing. Any counts for a partner would need the family's consent under the Digital Personal Data Protection Act, 2023, and would never include what anyone said.
- **No different answer for a payer.** The rules are the published scheme terms, in the open. A bank that pays gets the same verdict as everyone else.

**What it costs to run.** Without keys, nothing per claim: everything runs in the browser, and the demo is static files. With keys, the only paid calls are speech and vision (see [Scales without a database](#ready-for-real-families)).

**What a pilot would measure.** How many claims were prepared, how many were handed in on the first visit, how many came back for a paper the form does not list, and how many reached a complaint. Those numbers decide whether anyone should pay for it.

Once a claim reaches the insurer, almost all are paid: the settlement ratios were 99.94% for PMJJBY and 97.52% for PMSBY as on 28 June 2023 (Lok Sabha). Our reading is that the money is lost before that: in finding the cover, the papers and the counter, which is where AasraVaani works.

## How it works

![AasraVaani architecture. The family talks to the screen in Hindi, Tamil or English. In the browser, the conversation (dialogue.ts) uses the local parsers and the rules (rules.ts), which produce the live form, the filled official PDF and the bank brief. Only when the server has keys, the screen sends audio, text and photos to three API routes, which call Wispr Flow and Sarvam.](docs/diagrams/architecture.png)

Everything that decides runs in the browser and works with no keys. The server only exists to hold the API keys for speech and vision, and the family's answers are not stored on it.

### Models listen, code decides

![Models listen, code decides. Speech to text sends the transcript to the local parsers and to the slot-hint model. Slot hints pass through sanitizeHints and passbook photos through sanitizePassbook before reaching the conversation and the rules. Only the rules give the verdict: go to the bank, ask the bank first, ask the bank in writing, or don't make the trip.](docs/diagrams/models-and-rules.png)

- **Rules** ([src/lib/rules.ts](src/lib/rules.ts)) are written from the published scheme rules. They cover:
  - age limits and the cause of death,
  - PMJJBY's 30-day lien,
  - the ₹20 and ₹436 premiums, and PMJJBY's pro-rata ₹342, ₹228 and ₹114,
  - a renewal premium the bank sent back, and whether the balance that day covered it,
  - and snakebite or a fall from a tree, where the hospital record replaces the FIR and post-mortem.
- **Spoken digits** (account number, IFSC, mobile, PIN, Aadhaar) are parsed from what was said, in words or numerals, in all three languages.
  - They are read back digit by digit and never taken from the language model.
  - Details read off a passbook photo go through `sanitizePassbook`, which drops any account number or IFSC that is not well formed.
- **Hints** from the language model only get in after `sanitizeHints` accepts them. They are preferred for free text such as names and places; for dates and the cause of death, the local parsers come first.
- **The form, the brief and the voice** are all built from the same rules and copy, so they cannot disagree.
  - The PDF is filled in the browser with the same coordinates ([src/lib/formmap.ts](src/lib/formmap.ts)) as the on-screen form.
  - The official forms are English and the standard PDF fonts cannot shape Indic scripts. A name said in Devanagari or Tamil is therefore written in Latin letters, and the family sees and can correct every spelling first.

### Speech in and out

![If one way fails, the next takes over. Hearing the family: Wispr Flow, then Sarvam saaras, then the browser's speech recognition, then typing, which is always on screen. Speaking to them: Sarvam bulbul, then the browser's voice, then captions only.](docs/diagrams/fallbacks.png)

The typing box is always on screen, and every line Aasra says is also written as a caption.

### Where things are

| Path | What it holds |
| --- | --- |
| [src/lib/rules.ts](src/lib/rules.ts) | eligibility, cover windows, the verdict and its reasons, each with its source |
| [src/lib/dialogue.ts](src/lib/dialogue.ts) | the claim conversation, one deterministic step at a time |
| [src/lib/chat.ts](src/lib/chat.ts) | the chat: claim, check cover and join |
| [src/lib/nlu.ts](src/lib/nlu.ts), [numbers.ts](src/lib/numbers.ts), [dates.ts](src/lib/dates.ts) | names, places, causes, digits and dates, in three languages |
| [src/lib/intents.ts](src/lib/intents.ts) | care, distress, self-harm, restart, language switches and other requests |
| [src/lib/formmap.ts](src/lib/formmap.ts), [fill.ts](src/lib/fill.ts), [pdf.ts](src/lib/pdf.ts), [joinform.ts](src/lib/joinform.ts) | where each answer goes on the official claim and joining forms |
| [src/lib/brief.ts](src/lib/brief.ts), [packet.ts](src/lib/packet.ts) | the bank brief and the papers to carry |
| [src/lib/next-steps.ts](src/lib/next-steps.ts) | other money to ask about, and the two complaint routes, each with its source |
| [src/lib/helpline.ts](src/lib/helpline.ts) | the state-wise Jan Suraksha toll-free list and Tele-MANAS |
| [src/lib/copy.ts](src/lib/copy.ts), [ui-copy.ts](src/lib/ui-copy.ts), [chat-copy.ts](src/lib/chat-copy.ts) | every line, in Hindi, English and Tamil |
| [src/lib/net.ts](src/lib/net.ts), [resume.ts](src/lib/resume.ts), [public/sw.js](public/sw.js) | time limits and retries, resume after a reload, offline |
| [src/app/api/](src/app/api/) | the four server routes: `config`, `listen`, `passbook`, `speak` |

## Run it

### With Docker

```bash
git clone https://github.com/monisha-max/aasravaani.git
cd aasravaani
docker compose up      # builds the image the first time, then open http://localhost:3000
```

This works with no keys. To turn on the speech and vision services:

1. Copy `.env.example` to `.env` and fill in the keys.
2. Run `docker compose up` again.

Keys are read when the container starts and are never built into the image. After changing the code, run `docker compose up --build`.

### With Node

Needs Node 22 or newer. The Docker image and CI use 22.

```bash
npm install
npm run dev          # http://localhost:3000, works with no keys; reads .env or .env.local
npm test             # vitest
npm run typecheck
npx tsx scripts/run-personas.ts sunita   # print a whole example conversation in the terminal
```

The offline support is switched on only in production builds. To try it, run `npm run build && npm start`, open the app once, then turn the network off and reload.

### Environment variables and API keys

Every variable is optional. With none set, the app runs the four example families, the browser's own speech, and typing. They are all listed in [.env.example](.env.example). Never commit a `.env` file.

| Variable | What it does | If not set |
| --- | --- | --- |
| `SARVAM_API_KEY` | Sarvam API key ([dashboard.sarvam.ai](https://dashboard.sarvam.ai)): speech to text, the spoken voice, slot hints and passbook-photo reading. | The browser's own speech recognition and voice, or typing. Passbook photos can't be read; the examples use their own sample passbooks. |
| `WISPR_API_KEY` | Wispr Flow API key. | Wispr is skipped. |
| `WISPR_API_URL` | The https transcription endpoint from your Wispr dashboard. Wispr is used first, ahead of Sarvam, only when both Wispr variables are set. | Wispr is skipped. |
| `WISPR_AUTH_HEADER` | The header name for the Wispr key, only if your dashboard shows one other than `Authorization: Bearer <key>` (for example `x-api-key`). | `Authorization: Bearer <key>` |
| `SARVAM_STT_MODEL` | Sarvam speech-to-text model. | `saaras:v4` |
| `SARVAM_TTS_MODEL` | Sarvam voice model. | `bulbul:v3` |
| `SARVAM_TTS_SPEAKER` | Sarvam voice. Speakers belong to a model, so change both together. | `priya` for Hindi and English, `kavitha` for Tamil |
| `SARVAM_CHAT_MODEL` | Sarvam model for slot hints. | `sarvam-105b` |
| `SARVAM_VISION_MODEL` | Sarvam model for reading passbook photos. | `gemma4` |

`GET /api/config` reports which services the server has keys for.

### The live demo build

The live demo is a static export of the same code, built with `PAGES=1 NEXT_PUBLIC_BASE_PATH=/aasravaani next build` after removing the API routes. `PAGES` and `NEXT_PUBLIC_BASE_PATH` are only for that build.

[.github/workflows/pages.yml](.github/workflows/pages.yml) runs the tests and publishes it on every push to `main`.

## Tests

**513 tests in 17 files** (`npm test`), plus a clean `npm run typecheck`. They cover:

- **The four example families**, end to end: Sunita, Lakshmi, Rekha and Anand.
- **The three chat stories:** Geeta checks and joins, Selvi's cover lapsed, and Arjun joins with no passbook.
- **The rules:**
  - suicide, murder and calamity,
  - the age line and the 30-day lien,
  - premiums sent back and premiums taken late,
  - late filing.
- **Openings in people's own words,** in all three languages and in Hinglish.
- **Corrections, skips, retries, greetings and off-script questions.**
- **Voice commands:** help, read it back, how many are left, pace, the bank brief and save, in all three languages. Lines that only sound like a command, such as *"how many more days"*, are not taken as one. Every command that Aasra tells people to say is checked to work. In voice only, the verdict, the form-ready lines and the retry and passbook lines are checked not to point at the screen, and every verdict is checked to include *"not the bank's decision"*.
- **Parsing:** digits, dates, times, names and places.
- **Care and distress,** at every step.
- **The papers:** the bank brief, the papers list, the joining form and the renewal reminder.
- **After the form:** the other money is only asked about (RuPay only for an accidental death, APY only when the passbook shows it), no line promises a payment, the complaint routes keep their limits and sources, and every printed page fits above its footer.
- **The state-wise toll-free numbers.**
- **Reliability:** the time limits and retries, and resume after a reload.

## Limits we know about

- **Aasra's check is not the bank's decision.** The bank and the insurer decide every claim.
- **Real keys:** the speech and vision services (Wispr Flow and Sarvam) have not yet been run here with real keys. The live demo uses the browser's own speech.
- **Passbook photos:** reading them has not been tested on worn, faded or handwritten passbooks.
- **Native review:** the Tamil copy, and the Hindi and Tamil of the newest lines (offline, resume, photo without signal, all of voice only, and the other money and complaint lines), still need a native speaker.
- **A few voice-only lines still mention the screen:** the lines after a pause and after the claim has ended name a button by its normal-screen name.
- **Voice only has not been tried by someone who is blind or has low vision.** It has been checked in a browser at phone and desktop sizes, not yet on real phones with TalkBack or VoiceOver, and the tones and vibration have not been checked on a phone.
- **The field test was two people,** not a pilot.
- **Death claims only.** PMSBY disability claims are not covered yet.
- **Not settled from the published terms:** whether PMSBY pays for a poisoning. Aasra asks rather than guesses.
- **The other money is a list of questions, not a check.**
  - **RuPay:** the card's own conditions (for example, whether it was used recently enough) are not checked.
  - **EDLI:** EPFO's page gives two different maximums, so only the ₹2.5 lakh minimum is quoted.
  - **APY:** the scheme notification gives the spouse the same pension, and the nominee the pension wealth on a death before 60. Any later option, such as the spouse continuing the account, is not checked, so Aasra only says to ask.
  - **Not included:** the National Family Benefit Scheme and e-Shram's accident cover.
  - **No complaint is filed for the family.** Aasra says where to go, and the family or someone they trust files it.
- **Toll-free gaps:** Jammu & Kashmir and Ladakh are not in the official toll-free list. There, Aasra sends the family to their branch.
- **Rate limit:** it is kept in memory on each server and keyed on `X-Forwarded-For`. With more than one instance, or an untrusted proxy, put the limit at the proxy instead.
- **Offline storage:** the offline copy keeps the files of every release a phone opens, until `VERSION` in [public/sw.js](public/sw.js) is changed.
- **`pdf-lib`** has had no release since 2021. `@cantoo/pdf-lib` is a maintained fork and the swap to consider.

## Sources

- **PMSBY:** [Rules](https://jansuraksha.gov.in/Files/PMSBY/English/Rules.pdf), [FAQ](https://jansuraksha.gov.in/Files/PMSBY/English/FAQ.pdf), [claim form](https://jansuraksha.gov.in/Files/PMSBY/English/ClaimForm.pdf), [joining form](https://jansuraksha.gov.in/Files/PMSBY/English/ApplicationForm.pdf)
- **PMJJBY:** [Rules](https://jansuraksha.gov.in/Files/PMJJBY/English/Rules.pdf), [FAQ](https://jansuraksha.gov.in/Files/PMJJBY/English/FAQ.pdf), [claim form](https://jansuraksha.gov.in/Files/PMJJBY/English/ClaimForm.pdf), [joining form](https://jansuraksha.gov.in/Files/PMJJBY/English/ApplicationForm.pdf)
- **State-wise Jan Suraksha toll-free numbers:** [jansuraksha.gov.in/Files/STATEWISETOLLFREE.pdf](https://jansuraksha.gov.in/Files/STATEWISETOLLFREE.pdf)
- **Tele-MANAS,** the government's tele-mental-health line: [telemanas.mohfw.gov.in](https://telemanas.mohfw.gov.in)
- **Complaints to the bank:** [Reserve Bank - Integrated Ombudsman Scheme, 2026](https://rbidocs.rbi.org.in/rdocs/content/pdfs/RBIOOS01072026OB_E.pdf), clause 10(1)(e) to (g); file online at [cms.rbi.org.in](https://cms.rbi.org.in)
- **Complaints to the insurer:** [Insurance Ombudsman Rules, 2017](https://www.cioins.co.in/notification/Insurance%20Ombudsman%20Rules,%202017%20-updated%20as%20on%2018.5.2021.pdf), rule 14; "does not charge any fees" from [cioins.co.in](https://www.cioins.co.in/)
- **RuPay card accident cover:** [pmjdy.gov.in/scheme](https://pmjdy.gov.in/scheme)
- **EDLI:** [epfo.gov.in, Employees' Deposit Linked Insurance](https://www.epfo.gov.in/insurance-scheme-edli/)
- **Atal Pension Yojana:** [scheme notification](https://jansuraksha.gov.in/Files/APY/English/Rules.pdf), paras 3 and 13
- **Extra papers asked for, and Bank Mitr commission:** MicroSave, [Policy Brief #20, "Securing the Masses: An Assessment of Jan Suraksha Schemes"](https://www.microsave.net/wp-content/uploads/2018/11/Jan_Suraksha_Policy_Brief20.pdf), February 2017
- **Settlement ratios and enrolment camps:** [Lok Sabha unstarred question 508](https://sansad.in/getFile/loksabhaquestions/annex/1712/AU508.pdf), 24 July 2023
- **Haqdarshak:** [haqdarshak.com](https://www.haqdarshak.com/)
- **When nothing is heard:** Google, [conversation design: errors](https://developers.google.com/assistant/conversation-design/errors)
