import { create } from "@bufbuild/protobuf";
import { LoaderIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "react-hot-toast";
import SettingSection from "@/components/Settings/SettingSection";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  useCreateSalonHoliday,
  useDeleteSalonHoliday,
  useSalonHolidays,
  useSalonProfile,
  useUpdateSalonProfile,
} from "@/hooks/useSalonQueries";
import { handleError } from "@/lib/error";
import { SalonHolidaySchema, SalonProfileSchema } from "@/types/proto/api/v1/salon_service_pb";
import { useTranslate } from "@/utils/i18n";

const WEEKDAY_KEYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"] as const;

const SalonScheduleSection = () => {
  const t = useTranslate();
  const { data: profile, isLoading: profileLoading } = useSalonProfile();
  const { data: holidays = [], isLoading: holidaysLoading } = useSalonHolidays();
  const updateProfile = useUpdateSalonProfile();
  const createHoliday = useCreateSalonHoliday();
  const deleteHoliday = useDeleteSalonHoliday();
  const [closedWeekdays, setClosedWeekdays] = useState<number[]>([]);
  const [holidayDate, setHolidayDate] = useState("");
  const [holidayLabel, setHolidayLabel] = useState("");

  useEffect(() => {
    if (!profile) {
      return;
    }
    setClosedWeekdays([...profile.closedWeekdays]);
  }, [profile]);

  const sortedHolidays = useMemo(() => [...holidays].sort((a, b) => a.date.localeCompare(b.date)), [holidays]);

  const toggleWeekday = (day: number) => {
    setClosedWeekdays((prev) => (prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day].sort((a, b) => a - b)));
  };

  const saveWeekdays = async () => {
    if (!profile) {
      return;
    }
    try {
      await updateProfile.mutateAsync(
        create(SalonProfileSchema, {
          locationName: profile.locationName,
          mapLatitude: profile.mapLatitude,
          mapLongitude: profile.mapLongitude,
          destinationLatitude: profile.destinationLatitude,
          destinationLongitude: profile.destinationLongitude,
          closedWeekdays,
        }),
      );
      toast.success(t("setting.salon-schedule.weekdays-saved"));
    } catch (error) {
      handleError(error, toast.error, { fallbackMessage: t("setting.salon-schedule.save-failed") });
    }
  };

  const addHoliday = async () => {
    if (!holidayDate) {
      toast.error(t("setting.salon-schedule.holiday-date-required"));
      return;
    }
    try {
      await createHoliday.mutateAsync(
        create(SalonHolidaySchema, {
          date: holidayDate,
          label: holidayLabel.trim(),
        }),
      );
      toast.success(t("setting.salon-schedule.holiday-added"));
      setHolidayDate("");
      setHolidayLabel("");
    } catch (error) {
      handleError(error, toast.error, { fallbackMessage: t("setting.salon-schedule.holiday-add-failed") });
    }
  };

  const removeHoliday = async (name: string, label: string) => {
    if (!window.confirm(t("setting.salon-schedule.holiday-delete-confirm", { name: label || name }))) {
      return;
    }
    try {
      await deleteHoliday.mutateAsync(name);
      toast.success(t("setting.salon-schedule.holiday-deleted"));
    } catch (error) {
      handleError(error, toast.error);
    }
  };

  const isLoading = profileLoading || holidaysLoading;

  return (
    <SettingSection title={t("setting.salon-schedule.title")} description={t("setting.salon-schedule.description")}>
      {isLoading ? (
        <div className="flex justify-center py-10">
          <LoaderIcon className="size-8 animate-spin text-[#721c80]" />
        </div>
      ) : (
        <div className="space-y-8">
          <div>
            <h3 className="text-sm font-semibold text-neutral-800">{t("setting.salon-schedule.weekly-title")}</h3>
            <p className="mt-1 text-sm text-neutral-500">{t("setting.salon-schedule.weekly-description")}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {WEEKDAY_KEYS.map((key, index) => {
                const selected = closedWeekdays.includes(index);
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => toggleWeekday(index)}
                    className={
                      selected
                        ? "rounded-full bg-[#721c80] px-4 py-2 text-sm font-medium text-white"
                        : "rounded-full bg-neutral-100 px-4 py-2 text-sm font-medium text-neutral-800 hover:bg-neutral-200"
                    }
                  >
                    {t(`setting.salon-schedule.weekday-${key}`)}
                  </button>
                );
              })}
            </div>
            <Button type="button" className="mt-4" variant="outline" disabled={updateProfile.isPending} onClick={() => void saveWeekdays()}>
              {updateProfile.isPending ? t("setting.salon-schedule.saving") : t("setting.salon-schedule.save-weekdays")}
            </Button>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-neutral-800">{t("setting.salon-schedule.holidays-title")}</h3>
            <p className="mt-1 text-sm text-neutral-500">{t("setting.salon-schedule.holidays-description")}</p>
            <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
              <div className="space-y-2">
                <Label htmlFor="holiday-date">{t("setting.salon-schedule.holiday-date")}</Label>
                <Input id="holiday-date" type="date" value={holidayDate} onChange={(e) => setHolidayDate(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="holiday-label">{t("setting.salon-schedule.holiday-label")}</Label>
                <Input
                  id="holiday-label"
                  value={holidayLabel}
                  onChange={(e) => setHolidayLabel(e.target.value)}
                  placeholder={t("setting.salon-schedule.holiday-label-placeholder")}
                />
              </div>
              <div className="flex items-end">
                <Button
                  type="button"
                  className="bg-gradient-to-br from-[#721c80] to-[#c467a9] text-white"
                  disabled={createHoliday.isPending}
                  onClick={() => void addHoliday()}
                >
                  <PlusIcon className="mr-1 size-4" />
                  {t("setting.salon-schedule.add-holiday")}
                </Button>
              </div>
            </div>
            {sortedHolidays.length === 0 ? (
              <p className="mt-4 text-sm text-neutral-500">{t("setting.salon-schedule.holidays-empty")}</p>
            ) : (
              <ul className="mt-4 space-y-2">
                {sortedHolidays.map((holiday) => (
                  <li key={holiday.name} className="flex items-center justify-between rounded-lg border border-neutral-200 px-3 py-2">
                    <div>
                      <p className="font-medium text-neutral-900">{holiday.date}</p>
                      {holiday.label ? <p className="text-sm text-neutral-500">{holiday.label}</p> : null}
                    </div>
                    <Button type="button" size="icon" variant="ghost" onClick={() => void removeHoliday(holiday.name, holiday.label)}>
                      <Trash2Icon className="size-4 text-red-600" />
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </SettingSection>
  );
};

export default SalonScheduleSection;
