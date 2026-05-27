import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { addSalonDays, getSalonTodayISO, isSalonDateClosed, parseISODate, startOfSalonDay } from "@/lib/salon-time";
import { cn } from "@/lib/utils";

const DAYS_IN_WINDOW = 7;
const SALON_TIMEZONE = "Asia/Kolkata";

function formatWindowTitle(startISO: string): string {
  const endISO = addSalonDays(startISO, DAYS_IN_WINDOW - 1);
  const start = startOfSalonDay(startISO);
  const end = startOfSalonDay(endISO);
  const startLabel = start.toLocaleDateString(undefined, { month: "short", year: "numeric", timeZone: SALON_TIMEZONE });
  const endLabel = end.toLocaleDateString(undefined, { month: "short", year: "numeric", timeZone: SALON_TIMEZONE });
  if (startLabel === endLabel) {
    return startLabel;
  }
  return `${startLabel} – ${endLabel}`;
}

function formatWeekday(iso: string): string {
  return startOfSalonDay(iso).toLocaleDateString(undefined, { weekday: "short", timeZone: SALON_TIMEZONE });
}

/** @deprecated Use getSalonTodayISO from @/lib/salon-time */
export function getTodayISO(): string {
  return getSalonTodayISO();
}

type SalonDatePickerProps = {
  value: string;
  onChange: (isoDate: string) => void;
  closedWeekdays?: readonly number[];
  holidayDates?: readonly string[];
};

const SalonDatePicker = ({ value, onChange, closedWeekdays = [], holidayDates = [] }: SalonDatePickerProps) => {
  const todayISO = getSalonTodayISO();
  const [weekOffset, setWeekOffset] = useState(0);

  const windowStartISO = useMemo(() => addSalonDays(todayISO, weekOffset * DAYS_IN_WINDOW), [todayISO, weekOffset]);

  const days = useMemo(() => Array.from({ length: DAYS_IN_WINDOW }, (_, i) => addSalonDays(windowStartISO, i)), [windowStartISO]);

  const firstBookable = days.find((iso) => !isSalonDateClosed(iso, closedWeekdays, holidayDates));

  useEffect(() => {
    if (!firstBookable) {
      return;
    }
    const currentBookable = value && days.includes(value) && !isSalonDateClosed(value, closedWeekdays, holidayDates);
    if (!currentBookable) {
      onChange(firstBookable);
    }
  }, [days, value, onChange, firstBookable, closedWeekdays, holidayDates]);

  const canGoPrev = weekOffset > 0;

  return (
    <div className="mt-4 w-full">
      <div className="mb-3 flex items-center justify-between px-1">
        <button
          type="button"
          onClick={() => canGoPrev && setWeekOffset((w) => w - 1)}
          disabled={!canGoPrev}
          aria-label="Previous 7 days"
          className={cn(
            "flex size-9 items-center justify-center rounded-full transition-colors",
            canGoPrev ? "bg-white/20 text-white hover:bg-white/30" : "cursor-not-allowed text-white/30",
          )}
        >
          <ChevronLeft className="size-5" />
        </button>
        <span className="text-sm font-medium tracking-wide text-white/95">{formatWindowTitle(windowStartISO)}</span>
        <button
          type="button"
          onClick={() => setWeekOffset((w) => w + 1)}
          aria-label="Next 7 days"
          className="flex size-9 items-center justify-center rounded-full bg-white/20 text-white transition-colors hover:bg-white/30"
        >
          <ChevronRight className="size-5" />
        </button>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
        {days.map((iso) => {
          const selected = value === iso;
          const isToday = iso === todayISO;
          const closed = isSalonDateClosed(iso, closedWeekdays, holidayDates);
          const { day } = parseISODate(iso);
          return (
            <button
              key={iso}
              type="button"
              disabled={closed}
              onClick={() => !closed && onChange(iso)}
              className={cn(
                "flex min-w-[3.25rem] shrink-0 flex-col items-center rounded-xl px-2 py-2.5 transition-colors",
                closed && "cursor-not-allowed opacity-40",
                !closed && selected && "bg-white text-[#721c80] shadow-md",
                !closed && !selected && "bg-white/15 text-white hover:bg-white/25",
              )}
            >
              <span className="text-[10px] font-medium uppercase opacity-90">{formatWeekday(iso)}</span>
              <span className="text-lg font-bold leading-tight">{day}</span>
              {isToday && !selected && <span className="mt-0.5 text-[9px] font-semibold uppercase tracking-wide opacity-80">Today</span>}
              {selected && <span className="mt-0.5 size-1 rounded-full bg-[#721c80]" />}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default SalonDatePicker;
