export const SALON_PERIODS = ["morning", "afternoon", "evening"] as const;

export type SalonPeriod = (typeof SALON_PERIODS)[number];

export function isSalonPeriod(value: string): value is SalonPeriod {
  return (SALON_PERIODS as readonly string[]).includes(value);
}

/** Display range for each 4-hour window (IST). */
export const SALON_PERIOD_TIME_RANGE: Record<SalonPeriod, string> = {
  morning: "10:00 AM – 2:00 PM",
  afternoon: "2:00 PM – 6:00 PM",
  evening: "6:00 PM – 10:00 PM",
};
