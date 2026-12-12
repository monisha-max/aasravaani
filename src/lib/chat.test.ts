import { describe, expect, it } from "vitest";
import { chatPassbook, chatStart, chatSwitchLanguage, chatTurn, ledgerRows, summarise, type ChatCard, type ChatResult } from "./chat";
import { CHAT_DEMOS, chatDemoById, examplePassbook, PASSBOOK_GEETA, PASSBOOK_SELVI } from "./chat-demo";
import { CHAT } from "./chat-copy";
import { joinValues } from "./joinvalues";
import type { Lang, Passbook } from "./types";

const today = "2026-12-09";
const opts = { today };

/** Plays a script and returns every turn's result. "<passbook>" sends the given passbook. */
function play(lang: Lang, lines: string[], pb: Passbook | null = null, on = opts): ChatResult[] {
  const out: ChatResult[] = [chatStart(lang)];
  for (const l of lines) {
    const prev = out[out.length - 1].state;
    out.push(l === "<passbook>" ? chatPassbook(prev, pb!, on) : chatTurn(prev, l, on));
  }
  return out;
}

const last = <T>(xs: T[]) => xs[xs.length - 1];
const said = (r: ChatResult) => r.say.map((u) => u.text).join(" ");
const card = <K extends ChatCard["kind"]>(rs: ChatResult[], kind: K) =>
  rs.flatMap((r) => r.cards).find((c): c is Extract<ChatCard, { kind: K }> => c.kind === kind);

describe("chat copy", () => {
  it("has every line in all three languages", () => {
    for (const [k, e] of Object.entries(CHAT)) for (const l of ["hi", "en", "ta"] as const) expect(e[l], `${k}.${l}`).toBeTruthy();
  });
});

describe("demo chats", () => {
  for (const d of CHAT_DEMOS) {
    it(`${d.id}: runs to the end without a misheard turn`, () => {
      const rs = play(d.lang, d.lines, d.passbook);
      for (const r of rs) expect(said(r)).not.toContain(CHAT.not_caught[d.lang]);
      const end = last(rs);
      if (d.id === "sunita") expect(end.claim?.events.some((e) => e.type === "done")).toBe(true);
      else expect(end.state.step).toBe("joinDone");
    });
  }
});

describe("check, then join: Geeta", () => {
  const d = chatDemoById("geeta")!;
  const rs = play(d.lang, d.lines, d.passbook);

  it("reads the passbook: accident cover on, life cover never taken", () => {
    const check = rs[2];
    const sum = card([check], "cover")!.summary;
    expect(sum.schemes.find((s) => s.scheme === "PMSBY")).toMatchObject({ status: "active", until: "2027-05-31" });
    expect(sum.schemes.find((s) => s.scheme === "PMJJBY")?.status).toBe("not_found");
    expect(sum).toMatchObject({ renewFrom: "2027-05-25", renewTo: "2027-06-01", keep: 20, inWindow: false });
    expect(said(check)).toContain("28 मई 2026");
    expect(said(check)).toContain("31 मई 2027");
    expect(check.state.step).toBe("checkNominee");
  });

  it("after joining life cover, the renewal reminder is for both covers at the full annual premium", () => {
    const f = card(rs, "joinForms")!;
    expect(f.schemes).toEqual(["PMJJBY"]);
    expect(f.total).toBe(228);
    expect(f).toMatchObject({ coverTo: "2027-05-31", renewFrom: "2027-05-25", renewTo: "2027-06-01", keep: 456 });
    expect(said(last(rs))).toContain("₹456");
  });

  it("offers only the cover she lacks, at this month's pro-rata premium", () => {
    expect(rs[3].state.offer).toEqual(["PMJJBY"]);
    const done = last(rs);
    expect(done.state.join.schemes).toEqual(["PMJJBY"]);
    const forms = card(rs, "joinForms")!;
    expect(forms.total).toBe(228);
    expect(forms.lien).toBe(true);
    expect(forms.coverTo).toBe("2027-05-31");
  });

  it("takes name, account and address from the passbook and confirms them", () => {
    const j = last(rs).state.join;
    expect(j).toMatchObject({
      name: "Geeta Devi",
      relativeName: "Mahesh Paswan",
      dob: "1992-03-14",
      account: "41029387561",
      ifsc: "DBGB0000512",
      village: "Belaganj",
      district: "Gaya",
      state: "Bihar",
      pin: "804403",
      mobile: "9876501234",
      kycDoc: "aadhaar",
      nomineeName: "Mahesh Paswan",
      nomineeRole: "husband",
      nomineeAge: 38,
      nomineeSameAddress: true,
    });
    // PMJJBY only: the disability question belongs to the PMSBY form.
    expect(j.disability).toBeNull();
  });

  it("speaks the nominee's name in her script, not the transliteration", () => {
    const ageAsk = rs.find((r) => r.state.step === "joinNomineeAge")!;
    expect(said(ageAsk)).toContain("महेश पासवान");
  });

  it("reports which form fields each turn wrote", () => {
    const mobileDone = rs.find((r) => r.filled.includes("mobile"))!;
    expect(mobileDone.filled).toEqual(["mobile"]);
  });
});

