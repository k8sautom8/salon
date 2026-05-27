const SALON_TIMEZONE = "Asia/Kolkata";

function salonNowParts(): { year: number; month: number; day: number } {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: SALON_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const parts = formatter.formatToParts(new Date());
  const year = Number(parts.find((p) => p.type === "year")?.value);
  const month = Number(parts.find((p) => p.type === "month")?.value);
  const day = Number(parts.find((p) => p.type === "day")?.value);
  return { year, month, day };
}

/** Today's date (YYYY-MM-DD) in IST. */
export function getSalonTodayISO(): string {
  const { year, month, day } = salonNowParts();
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function parseISODate(iso: string): { year: number; month: number; day: number } {
  const [y, m, d] = iso.split("-").map(Number);
  return { year: y, month: m, day: d };
}

/** True when iso is before today in IST. */
export function isSalonDateBeforeToday(iso: string): boolean {
  const today = parseISODate(getSalonTodayISO());
  const value = parseISODate(iso);
  if (value.year !== today.year) {
    return value.year < today.year;
  }
  if (value.month !== today.month) {
    return value.month < today.month;
  }
  return value.day < today.day;
}

export function startOfSalonDay(iso: string): Date {
  const { year, month, day } = parseISODate(iso);
  // Noon UTC offset avoids DST; calendar uses date parts only.
  return new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
}

export function addSalonDays(iso: string, days: number): string {
  const d = startOfSalonDay(iso);
  d.setUTCDate(d.getUTCDate() + days);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

const SALON_MIN_NOTICE_MINUTES = 15;

/** Minutes from midnight IST for a slot label such as "02:00 PM". */
export function salonSlotToMinutes(slotLabel: string): number | null {
  const match = slotLabel.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) {
    return null;
  }
  let hour = Number.parseInt(match[1], 10);
  const minute = Number.parseInt(match[2], 10);
  const isPM = match[3].toUpperCase() === "PM";
  if (hour === 12) {
    hour = isPM ? 12 : 0;
  } else if (isPM) {
    hour += 12;
  }
  return hour * 60 + minute;
}

/** Current clock in IST as minutes from midnight. */
export function getSalonNowMinutes(): number {
  const formatter = new Intl.DateTimeFormat("en-GB", {
    timeZone: SALON_TIMEZONE,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  const parts = formatter.formatToParts(new Date());
  const hour = Number(parts.find((p) => p.type === "hour")?.value ?? 0);
  const minute = Number(parts.find((p) => p.type === "minute")?.value ?? 0);
  return hour * 60 + minute;
}

function compareISODate(a: string, b: string): number {
  const left = parseISODate(a);
  const right = parseISODate(b);
  if (left.year !== right.year) {
    return left.year - right.year;
  }
  if (left.month !== right.month) {
    return left.month - right.month;
  }
  return left.day - right.day;
}

/** Weekday index in IST (0=Sunday … 6=Saturday, matches Date.getDay()). */
export function getSalonWeekdayIndex(dateISO: string): number {
  const weekday = startOfSalonDay(dateISO).toLocaleDateString("en-US", { timeZone: SALON_TIMEZONE, weekday: "short" });
  const map: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  return map[weekday] ?? 0;
}

/** Whether dateISO is closed due to weekly schedule or a bank holiday. */
export function isSalonDateClosed(dateISO: string, closedWeekdays: readonly number[], holidayDates: readonly string[]): boolean {
  if (holidayDates.includes(dateISO)) {
    return true;
  }
  return closedWeekdays.includes(getSalonWeekdayIndex(dateISO));
}

/** Whether a slot on dateISO can be booked (IST calendar, 15-minute notice). */
export function isSalonSlotOpenForBooking(dateISO: string, slotLabel: string, now = new Date()): boolean {
  void now;
  if (isSalonDateBeforeToday(dateISO)) {
    return false;
  }
  const slotMinutes = salonSlotToMinutes(slotLabel);
  if (slotMinutes === null) {
    return false;
  }
  const todayISO = getSalonTodayISO();
  const dayCompare = compareISODate(dateISO, todayISO);
  if (dayCompare > 0) {
    return true;
  }
  if (dayCompare < 0) {
    return false;
  }
  return slotMinutes >= getSalonNowMinutes() + SALON_MIN_NOTICE_MINUTES;
}
