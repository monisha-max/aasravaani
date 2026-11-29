import { PERSONAS } from "../src/lib/demo";
import { start, turn, withPassbook } from "../src/lib/dialogue";
import { formValues } from "../src/lib/fill";
import { assess } from "../src/lib/rules";

const today = "2026-11-28";
const only = process.argv[2];
for (const p of PERSONAS) {
  if (only && p.id !== only) continue;
  console.log("\n=================", p.id, p.lang);
  let r = start(p.lang);
  r.say.forEach((u) => console.log("A:", u.text));
  for (const line of p.lines) {
    if (line === "<passbook>") {
      console.log("U: [passbook photo]");
      r = withPassbook(r.state, p.passbook!, { today });
    } else {
      console.log("U:", line);
      r = turn(r.state, line, { today });
    }
    r.say.forEach((u) => console.log("A:", u.text));
    console.log("   [step=" + r.state.step + " expect=" + r.expect + " filled=" + r.filled.join(",") + " events=" + r.events.map((e) => e.type).join(",") + "]");
  }
  console.log("FINAL step:", r.state.step, "forms:", r.state.forms);
  console.log(JSON.stringify(r.state.claim));
  const a = assess({ claim: r.state.claim, passbook: r.state.passbook }, today);
  for (const f of r.state.forms) console.log(f, JSON.stringify(formValues(f, r.state.claim, r.state.passbook, a, today)));
}