describe("lapsed cover: Selvi", () => {
  const d = chatDemoById("selvi")!;
  const rs = play(d.lang, d.lines, d.passbook);

  it("says both covers stopped, and why", () => {
    const sum = card([rs[2]], "cover")!.summary;
    for (const s of sum.schemes) expect(s).toMatchObject({ status: "lapsed", until: "2026-05-31", bounced: "2026-05-27" });
    const text = said(rs[2]);
    expect(text).toContain("27 மே 2026");
    expect(text).toContain("₹228");
    // The bounce was read aloud, so the "no debit seen" explanation is not added.
    expect(text).not.toContain(CHAT.lapsed_why_none.ta);
    expect(rs[2].state.step).toBe("checkOffer");
  });

  it("reads the balance beside the returned premium: Rs 12 was short of both", () => {
    const sum = card([rs[2]], "cover")!.summary;
    for (const s of sum.schemes) expect(s.missed).toMatchObject({ balance: 12, enough: false });
    const text = said(rs[2]);
    expect(text).toContain("வங்கியால் திருப்பி அனுப்பப்பட்டது");
    expect(text).toMatch(/அன்று பாஸ்புக்கில் ₹12 இருந்தது, .* பிரீமியத்துக்குப் போதாது\./);
    // Short of the premium: nothing for the bank to explain, so no "enough" line.
    expect(text).not.toContain("எழுத்துமூலம் கேளுங்கள்");
  });

  it("restarts both and adds a guardian for her minor daughter", () => {
    const j = last(rs).state.join;
    expect(j.schemes).toEqual(["PMSBY", "PMJJBY"]);
    expect(j).toMatchObject({ dob: "1981-08-05", relativeName: "Kumar", nomineeRole: "daughter", nomineeAge: 16, appointeeRole: "husband", appointeeName: "Kumar", disability: false, kycDoc: "epic", village: "Thiruvidaimarudur" });
    expect(joinValues("PMJJBY", j).appointeeRelation).toBe("Father");
    // Tamil has no "pr" cluster in writing; the form should still print the name as it is spelt in English.
    expect(joinValues("PMJJBY", j).nominee).toMatch(/^Priya\b/);
    expect(card(rs, "joinForms")!.total).toBe(248);
    expect(card(rs, "joinForms")!.keep).toBe(456);
  });
});

describe("join with no passbook: Arjun", () => {
  const d = chatDemoById("arjun")!;
  const rs = play(d.lang, d.lines, null);

  it("asks for the missing district, then reads the spoken PIN back", () => {
    const follow = rs.find((r) => said(r).includes(CHAT.ask_addr_more.en))!;
    expect(follow.state.addrFollow).toBe(true);
    const pinBack = rs.find((r) => said(r).includes("411 005"))!;
    expect(pinBack.state.step).toBe("joinPin");
    const j = last(rs).state.join;
    expect(j).toMatchObject({ name: "Arjun Mehta", relativeName: "Suresh Mehta", district: "Pune", state: "Maharashtra", pin: "411005", mobile: "9876501122", account: "391204485561", nomineeRole: "mother", nomineeAge: 54 });
    expect(j.addressLine).toContain("Shivaji Nagar");
  });

  it("reads account digits aloud in groups, one by one", () => {
    const back = rs.find((r) => r.state.confirm?.slot === "account")!;
    expect(back.say[0].text).toContain("3912 0448 5561");
    expect(back.say[0].speech).toContain("three nine one two");
  });
});

