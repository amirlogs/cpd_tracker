/**
 * Returns the UTC Date bounds [start, end] for the current Mon-Sun week
 * in the given IANA timezone (defaults to "UTC").
 * @param {string} [timeZone="UTC"]
 * @param {Date} [now=new Date()]
 * @returns {{ start: Date, end: Date }}
 */
export function getWeekBoundsInTimeZone(timeZone = "UTC", now = new Date()) {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });

  const parts = Object.fromEntries(
    formatter.formatToParts(now).map((p) => [p.type, p.value])
  );

  const weekdayMap = { Mon: 0, Tue: 1, Wed: 2, Thu: 3, Fri: 4, Sat: 5, Sun: 6 };
  const dayOffset = weekdayMap[parts.weekday] ?? 0;

  // Approximate local midnight in UTC, then adjust by the timezone offset at that instant
  const year = Number(parts.year);
  const month = Number(parts.month) - 1;
  const day = Number(parts.day);

  const localDayUtcMidnight = new Date(Date.UTC(year, month, day));
  const mondayUtcMidnight = new Date(
    localDayUtcMidnight.getTime() - dayOffset * 24 * 60 * 60 * 1000
  );

  // Compute timezone offset in ms relative to UTC
  const tzString = now.toLocaleString("en-US", { timeZone });
  const utcString = now.toLocaleString("en-US", { timeZone: "UTC" });
  const offsetMs = new Date(tzString).getTime() - new Date(utcString).getTime();

  const start = new Date(mondayUtcMidnight.getTime() - offsetMs);
  const end = new Date(start.getTime() + 7 * 24 * 60 * 60 * 1000 - 1);

  return { start, end };
}

/**
 * Normalizes a YYYY-MM-DD string to UTC midnight Date.
 * @param {string} dateStr
 * @returns {Date}
 */
export function parseSessionDate(dateStr) {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d, 0, 0, 0, 0));
}
