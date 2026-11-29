// Calendar-date helpers. All dates are plain ISO "YYYY-MM-DD" strings handled in UTC so
// that a family's "date of death" never shifts by a day because of the server's timezone.

export type ISODate = string;

const ISO_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function isISODate(s: unknown): s is ISODate {
  if (typeof s !== "string") return false;
  const m = ISO_RE.exec(s);
  if (!m) return false;
  const d = toUTC(s);
  return d.getUTCFullYear() === +m[1] && d.getUTCMonth() + 1 === +m[2] && d.getUTCDate() === +m[3];
}

export function toUTC(iso: ISODate): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function fromUTC(d: Date): ISODate {
  return d.toISOString().slice(0, 10);
}

export function iso(y: number, m: number, d: number): ISODate {
  return fromUTC(new Date(Date.UTC(y, m - 1, d)));
}

export function addDays(date: ISODate, days: number): ISODate {
  const d = toUTC(date);
  d.setUTCDate(d.getUTCDate() + days);
  return fromUTC(d);
}

/** Whole days from a to b (b - a). */
export function daysBetween(a: ISODate, b: ISODate): number {
  return Math.round((toUTC(b).getTime() - toUTC(a).getTime()) / 86_400_000);
}

export function monthOf(date: ISODate): number {
  return toUTC(date).getUTCMonth() + 1;
}

export function yearOf(date: ISODate): number {
  return toUTC(date).getUTCFullYear();
}

export function cmp(a: ISODate, b: ISODate): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

/** Age "nearer birthday" as used by both scheme rules: completed years, rounded at the half-year. */
export function ageNearerBirthday(dob: ISODate, on: ISODate): number {
  const b = toUTC(dob);
  const t = toUTC(on);
  let years = t.getUTCFullYear() - b.getUTCFullYear();
  const lastBirthday = new Date(Date.UTC(t.getUTCFullYear(), b.getUTCMonth(), b.getUTCDate()));
  if (lastBirthday > t) years -= 1;
  const since = new Date(Date.UTC(b.getUTCFullYear() + years, b.getUTCMonth(), b.getUTCDate()));
  const next = new Date(Date.UTC(b.getUTCFullYear() + years + 1, b.getUTCMonth(), b.getUTCDate()));
  const frac = (t.getTime() - since.getTime()) / (next.getTime() - since.getTime());
  return frac >= 0.5 ? years + 1 : years;
}

/** Formats as DD/MM/YYYY, the convention on Indian bank forms. */
export function formatIndian(date: ISODate): string {
  const [y, m, d] = date.split("-");
  return `${d}/${m}/${y}`;
}

const MONTHS_EN = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const MONTHS_HI = ["जनवरी", "फ़रवरी", "मार्च", "अप्रैल", "मई", "जून", "जुलाई", "अगस्त", "सितंबर", "अक्टूबर", "नवंबर", "दिसंबर"];
const MONTHS_TA = ["ஜனவரி", "பிப்ரவரி", "மார்ச்", "ஏப்ரல்", "மே", "ஜூன்", "ஜூலை", "ஆகஸ்ட்", "செப்டம்பர்", "அக்டோபர்", "நவம்பர்", "டிசம்பர்"];

export function formatSpoken(date: ISODate, lang: "hi" | "en" | "ta"): string {
  const d = toUTC(date);
  const months = lang === "hi" ? MONTHS_HI : lang === "ta" ? MONTHS_TA : MONTHS_EN;
  return `${d.getUTCDate()} ${months[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}
