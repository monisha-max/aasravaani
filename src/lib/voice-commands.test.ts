/**
 * Voice commands: everything the screen offers can be asked for out loud, for someone who cannot see it.
 * The phrases Aasra itself tells people to say must all work, and the lines that only look like commands
 * (a question about the money, a name, a story) must not be taken as one.
 */
import { describe, expect, it } from "vitest";
import { PERSONAS, personaById } from "./demo";
import { currentAssessment, start, turn, withPassbook, type TurnOptions, type TurnResult } from "./dialogue";
import { buildBrief } from "./brief";
import { parseCommand } from "./intents";
import { asksRepeat } from "./nlu";
import { COPY, say, type CopyKey } from "./copy";
import { ui } from "./ui-copy";
import { LANGS, type Lang } from "./types";

const today = "2026-11-28";

function play(id: string): TurnResult {
  const p = personaById(id)!;
  let r = start(p.lang);
  for (const line of p.lines) r = line === "<passbook>" ? withPassbook(r.state, p.passbook!, { today }) : turn(r.state, line, { today });
  return r;
}

const said = (r: TurnResult) => r.say.map((u) => u.text).join(" ");
const spoken = (r: TurnResult) => r.say.map((u) => u.speech).join(" ");
const kind = (text: string) => parseCommand(text)?.kind ?? null;
const voice = { today, voice: true };

/** Hindi, mid-story: name, date and cause known, now asking when the accident happened. */
const opening = () => turn(start("hi").state, "मेरे पति रमेश कुमार का 20 नवंबर को सड़क दुर्घटना में देहांत हो गया", { today });
/** The same in English. */
const openingEn = () => turn(start("en").state, "My husband Ramesh Kumar died in a road accident on 20 November", { today });
/** What Aasra says when asked to repeat the question: the command answers must end the same way. */
const question = (r: TurnResult, line: string) => turn(r.state, line, { today }).say.at(-1)!.text;

describe("parseCommand", () => {
  it.each([
    ["पढ़कर सुनाइए", "read_back"],
    ["फ़ॉर्म में क्या लिखा है", "read_back"],
    ["read it back", "read_back"],
    ["what have you written", "read_back"],
    ["படித்துக் காட்டுங்கள்", "read_back"],
    ["कितने सवाल बाकी हैं", "progress"],
    ["how many questions are left", "progress"],
    ["எத்தனை கேள்விகள் உள்ளன", "progress"],
    ["मदद", "help"],
    ["help please", "help"],
    ["what can I say", "help"],
    ["உதவி", "help"],
    ["धीरे बोलिए", "pace"],
    ["speak slowly", "pace"],
    ["மெதுவாகப் பேசுங்கள்", "pace"],
    ["थोड़ा जल्दी बोलिए", "pace"],
    ["बैंक में क्या बोलूँ", "brief"],
    ["what do I say at the bank", "brief"],
    ["வங்கியில் என்ன சொல்ல வேண்டும்", "brief"],
    ["फ़ॉर्म सेव कीजिए", "save"],
    ["save the form", "save"],
    ["படிவத்தைச் சேமியுங்கள்", "save"],
  ] as const)("%s → %s", (text, want) => {
    expect(kind(text)).toBe(want);
  });

  it("knows slower from faster", () => {
    expect(parseCommand("धीरे बोलिए")).toEqual({ kind: "pace", pace: "slower" });
    expect(parseCommand("too fast")).toEqual({ kind: "pace", pace: "slower" });
    expect(parseCommand("speak faster")).toEqual({ kind: "pace", pace: "faster" });
  });

  it("asks for the brief, not help, when the bank is named", () => {
    // "बैंक में क्या बोलूँ" has "क्या बोलूँ" in it, which on its own is a request for help.
    expect(kind("बैंक में क्या बोलूँ?")).toBe("brief");
    expect(kind("क्या बोलूँ?")).toBe("help");
  });

  it.each([
    // When the money comes has its own answer; it is not "how many questions".
    "how many more days",
    "how long will it take",
    "कब तक मिलेगा",
    "कितने दिन लगेंगे",
    "पैसा कब आएगा",
    // "तेज़ बोलिए" is louder as often as faster.
    "तेज़ बोलिए",
    // Help said inside a sentence is a person asking for help, not for the list of commands.
    "मुझे पैसे के लिए मदद चाहिए क्योंकि घर में कोई कमाने वाला नहीं है",
    "help me fill the form for my husband who died last week",
    // Answers.
    "रमेश कुमार",
    "मेरे पति का देहांत हो गया",
    "I want to save money for my children",
    "",
  ])("%j is not a command", (text) => {
    expect(parseCommand(text)).toBeNull();
  });

  it("ignores a long line even when it has a command in it", () => {
    expect(parseCommand("मेरे पति रमेश कुमार का देहांत हो गया, अब पढ़कर सुनाइए कि क्या लिखा है")).toBeNull();
  });
});

