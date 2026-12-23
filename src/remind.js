// Reminders that need no server.

const pad = (n) => String(n).padStart(2, '0');
const escapeText = (s) => s.replace(/[\\;,]/g, '\\$&').replace(/\r?\n/g, ' ');

/** Calendar files allow at most 75 bytes per line; longer ones continue after a space. */
function fold(line) {
  const size = (s) => new TextEncoder().encode(s).length;
  const lines = [''];
  for (const ch of line) {
    if (size(lines.at(-1) + ch) > 74) lines.push(' ');
    lines[lines.length - 1] += ch;
  }
  return lines.join('\r\n');
}

/** A calendar with one daily event per time ("HH:MM"), in the phone's local time. */
export function calendar({ name, times, url, now }) {
  const d = new Date(now);
  const day = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
  const stamp = d.toISOString().replace(/[-:]|\.\d+/g, '');
  const events = times.flatMap((time) => {
    const at = time.replace(':', '');
    return [
      'BEGIN:VEVENT', `UID:dusty-${at}@dusty.local`, `DTSTAMP:${stamp}`,
      `DTSTART:${day}T${at}00`, 'DURATION:PT5M', 'RRULE:FREQ=DAILY', 'TRANSP:TRANSPARENT',
      `SUMMARY:${escapeText(`${name} is looking for you`)}`,
      `DESCRIPTION:${escapeText(`Have you eaten and had some water? Come and say hi: ${url}`)}`,
      `URL:${url}`,
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:PT0M', `DESCRIPTION:${escapeText(`${name} is looking for you`)}`, 'END:VALARM',
      'END:VEVENT',
    ];
  });
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Dusty//EN', ...events, 'END:VCALENDAR', ''].map(fold).join('\r\n');
}

const GAP = 2 * 3_600_000;

/** Quiet at night, silent while you're already looking, and never more than every 2 hours. */
export function shouldNotify({ enabled, wanting, hidden, hour, lastAt, now }) {
  return enabled && wanting && hidden && hour >= 8 && hour < 22 && now - lastAt >= GAP;
}