describe("menu routing", () => {
  it("sends a death story straight to the claim dialogue", () => {
    const sunita = chatDemoById("sunita")!;
    const r = chatTurn(chatStart("hi").state, sunita.lines[0], opts);
    expect(r.state.step).toBe("claim");
    expect(r.claim?.events.some((e) => e.type === "request_passbook")).toBe(true);
  });

  it("asks for the deceased's passbook, never reusing the speaker's own", () => {
    const rs = play("hi", ["@check", "<passbook>", "@menu"], PASSBOOK_GEETA);
    const story = chatTurn(last(rs).state, "मेरे पति महेश पासवान का 2 दिसंबर को सड़क दुर्घटना में देहांत हो गया। चालीस साल के थे।", opts);
    expect(story.claim?.events.some((e) => e.type === "verdict")).toBe(false);
    // His passbook goes to the claim, and does not replace hers for a later joining form.
    let r = story;
    while (r.expect !== "passbook" && r.state.step === "claim") r = chatTurn(r.state, "पता नहीं", opts);
    const claimPb = examplePassbook({ lang: "hi", flow: "claim" });
    const after = chatPassbook(r.state, claimPb, opts);
    expect(after.state.passbook?.holderName).toBe("GEETA DEVI");
    expect(after.state.step).toBe("claim");
  });

  it("routes join and check words, and re-offers the menu otherwise", () => {
    expect(chatTurn(chatStart("en").state, "I want to sign up", opts).state.step).toBe("joinDob");
    expect(chatTurn(chatStart("ta").state, "என் காப்பீடு செயலில் இருக்கா", opts).state.step).toBe("checkPassbook");
    const r = chatTurn(chatStart("hi").state, "नमस्ते", opts);
    expect(r.state.step).toBe("menu");
    expect(r.quick.map((q) => q.send)).toEqual(["@check", "@join", "@claim"]);
  });

  it("offers the joining form when there is no passbook", () => {
    const r = chatTurn(chatTurn(chatStart("hi").state, "@check", opts).state, "@nopb", opts);
    expect(r.quick.map((q) => q.send)).toContain("@join");
  });
});

describe("age and eligibility", () => {
  const joinAt = (dob: string) => play("en", ["@join", dob]);

  it("turns away under-18s and those 70 or over", () => {
    expect(last(joinAt("1 January 2010")).state.flow).toBe("menu");
    expect(said(last(joinAt("1 January 2010")))).toContain(CHAT.too_young.en);
    expect(said(last(joinAt("1 January 1955")))).toContain(CHAT.too_old.en);
  });

  it("offers only accident cover from 51 to 69, without asking which", () => {
    const r = last(joinAt("1 January 1971"));
    expect(r.state.join.schemes).toEqual(["PMSBY"]);
    expect(r.state.step).toBe("joinName");
  });

  it("says why when a lapsed life cover cannot restart past 50", () => {
    const oldPb: Passbook = { ...PASSBOOK_SELVI, holderName: "SELVI K" };
    const rs = play("en", ["@check", "<passbook>", "yes", "3 March 1972"], oldPb);
    const r = last(rs);
    expect(r.state.join.schemes).toEqual(["PMSBY"]);
    expect(said(r)).toContain("54");
  });

  it("accepts an age instead of a date", () => {
    const r = last(play("hi", ["@join", "मेरी उम्र बत्तीस साल है"]));
    expect(r.state.age).toBe(32);
    expect(r.state.step).toBe("joinSchemes");
  });
});

