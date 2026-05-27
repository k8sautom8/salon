import { salonSlotToMinutes } from "@/lib/salon-time";

/** Valid service durations (minutes). */
export const SALON_SERVICE_DURATIONS = [15, 30, 45, 60, 75, 90] as const;

export function compareSalonSlots(a: string, b: string): number {
  const aMinutes = salonSlotToMinutes(a);
  const bMinutes = salonSlotToMinutes(b);
  const aIdx = aMinutes ?? Number.MAX_SAFE_INTEGER;
  const bIdx = bMinutes ?? Number.MAX_SAFE_INTEGER;
  return aIdx - bIdx;
}

export function formatSalonDuration(minutes: number): string {
  if (minutes < 60) {
    return `${minutes} min`;
  }
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  if (remainder === 0) {
    return `${hours} hr`;
  }
  return `${hours} hr ${remainder} min`;
}
