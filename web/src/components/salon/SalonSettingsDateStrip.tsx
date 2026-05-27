import { ChevronLeft, ChevronRight } from "lucide-react";
import { useMemo, useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { addSalonDays, getSalonTodayISO, parseISODate, startOfSalonDay } from "@/lib/salon-time";
import { cn } from "@/lib/utils";
import { useTranslate } from "@/utils/i18n";

const DAYS_IN_WINDOW = 7;
const SALON_TIMEZONE = "Asia/Kolkata";
const MAX_PAST_WEEKS = 104;

function formatWindowTitle(startISO: string): string {
  const endISO = addSalonDays(startISO, DAYS_IN_WINDOW - 1);
  const start = startOfSalonDay(startISO);
  const end = startOfSalonDay(endISO);
  const startLabel = start.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric", timeZone: SALON_TIMEZONE });
  const endLabel = end.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric", timeZone: SALON_TIMEZONE });
  if (startLabel === endLabel) {
    return startLabel;
  }
  return `${startLabel} – ${endLabel}`;
}

function formatWeekday(iso: string): string {
  return startOfSalonDay(iso).toLocaleDateString(undefined, { weekday: "short", timeZone: SALON_TIMEZONE });
}

type SalonSettingsDateStripProps = {
  value: string;
  onChange: (isoDate: string) => void;
  /** When true, admin can scroll to past weeks and pick any date via calendar input. */
  allowPast?: boolean;
};

const SalonSettingsDateStrip = ({ value, onChange, allowPast = false }: SalonSettingsDateStripProps) => {
  const t = useTranslate();
  const todayISO = getSalonTodayISO();
  const [weekOffset, setWeekOffset] = useState(0);

  const windowStartISO = useMemo(() => addSalonDays(todayISO, weekOffset * DAYS_IN_WINDOW), [todayISO, weekOffset]);

  const days = useMemo(() => Array.from({ length: DAYS_IN_WINDOW }, (_, i) => addSalonDays(windowStartISO, i)), [windowStartISO]);

  const canGoPrev = allowPast ? weekOffset > -MAX_PAST_WEEKS : weekOffset > 0;

  return (
    <div className="w-full space-y-3 rounded-xl border border-neutral-200 bg-neutral-50 p-3">
      {allowPast && (
        <div className="space-y-1.5">
          <Label htmlFor="admin-schedule-date" className="text-xs text-neutral-600">
            {t("setting.salon-appointments.jump-to-date")}
          </Label>
          <Input
            id="admin-schedule-date"
            type="date"
            value={value}
            onChange={(e) => e.target.value && onChange(e.target.value)}
            className="h-9 bg-white"
          />
        </div>
      )}

      <div className="mb-1 flex items-center justify-between">
        <button
          type="button"
          onClick={() => canGoPrev && setWeekOffset((w) => w - 1)}
          disabled={!canGoPrev}
          aria-label="Previous week"
          className={cn(
            "flex size-8 items-center justify-center rounded-full border transition-colors",
            canGoPrev ? "border-neutral-300 bg-white hover:border-[#721c80]/40" : "cursor-not-allowed border-transparent text-neutral-300",
          )}
        >
          <ChevronLeft className="size-4" />
        </button>
        <span className="text-sm font-semibold text-neutral-800">{formatWindowTitle(windowStartISO)}</span>
        <button
          type="button"
          onClick={() => setWeekOffset((w) => w + 1)}
          aria-label="Next week"
          className="flex size-8 items-center justify-center rounded-full border border-neutral-300 bg-white transition-colors hover:border-[#721c80]/40"
        >
          <ChevronRight className="size-4" />
        </button>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {days.map((iso) => {
          const selected = value === iso;
          const isToday = iso === todayISO;
          const { day } = parseISODate(iso);
          const isPast = iso < todayISO;
          return (
            <button
              key={iso}
              type="button"
              onClick={() => onChange(iso)}
              className={cn(
                "flex min-w-[3.25rem] shrink-0 flex-col items-center rounded-lg px-2 py-2 transition-colors",
                selected ? "bg-[#721c80] text-white shadow-sm" : "bg-white text-neutral-700 hover:bg-[#721c80]/5",
                !selected && isToday && "ring-1 ring-[#721c80]/30",
                !selected && isPast && "text-neutral-500",
              )}
            >
              <span className="text-[10px] font-medium uppercase opacity-90">{formatWeekday(iso)}</span>
              <span className="text-lg font-bold leading-tight">{day}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default SalonSettingsDateStrip;
