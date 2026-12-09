/**
 * The renewal reminder as an iCalendar (RFC 5545) file that a phone's calendar opens.
 * The event spans the auto-debit window ("after 25th May and not later than on 1st of June"), starting
 * the day before it opens, with an alarm at 9 am that day.
 */
import { addDays, type ISODate } from "./dates";

export interface Reminder {
  from: ISODate;
  to: ISODate;
  title: string;
  body: string;
}

export function renewalIcs(o: Reminder, now: Date): string {
  const d = (x: ISODate) => x.replace(/-/g, "");
  const esc = (t: string) => t.replace(/\\/g, "\\\\").replace(/([,;])/g, "\\$1").replace(/\n/g, "\\n");
  const stamp = now.toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z");
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//AasraVaani//Renewal reminder//EN",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    // The same UID for the same renewal year, so a calendar can take a later file (say, after joining)
    // as an update of the earlier event rather than a second one.
    `UID:renewal-${d(o.from)}@aasravaani`,
    `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${d(addDays(o.from, -1))}`,
    `DTEND;VALUE=DATE:${d(addDays(o.to, 1))}`,
    `SUMMARY:${esc(o.title)}`,
    `DESCRIPTION:${esc(o.body)}`,
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    `DESCRIPTION:${esc(o.title)}`,
    "TRIGGER:PT9H",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ]
    .map(fold)
    .join("\r\n");
}

/**
 * RFC 5545 3.1: a content line longer than 75 octets is split with CRLF and one space, and the space
 * counts towards the next line's 75. Hindi and Tamil run 3 bytes a letter, so a reminder line is usually
 * over. Splits fall between characters, never inside one.
 */
export function fold(line: string): string {
  const enc = new TextEncoder();
  const parts: string[] = [];
  let cur = "";
  let octets = 0;
  for (const ch of line) {
    const n = enc.encode(ch).length;
    if (octets + n > (parts.length ? 74 : 75)) {
      parts.push(cur);
      cur = "";
      octets = 0;
    }
    cur += ch;
    octets += n;
  }
  parts.push(cur);
  return parts.join("\r\n ");
}

export function reminderFileName(o: Reminder): string {
  return `insurance-renewal-${o.from.slice(0, 4)}.ics`;
}
