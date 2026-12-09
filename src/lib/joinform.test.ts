import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { PDFDocument, StandardFonts } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { fillJoinForm, JOIN_BLANKS, JOIN_MAP, JOIN_PAGE_H, JOIN_PAGE_W, layoutCell } from "./joinform";
import { appointeeRelationToNominee, joiningPremium, joinValues, type JoinFieldId } from "./joinvalues";
import { emptyJoin, SCHEMES, type JoinData } from "./types";

const GEETA: JoinData = {
  ...emptyJoin(),
  schemes: ["PMSBY", "PMJJBY"],
  name: "Geeta Devi",
  relativeName: "Mahesh Paswan",
  dob: "1992-03-14",
  addressLine: "Vill Belaganj, PO Belaganj, Dist Gaya, Bihar 804403",
  village: "Belaganj",
  district: "Gaya",
  state: "Bihar",
  pin: "804403",
  mobile: "9876501234",
  account: "41029387561",
  bank: "Dakshin Bihar Gramin Bank",
  branch: "Belaganj",
  ifsc: "DBGB0000512",
  kycDoc: "aadhaar",
  disability: false,
  nomineeName: "Mahesh Paswan",
  nomineeRole: "husband",
  nomineeAge: 38,
  nomineeSameAddress: true,
};

const template = (s: string) => new Uint8Array(readFileSync(path.join(__dirname, `../../public/forms/${s.toLowerCase()}-join-form.pdf`)));

describe("joining form map", () => {
  for (const scheme of SCHEMES) {
    it(`${scheme}: every cell is on the page and no two cells overlap`, () => {
      const cells = Object.entries(JOIN_MAP[scheme]);
      for (const [, c] of cells) {
        expect(c.x0).toBeGreaterThan(0);
        expect(c.x1).toBeLessThan(JOIN_PAGE_W);
        expect(c.top).toBeGreaterThanOrEqual(0);
        expect(c.bottom).toBeLessThan(JOIN_PAGE_H);
        expect(c.bottom - c.top).toBeGreaterThanOrEqual(14);
      }
      for (let i = 0; i < cells.length; i++)
        for (let j = i + 1; j < cells.length; j++) {
          const a = cells[i][1], b = cells[j][1];
          const overlap = a.x0 < b.x1 && b.x0 < a.x1 && a.top < b.bottom && b.top < a.bottom;
          expect(overlap, `${cells[i][0]} overlaps ${cells[j][0]}`).toBe(false);
        }
    });
  }

  it("has no disability row on the PMJJBY form", () => {
    expect(JOIN_MAP.PMJJBY.disability).toBeUndefined();
    expect(JOIN_MAP.PMSBY.disability).toBeDefined();
  });
});

describe("joinValues", () => {
  it("fills what was said and leaves identity numbers blank", () => {
    const v = joinValues("PMSBY", GEETA);
    expect(v.holderName).toBe("Geeta Devi");
    expect(v.dob).toBe("14/03/1992");
    expect(v.kycDoc).toBe("Aadhaar card");
    expect(v.kycEnclosed).toBe("Aadhaar card");
    expect(v.disability).toBe("No");
    expect(v.nominee).toBe("Mahesh Paswan. Same address as account holder");
    expect(v.nomineeDob).toBe("Age 38 years");
    expect(v.nomineeRelation).toBe("Husband");
    expect(v.slipName).toBe("Geeta Devi");
    expect(v.slipAccount).toBe("41029387561");
    // There is no field id for KYC number, PAN, Aadhaar or e-mail at all.
    for (const k of Object.keys(v)) expect(k).not.toMatch(/aadhaar|pan|email|kycId/i);
  });

  it("never writes the disability answer on the PMJJBY form", () => {
    expect(joinValues("PMJJBY", { ...GEETA, disability: true, disabilityDetail: "Left leg" }).disability).toBeUndefined();
  });

  it("writes a guardian only for a minor nominee and derives the relation to the nominee", () => {
    const minor = { ...GEETA, nomineeName: "Ravi Kumar", nomineeRole: "son" as const, nomineeAge: 9, appointeeName: "Mahesh Paswan", appointeeRole: "husband" as const };
    const v = joinValues("PMJJBY", minor);
    expect(v.appointee).toBe("Mahesh Paswan. Same address as account holder");
    expect(v.appointeeRelation).toBe("Father");
    expect(joinValues("PMJJBY", GEETA).appointee).toBeUndefined();
  });

  it("transliterates names said in Devanagari for the English form", () => {
    expect(joinValues("PMSBY", { ...GEETA, name: "गीता देवी" }).holderName).toMatch(/^[A-Za-z .]+$/);
  });
});

describe("appointeeRelationToNominee", () => {
  it("derives the common family cases", () => {
    expect(appointeeRelationToNominee("son", "wife")).toBe("Mother");
    expect(appointeeRelationToNominee("daughter", "father")).toBe("Grandfather");
    expect(appointeeRelationToNominee("son", "brother")).toBe("Uncle");
    expect(appointeeRelationToNominee("sister", "mother")).toBe("Mother");
  });
  it("says it plainly when it cannot be derived", () => {
    expect(appointeeRelationToNominee("wife", "brother")).toBe("Brother of account holder");
    expect(appointeeRelationToNominee("son", null)).toBeNull();
  });
});

describe("joiningPremium", () => {
  it("is a flat Rs 20 for PMSBY and pro-rata by month for PMJJBY", () => {
    expect(joiningPremium("PMSBY", "2026-12-09")).toBe(20);
    expect(joiningPremium("PMJJBY", "2026-12-09")).toBe(228);
    expect(joiningPremium("PMJJBY", "2026-06-15")).toBe(436);
    expect(joiningPremium("PMJJBY", "2026-10-01")).toBe(342);
    expect(joiningPremium("PMJJBY", "2027-04-01")).toBe(114);
  });
});

describe("fillJoinForm", () => {
  it("fits every value of a realistic form inside its cell", async () => {
    const doc = await PDFDocument.create();
    const font = await doc.embedFont(StandardFonts.Helvetica);
    for (const scheme of SCHEMES) {
      const v = joinValues(scheme, GEETA);
      for (const [id, text] of Object.entries(v) as [JoinFieldId, string][]) {
        const c = JOIN_MAP[scheme][id];
        if (!c) continue;
        const out = layoutCell(font, text, c);
        expect(out.lines.join(" "), `${scheme}.${id}`).not.toMatch(/\.\.\.$/);
      }
    }
  });

  it("keeps the official pages and adds one cover page", async () => {
    for (const scheme of SCHEMES) {
      const bytes = await fillJoinForm(template(scheme), scheme, joinValues(scheme, GEETA), {
        name: "Geeta Devi",
        schemes: GEETA.schemes,
        premiums: { PMSBY: 20, PMJJBY: 228 },
        kycDoc: "Aadhaar card",
        preparedOn: "09/12/2026",
        coverTo: "31/05/2027",
        lienNote: true,
      });
      const out = await PDFDocument.load(bytes);
      expect(out.getPageCount()).toBe(4);
      expect(out.getPage(1).getSize()).toEqual({ width: 612, height: 792 });
      if (process.env.JOIN_PREVIEW_DIR) writeFileSync(path.join(process.env.JOIN_PREVIEW_DIR, `${scheme}-join-filled.pdf`), bytes);
    }
  });

  it("places the off-table blanks on the declaration page and the slip", () => {
    for (const scheme of SCHEMES) {
      expect(JOIN_BLANKS[scheme].kycEnclosed?.page).toBe(1);
      expect(JOIN_BLANKS[scheme].slipName?.page).toBe(2);
    }
  });
});
