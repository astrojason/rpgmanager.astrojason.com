export interface SessionIcsInput {
  start: Date;
  /** Defaults to 4 hours. */
  durationHours?: number;
  title?: string;
  location?: string;
  agenda?: string;
  /** Injectable for tests. */
  now?: Date;
}

function utc(d: Date): string {
  return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

function escapeText(s: string): string {
  return s.replace(/\\/g, "\\\\").replace(/;/g, "\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
}

/** RFC 5545 §3.1: content lines are folded at 75 octets; continuation lines start with a space. */
function fold(line: string): string[] {
  const enc = new TextEncoder();
  if (enc.encode(line).length <= 75) return [line];
  const out: string[] = [];
  let current = "";
  let bytes = 0;
  let limit = 75;
  for (const ch of line) {
    const n = enc.encode(ch).length;
    if (bytes + n > limit) {
      out.push(out.length === 0 ? current : ` ${current}`);
      current = "";
      bytes = 0;
      limit = 74; // the leading space counts toward the 75
    }
    current += ch;
    bytes += n;
  }
  out.push(out.length === 0 ? current : ` ${current}`);
  return out;
}

export function buildSessionIcs(input: SessionIcsInput): string {
  const { start, durationHours = 4, title = "RPG session", location, agenda, now = new Date() } = input;
  const end = new Date(start.getTime() + durationHours * 60 * 60 * 1000);
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//rpgmanager//next session//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:session-${utc(start)}@rpgmanager`,
    `DTSTAMP:${utc(now)}`,
    `DTSTART:${utc(start)}`,
    `DTEND:${utc(end)}`,
    `SUMMARY:${escapeText(title)}`,
    ...(location ? [`LOCATION:${escapeText(location)}`] : []),
    ...(agenda ? [`DESCRIPTION:${escapeText(agenda)}`] : []),
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return lines.flatMap(fold).join("\r\n") + "\r\n";
}
