/**
 * Asia/Kolkata (IST, UTC+05:30) Timezone Policy Utilities
 * Ensures consistent daily streaks, daily missions, and Monday-to-Sunday weekly leaderboards.
 */

const IST_OFFSET_MS = (5 * 60 + 30) * 60 * 1000; // +05:30 in milliseconds
export const PLATFORM_TIMEZONE = 'Asia/Kolkata';

/**
 * Shift any Date/timestamp into an UTC-aligned Date object representing IST wall-clock components.
 */
function toISTShiftedDate(input = Date.now()) {
  const ts = input instanceof Date ? input.getTime() : Number(input);
  return new Date(ts + IST_OFFSET_MS);
}

/**
 * Returns YYYY-MM-DD string in Asia/Kolkata timezone.
 */
export function getISTDateKey(input = Date.now()) {
  const d = toISTShiftedDate(input);
  const year = d.getUTCFullYear();
  const month = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Calculates calendar day difference (dateKeyB - dateKeyA) between two YYYY-MM-DD IST date keys.
 */
export function diffISTDateKeys(dateKeyA, dateKeyB) {
  if (!dateKeyA || !dateKeyB) return null;
  const [y1, m1, d1] = dateKeyA.split('-').map(Number);
  const [y2, m2, d2] = dateKeyB.split('-').map(Number);
  const utcA = Date.UTC(y1, m1 - 1, d1);
  const utcB = Date.UTC(y2, m2 - 1, d2);
  return Math.round((utcB - utcA) / (24 * 60 * 60 * 1000));
}

/**
 * Returns the Monday-to-Sunday week bounds & deterministic week ID (e.g., "2026-W52" or Monday key "week_2026-12-21")
 * in Asia/Kolkata timezone.
 */
export function getISTWeekWindow(input = Date.now()) {
  const d = toISTShiftedDate(input);
  // getUTCDay(): 0 = Sunday, 1 = Monday, ..., 6 = Saturday
  const dayOfWeek = d.getUTCDay();
  const daysSinceMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;

  const mondayShifted = new Date(
    Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - daysSinceMonday, 0, 0, 0, 0)
  );
  const sundayEndShifted = new Date(
    Date.UTC(
      mondayShifted.getUTCFullYear(),
      mondayShifted.getUTCMonth(),
      mondayShifted.getUTCDate() + 6,
      23,
      59,
      59,
      999
    )
  );

  const startTimestampMs = mondayShifted.getTime() - IST_OFFSET_MS;
  const endTimestampMs = sundayEndShifted.getTime() - IST_OFFSET_MS;

  const mYear = mondayShifted.getUTCFullYear();
  const mMonth = String(mondayShifted.getUTCMonth() + 1).padStart(2, '0');
  const mDay = String(mondayShifted.getUTCDate()).padStart(2, '0');
  const weekId = `ist_week_${mYear}-${mMonth}-${mDay}`;

  const sYear = sundayEndShifted.getUTCFullYear();
  const sMonth = String(sundayEndShifted.getUTCMonth() + 1).padStart(2, '0');
  const sDay = String(sundayEndShifted.getUTCDate()).padStart(2, '0');

  return {
    weekId,
    mondayDateKey: `${mYear}-${mMonth}-${mDay}`,
    sundayDateKey: `${sYear}-${sMonth}-${sDay}`,
    startTimestampMs,
    endTimestampMs,
    timezone: PLATFORM_TIMEZONE,
  };
}

/**
 * Generates last N IST date keys ending today (oldest -> newest), useful for streak calendars.
 */
export function getRecentISTDateKeys(days = 14, now = Date.now()) {
  const keys = [];
  const dayMs = 24 * 60 * 60 * 1000;
  for (let i = days - 1; i >= 0; i -= 1) {
    keys.push(getISTDateKey(now - i * dayMs));
  }
  return keys;
}