describe("every phrase Aasra tells people to say works", () => {
  // The phrases are quoted from the copy, so a change to the copy that breaks one fails here.
  const told: Record<Lang, { help: string[]; done: string[] }> = {
    hi: { help: ["फिर से बोलिए", "पढ़कर सुनाइए", "कितने सवाल बाकी हैं", "धीरे बोलिए"], done: ["बैंक में क्या बोलना है", "फ़ॉर्म पढ़कर सुनाइए", "फ़ॉर्म सेव कीजिए"] },
    en: { help: ["say that again", "read it back", "how many questions are left", "speak slowly"], done: ["what do I say at the bank", "read the form", "save the form"] },
    ta: {
      help: ["மீண்டும் சொல்லுங்கள்", "படித்துக் காட்டுங்கள்", "எத்தனை கேள்விகள் உள்ளன", "மெதுவாகப் பேசுங்கள்"],
      done: ["வங்கியில் என்ன சொல்ல வேண்டும்", "படிவத்தைப் படித்துக் காட்டுங்கள்", "படிவத்தைச் சேமியுங்கள்"],
    },
  };
  const LANGS: Lang[] = ["hi", "en", "ta"];

  it.each(LANGS)("%s: the help lines quote phrases that parse", (L) => {
    const { help, done } = told[L];
    for (const p of help) expect(say(L, "help")).toContain(p);
    for (const p of done) expect(say(L, "help_done")).toContain(p);
    expect(asksRepeat(help[0])).toBe(true);
    expect(help.slice(1).map(kind)).toEqual(["read_back", "progress", "pace"]);
    expect(done.map(kind)).toEqual(["brief", "read_back", "save"]);
  });

  it.each(LANGS)("%s: the voice-only screen's spoken hints and buttons parse", (L) => {
    expect(kind(ui(L, "voSayReadBack"))).toBe("read_back");
    expect(kind(ui(L, "voSayHelp"))).toBe("help");
    expect(kind(ui(L, "voSayBrief"))).toBe("brief");
    expect(kind(ui(L, "voSaySave"))).toBe("save");
    // "say help at any time"
    expect(ui(L, "voIntro").toLowerCase()).toContain(ui(L, "voSayHelp").toLowerCase());
    // The done hint names the same three things the buttons do.
    const done = ui(L, "voDone").toLowerCase();
    for (const k of ["voSayReadBack", "voSaySave", "voSayBrief"] as const) expect(done).toContain(ui(L, k).replace(/\?$/, "").toLowerCase());
  });
});

