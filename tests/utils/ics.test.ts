import { describe, expect, it } from 'vitest';
import { buildSessionIcs } from '@/utils/ics';

const base = { start: new Date('2030-03-10T02:00:00Z'), now: new Date('2030-03-01T12:00:00Z') };

describe('buildSessionIcs', () => {
  it('produces a valid single-event VCALENDAR with CRLF line endings', () => {
    const ics = buildSessionIcs(base);
    expect(ics.startsWith('BEGIN:VCALENDAR\r\n')).toBe(true);
    expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true);
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(1);
    expect(ics).toContain('VERSION:2.0');
    expect(ics).not.toMatch(/[^\r]\n/);
  });

  it('writes UTC start/end/stamp and defaults to a four hour session', () => {
    const ics = buildSessionIcs(base);
    expect(ics).toContain('DTSTART:20300310T020000Z');
    expect(ics).toContain('DTEND:20300310T060000Z');
    expect(ics).toContain('DTSTAMP:20300301T120000Z');
  });

  it('is stable for the same session so re-importing updates rather than duplicates', () => {
    expect(buildSessionIcs(base)).toBe(buildSessionIcs(base));
    expect(buildSessionIcs(base)).toContain('UID:session-20300310T020000Z@rpgmanager');
  });

  it('escapes commas, semicolons, backslashes and newlines in text fields', () => {
    const ics = buildSessionIcs({ ...base, location: 'Inn, Floor 2; Back', agenda: 'Line1\nLine2 \\ end' });
    expect(ics).toContain('LOCATION:Inn\\, Floor 2\; Back');
    expect(ics).toContain('DESCRIPTION:Line1\\nLine2 \\\\ end');
  });

  it('folds lines longer than 75 octets', () => {
    const ics = buildSessionIcs({ ...base, agenda: 'x'.repeat(200) });
    for (const line of ics.split('\r\n')) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
  });
});