describe("dates of birth", () => {
  const dob = (lang: Lang, s: string) => last(play(lang, ["@join", s])).state.join.dob;

  it("hears the year however it is said", () => {
    expect(dob("hi", "बारह अगस्त उन्नीस सौ अट्ठानवे")).toBe("1998-08-12");
    expect(dob("en", "12 August nineteen ninety eight")).toBe("1998-08-12");
    expect(dob("en", "5th of May two thousand one")).toBe("2001-05-05");
    expect(dob("ta", "5 ஆகஸ்ட் 1981")).toBe("1981-08-05");
  });

  it("asks for the year when only a day and month are said", () => {
    const r = last(play("hi", ["@join", "चौदह मार्च"]));
    expect(r.state.step).toBe("joinDob");
    expect(said(r)).toContain(CHAT.dob_need_year.hi);
  });
});

describe("numbers read back", () => {
  const toMobile = ["@join", "12 August 1998", "both", "My name is Arjun Mehta", "@skip", "Shivaji Nagar, District Pune, Maharashtra 411005", "yes"];

  it("asks again on no, and commits only after a yes", () => {
    const rs = play("en", [...toMobile, "9876501122", "no", "9876501133", "yes"]);
    const atNo = rs[rs.length - 2 - 1];
    expect(said(atNo)).toContain(CHAT.digits_again.en);
    expect(atNo.state.join.mobile).toBeNull();
    const fixed = last(rs);
    expect(fixed.state.join.mobile).toBe("9876501133");
    expect(fixed.state.step).toBe("joinAccount");
  });

  it("treats a corrected number as a new read-back", () => {
    const rs = play("en", [...toMobile, "9876501122", "9876501199"]);
    expect(last(rs).state.confirm?.value).toBe("9876501199");
    expect(last(rs).state.join.mobile).toBeNull();
  });

  it("moves on from a skippable question after repeated misses", () => {
    const rs = play("en", [...toMobile, "hmm", "hmm", "hmm"]);
    expect(said(rs[rs.length - 2])).toContain(CHAT.type_hint.en);
    expect(last(rs).state.step).toBe("joinAccount");
    expect(last(rs).state.join.mobile).toBeNull();
  });
});

describe("review and change", () => {
  const arjun = chatDemoById("arjun")!;
  const toReview = arjun.lines.slice(0, -1);

  it("changes only the nominee and returns to the review", () => {
    const rs = play("en", [...toReview, "@change", "@f_nominee", "my wife Priya Mehta", "30", "yes"]);
    const r = last(rs);
    expect(r.state.step).toBe("joinReview");
    expect(r.state.join).toMatchObject({ nomineeName: "Priya Mehta", nomineeRole: "wife", nomineeAge: 30, name: "Arjun Mehta", pin: "411005" });
    expect(said(r)).toContain("Priya Mehta, wife");
  });

  it("re-asks the date of birth and the schemes when the date changes", () => {
    const rs = play("en", [...toReview, "change the date of birth", "1 January 1971"]);
    const r = last(rs);
    expect(r.state.join.dob).toBe("1971-01-01");
    expect(r.state.join.schemes).toEqual(["PMSBY"]);
    expect(r.state.step).toBe("joinReview");
  });
});

describe("summarise", () => {
  it("does not call a cover lapsed from pages that end before this year's renewal", () => {
    const old: Passbook = { txns: PASSBOOK_SELVI.txns.filter((t) => t.date < "2026-01-01") };
    const s = summarise(old, today).schemes;
    expect(s.map((x) => x.status)).toEqual(["no_evidence", "no_evidence"]);
  });

  it("counts a probable premium in what to keep: the bank will try that debit too", () => {
    const pb: Passbook = {
      txns: [
        { date: "2026-05-28", narration: "INS PREM AUTO DEBIT", debit: 436 },
        { date: "2026-08-02", narration: "CASH DEP", credit: 900 },
      ],
    };
    const s = summarise(pb, today);
    expect(s.schemes.find((x) => x.scheme === "PMJJBY")?.status).toBe("likely_active");
    expect(s.keep).toBe(436);
  });

  it("knows when the renewal week is now", () => {
    const s = summarise(PASSBOOK_GEETA, "2027-05-27");
    expect(s.inWindow).toBe(true);
    expect(s.renewFrom).toBe("2027-05-25");
  });
});