describe("read it back", () => {
  it("says what is on the form so far, then asks the open question again", () => {
    const r0 = openingEn();
    const r = turn(r0.state, "read it back", { today });
    const text = said(r);
    expect(text).toMatch(/^Here is what is on the form so far\./);
    expect(text).toContain("Who died: your husband.");
    expect(text).toContain("Name: Ramesh Kumar.");
    expect(text).toMatch(/Date of death: 20 November/);
    expect(text).toMatch(/Cause: /);
    // Nothing changed, and the question still open is asked again.
    expect(r.state.step).toBe(r0.state.step);
    expect(r.state.claim).toEqual(r0.state.claim);
    expect(r.say.at(-1)!.text).toBe(question(r0, "say that again"));
  });

  it("works in Hindi, in chat as well as by voice", () => {
    const r0 = opening();
    const r = turn(r0.state, "पढ़कर सुनाइए", { today });
    expect(said(r)).toMatch(/^अब तक फ़ॉर्म में यह लिखा है।/);
    expect(said(r)).toContain("नाम: रमेश कुमार।");
    expect(said(r)).toMatch(/कैसे हुआ: .+ से।/);
    expect(r.state.step).toBe(r0.state.step);
  });

  it("says so when nothing is written yet", () => {
    const r0 = start("en");
    const r = turn(r0.state, "read it back", { today });
    expect(said(r)).toContain("Nothing is on the form yet.");
    expect(r.state.step).toBe(r0.state.step);
  });

  it("at the end, reads the whole form in three parts, numbers in groups", () => {
    const done = play("sunita");
    expect(done.state.step).toBe("done");
    const r = turn(done.state, "फ़ॉर्म पढ़कर सुनाइए", voice);
    expect(r.say).toHaveLength(3);
    expect(r.say[0].text).toMatch(/^फ़ॉर्म में यह लिखा है।/);
    expect(r.say[0].text).toContain("नाम: रमेश कुमार");
    expect(r.say[1].text).toContain("खाता नंबर: 3847 1029 563।");
    expect(r.say[2].text).toContain("आपका नाम: Sunita Devi");
    expect(r.say[2].text).toMatch(/मोबाइल नंबर: [\d ]+/);
    // The voice reads numbers in groups, never as one long number.
    expect(spoken(r)).not.toContain("38471029563");
    expect(spoken(r)).not.toContain("9876543210");
    expect(r.state.step).toBe("done");
  });

  it("is not taken as the answer to a question", () => {
    // At the name question, "क्या लिखा है" is not a name.
    const r0 = turn(start("hi").state, "मेरे पति का देहांत हो गया", { today });
    const r = turn(r0.state, "क्या लिखा है", { today });
    expect(r.state.claim.deceasedName).toBe(r0.state.claim.deceasedName);
    expect(r.state.step).toBe(r0.state.step);
  });
});

describe("how many questions are left", () => {
  it("before the verdict, counts to the verdict and asks the question again", () => {
    const r0 = opening();
    const r = turn(r0.state, "कितने सवाल बाकी हैं", { today });
    expect(said(r)).toMatch(/बीमे के बारे में बताने से पहले लगभग \d+ सवाल और।|बस यही एक सवाल/);
    expect(r.state.step).toBe(r0.state.step);
    expect(r.say.at(-1)!.text).toBe(question(r0, "फिर से बोलिए"));
  });

  it("at the end, says the form is ready", () => {
    const r = turn(play("anand").state, "how many questions are left", { today });
    expect(said(r)).toContain("The questions are finished. The form is ready.");
  });
});

describe("commands only a voice user gets", () => {
  it("help, pace, brief and save pass through in chat, where the screen already shows them", () => {
    const r0 = opening();
    for (const line of ["मदद", "धीरे बोलिए", "बैंक में क्या बोलूँ"]) {
      const r = turn(r0.state, line, { today });
      expect(r.events.some((e) => e.type === "pace" || e.type === "brief" || e.type === "save")).toBe(false);
      expect(said(r)).not.toContain(say("hi", "help"));
      expect(said(r)).not.toContain(say("hi", "pace_slower"));
      expect(said(r)).not.toContain(say("hi", "brief_not_yet"));
    }
  });

  it("help lists what can be said, then asks the question again", () => {
    const r0 = opening();
    const r = turn(r0.state, "मदद", voice);
    expect(said(r)).toContain(say("hi", "help"));
    expect(r.say.at(-1)!.text).toBe(question(r0, "फिर से बोलिए"));
    expect(r.state.step).toBe(r0.state.step);
  });

  it("help at the end lists the things to do with the form", () => {
    const r = turn(play("sunita").state, "मदद", voice);
    expect(said(r)).toContain(say("hi", "help_done"));
  });

  it("speak slowly: an event for the screen, a reply, and the question again", () => {
    const r0 = opening();
    const r = turn(r0.state, "धीरे बोलिए", voice);
    expect(r.events).toContainEqual({ type: "pace", pace: "slower" });
    expect(said(r)).toContain(say("hi", "pace_slower"));
    expect(r.say.at(-1)!.text).toBe(question(r0, "फिर से बोलिए"));
    expect(r.state.claim).toEqual(r0.state.claim);

    const f = turn(r0.state, "speak faster", voice);
    expect(f.events).toContainEqual({ type: "pace", pace: "faster" });
  });

  it("the bank brief and saving wait for the form", () => {
    const r0 = opening();
    const b = turn(r0.state, "बैंक में क्या बोलूँ", voice);
    expect(said(b)).toContain(say("hi", "brief_not_yet"));
    expect(b.events.some((e) => e.type === "brief")).toBe(false);
    const s = turn(r0.state, "फ़ॉर्म सेव कीजिए", voice);
    expect(said(s)).toContain(say("hi", "save_not_yet"));
    expect(s.events.some((e) => e.type === "save")).toBe(false);
    expect(s.state.step).toBe(r0.state.step);
  });

  it("when the form is ready, asks the screen for the brief and the PDF", () => {
    const done = play("sunita");
    const b = turn(done.state, "बैंक में क्या बोलूँ", voice);
    expect(b.events).toContainEqual({ type: "brief" });
    // The brief is spoken by the screen, so the turn itself says nothing over it.
    expect(b.say).toHaveLength(0);
    const s = turn(done.state, "फ़ॉर्म सेव कीजिए", voice);
    expect(s.events).toContainEqual({ type: "save" });
    expect(said(s)).toContain(say("hi", "saving"));
    expect(s.state.step).toBe("done");
  });
});

describe("the bank brief for someone who cannot see", () => {
  it("asks the clerk to read the form aloud before signing, only when asked to", () => {
    const r = play("sunita");
    const a = currentAssessment(r.state, today);
    const plain = buildBrief(r.state, a)!;
    const read = buildBrief(r.state, a, { readToMe: true })!;
    const ask = say("hi", "counter_read_to_me");
    expect(plain.counter).not.toContain(ask);
    expect(read.counter).toContain(ask);
    // Said before the closing thank-you, so it is not lost after it.
    expect(read.counter.indexOf(ask)).toBe(read.counter.indexOf(say("hi", "counter_ack")) - 1);
    // And it is in what the voice reads out, not only on the screen.
    expect(read.sections.find((s) => s.id === "counter")!.speech).toContain(ask);
  });
});