describe("ledger notes", () => {
  it("explains each line in the person's language", () => {
    const rows = ledgerRows(PASSBOOK_GEETA, "en");
    expect(rows.find((r) => r.txn.narration.startsWith("PMSBY"))).toMatchObject({ tone: "premium", scheme: "PMSBY" });
    expect(rows.find((r) => r.txn.narration.startsWith("PMSBY"))?.gloss).toMatch(/Jun 2026.*May 2027/);
    expect(rows.find((r) => r.txn.narration === "PM KISAN DBT")?.gloss).toBe(CHAT.g_kisan.en);
    expect(rows.find((r) => r.txn.narration === "UPI/RAHUL KIRANA")?.gloss).toContain("Rahul Kirana");
    const selvi = ledgerRows(PASSBOOK_SELVI, "ta");
    expect(selvi.filter((r) => r.tone === "bounce")).toHaveLength(2);
    expect(selvi.find((r) => r.txn.narration === "BY CLG MILK SOCIETY")?.gloss).toContain("Milk Society");
  });
});

describe("language and passbook mid-chat", () => {
  it("re-asks the current question in the new language", () => {
    const rs = play("hi", ["@join"]);
    const r = chatSwitchLanguage(last(rs).state, "ta", opts);
    expect(r.state.lang).toBe("ta");
    expect(said(r)).toContain(CHAT.ask_dob.ta);
  });

  it("fills name and account from a passbook sent during the form", () => {
    const rs = play("en", ["@join", "12 August 1998", "both"]);
    const r = chatPassbook(last(rs).state, PASSBOOK_GEETA, opts);
    expect(r.state.join.name).toBe("Geeta Devi");
    expect(r.state.join.account).toBe("41029387561");
    expect(said(r)).toContain("Geeta Devi");
  });

  it("picks the example passbook for the flow and language", () => {
    expect(examplePassbook({ lang: "ta", flow: "check" })).toBe(PASSBOOK_SELVI);
    expect(examplePassbook({ lang: "hi", flow: "check" })).toBe(PASSBOOK_GEETA);
    expect(examplePassbook({ lang: "hi", flow: "claim" }).holderName).toMatch(/RAMESH/);
  });
});

describe("off-script lines in the chat", () => {
  it("self-harm at the menu: the care line and a tap-to-call Tele-MANAS card", () => {
    const rs = play("en", ["I don't want to live anymore"]);
    expect(said(last(rs))).toContain("14416");
    expect(card(rs, "helpline")).toMatchObject({ kind: "helpline", line: "telemanas" });
  });

  it("the card sits right after the line that names the number", () => {
    const r = last(play("hi", ["मैं मर जाना चाहती हूँ"]));
    const c = r.cards.find((x) => x.kind === "helpline") as Extract<ChatCard, { kind: "helpline" }>;
    expect(r.say[c.after - 1].text).toContain("14416");
  });

  it("'can you hear me' is answered, and the menu stays", () => {
    const r = last(play("en", ["can you hear me?"]));
    expect(said(r)).toContain("I can hear you");
  });

  it("'switch to Tamil' switches the chat", () => {
    const r = last(play("en", ["switch to Tamil"]));
    expect(r.state.lang).toBe("ta");
  });

  it("inside a claim, the claim's own care handling runs, with its card", () => {
    const rs = play("en", ["claim", "my husband Ramesh died on 10 November in a road accident", "I can't do this anymore"]);
    expect(said(last(rs))).toContain("no hurry");
    expect(last(rs).cards.some((c) => c.kind === "helpline" && c.line === "telemanas")).toBe(true);
  });
});

describe("a correction after the papers", () => {
  it("is taken, says the form changed, and keeps the share and menu chips", () => {
    const d = chatDemoById("sunita")!;
    const rs = play(d.lang, d.lines, d.passbook);
    const end = last(rs);
    const before = end.state.claim?.claim.deathDate;
    expect(before).toBeTruthy();
    const r = chatTurn(end.state, d.lang === "hi" ? "नहीं, तारीख 21 नवंबर थी" : "no, the date was 21 November", opts);
    expect(r.claim?.events.some((e) => e.type === "updated" || e.type === "verdict")).toBe(true);
    expect(r.state.claim?.claim.deathDate).not.toBe(before);
    expect(r.quick.map((q) => q.send)).toEqual(expect.arrayContaining(["@share", "@menu"]));
  });
});