describe("voice only: nothing is pointed at, and the verdict says whose check it is", () => {
  const vo = { today, voice: true, voiceOnly: true };
  /** Every turn of a persona's claim, each answer given with these options. */
  const turns = (id: string, opts: TurnOptions) => {
    const p = personaById(id)!;
    const out = [start(p.lang)];
    for (const line of p.lines) {
      const r = out.at(-1)!;
      out.push(line === "<passbook>" ? withPassbook(r.state, p.passbook!, opts) : turn(r.state, line, opts));
    }
    return out;
  };
  const texts = (r: TurnResult) => r.say.map((u) => u.text);
  const the = (rs: TurnResult[], type: string) => rs.find((r) => r.events.some((e) => e.type === type))!;
  /** Words that send someone to look at the screen. */
  const POINTS: Record<Lang, string[]> = {
    hi: ["नीचे", "सूची", "टाइप", "छू", "लिख भी"],
    en: ["below", "the list", "type", "tap"],
    ta: ["கீழே", "பட்டியல", "தட்டச்சு", "தொட்டு"],
  };
  const points = (t: string, L: Lang) => POINTS[L].some((w) => t.toLowerCase().includes(w));
  const sentences = (t: string) => t.split(/(?<=[.।])\s+/);

  it.each(PERSONAS.map((p) => p.id))("%s: the verdict is first said to be Aasra's check, not the bank's", (id) => {
    const line = say(personaById(id)!.lang, "not_bank_decision");
    const screen = texts(the(turns(id, voice), "verdict"));
    const heard = texts(the(turns(id, vo), "verdict"));
    expect(screen).not.toContain(line);
    expect(heard.filter((t) => t === line)).toHaveLength(1);
    // Nothing else in the turn changes, and it comes before the verdict rather than after the question.
    expect(heard.filter((t) => t !== line)).toEqual(screen);
    expect(heard.indexOf(line)).toBeLessThan(heard.length - 1);
  });

  it("the verdict card shows the same words she says", () => {
    for (const L of LANGS) expect(ui(L, "notBankDecision")).toBe(say(L, "not_bank_decision"));
  });

  it.each(PERSONAS.map((p) => p.id))("%s: the form-ready turn says the papers and points at nothing", (id) => {
    const L = personaById(id)!.lang;
    const screen = texts(the(turns(id, voice), "done"));
    const heard = texts(the(turns(id, vo), "done"));
    expect(screen.some((t) => points(t, L))).toBe(true);
    expect(heard.some((t) => points(t, L))).toBe(false);
    // The brief "below" is not announced (the screen asks for it by voice next) ...
    expect(heard).not.toContain(say(L, "done_close"));
    // ... and the form-ready line loses only its "download it below" sentence: the papers are all still said.
    const [a, b] = [sentences(screen[0]), sentences(heard[0])];
    expect(b.every((x) => a.includes(x))).toBe(true);
    expect(a.filter((x) => !b.includes(x))).toHaveLength(1);
  });

  it("after the form is ready, says what can be said instead of what to tap", () => {
    const done = turns("sunita", vo).at(-1)!.state;
    expect(texts(turn(done, "धन्यवाद", voice))).toContain(say("hi", "done_again"));
    const heard = texts(turn(done, "धन्यवाद", vo));
    expect(heard).toContain(say("hi", "thanks_back"));
    expect(heard).not.toContain(say("hi", "done_again"));
    expect(heard.slice(-2)).toEqual([say("hi", "progress_done"), say("hi", "help_done")]);
  });

  it("a second miss gives an example, without offering to type it", () => {
    const r0 = opening();
    const twice = (o: TurnOptions) => turn(turn(r0.state, "केला", o).state, "केला", o);
    const screen = texts(twice(voice));
    const heard = texts(twice(vo));
    expect(screen.at(-1)).toContain(say("hi", "retry_example", { example: "" }).split(":")[0]);
    expect(heard.slice(0, -1)).toEqual(screen.slice(0, -1));
    expect(screen.at(-1)!.startsWith(heard.at(-1)!)).toBe(true);
    expect(points(heard.at(-1)!, "hi")).toBe(false);
  });

  it("when it is not working for them, does not suggest typing", () => {
    const r0 = opening();
    expect(texts(turn(r0.state, "यह काम नहीं कर रहा", voice))).toContain(say("hi", "frustrated"));
    const heard = turn(r0.state, "यह काम नहीं कर रहा", vo);
    expect(texts(heard)).toContain(say("hi", "frustrated_vo"));
    expect(heard.say.at(-1)!.text).toBe(question(r0, "फिर से बोलिए"));
  });

  it("asked for the passbook, names the button the voice-only way", () => {
    const r0 = turns("sunita", vo)[1];
    expect(r0.expect).toBe("passbook");
    const heard = turn(r0.state, "हाँ", vo);
    expect(texts(heard)).toContain(say("hi", "passbook_go_vo"));
    expect(heard.events).toContainEqual({ type: "request_passbook" });
    expect(texts(turn(r0.state, "हाँ", voice))).toContain(say("hi", "passbook_go"));
  });

  it("every voice-only line is its screen line with the pointing taken out", () => {
    const keys = (Object.keys(COPY) as CopyKey[]).filter((k) => k.endsWith("_vo"));
    expect(keys.length).toBeGreaterThan(0);
    const blanks = (t: string) => (t.match(/\{\w+\}/g) ?? []).sort();
    for (const key of keys) {
      const base = key.slice(0, -3) as CopyKey;
      for (const L of LANGS) {
        expect(blanks(COPY[key][L]), `${key}.${L}`).toEqual(blanks(COPY[base][L]));
        expect(points(COPY[base][L], L), `${base}.${L} points`).toBe(true);
        expect(points(COPY[key][L], L), `${key}.${L} still points`).toBe(false);
      }
    }
  });
});
