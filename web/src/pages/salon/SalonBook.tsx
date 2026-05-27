import { useEffect, useMemo, useState } from "react";
import { toast } from "react-hot-toast";
import { Link } from "react-router-dom";
import SalonDatePicker, { getTodayISO } from "@/components/salon/SalonDatePicker";
import SalonPage, { salonInset } from "@/components/salon/SalonPage";
import SalonPageHero from "@/components/salon/SalonPageHero";
import useCurrentUser from "@/hooks/useCurrentUser";
import useMediaQuery from "@/hooks/useMediaQuery";
import {
  buildAppointmentInput,
  useCreateAppointment,
  useSalonHolidays,
  useSalonProfile,
  useSalonServices,
  useSalonTimeSlots,
  useSalonWorkers,
} from "@/hooks/useSalonQueries";
import { handleError } from "@/lib/error";
import { SALON_PERIOD_TIME_RANGE, SALON_PERIODS, type SalonPeriod } from "@/lib/salon-periods";
import { formatSalonDuration } from "@/lib/salon-slots";
import { isSalonSlotOpenForBooking } from "@/lib/salon-time";
import { cn } from "@/lib/utils";
import { ROUTES } from "@/router/routes";
import { useTranslate } from "@/utils/i18n";

const pickerCarouselClass =
  "flex gap-3 overflow-x-auto overscroll-x-contain scroll-smooth px-4 pb-3 snap-x snap-mandatory touch-pan-x [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden";

const SalonBook = () => {
  const t = useTranslate();
  const stackPickers = useMediaQuery("md");
  const currentUser = useCurrentUser();
  const { data: profile } = useSalonProfile();
  const { data: holidays = [] } = useSalonHolidays();
  const holidayDates = useMemo(() => holidays.map((h) => h.date), [holidays]);
  const closedWeekdays = profile?.closedWeekdays ?? [];

  const [date, setDate] = useState(getTodayISO);
  const { data: workers = [], isLoading: workersLoading } = useSalonWorkers(date);
  const bookableWorkers = workers.filter((worker) => worker.bookable);
  const [selectedWorker, setSelectedWorker] = useState(0);
  const selectedWorkerName = bookableWorkers[selectedWorker]?.displayName ?? "";

  useEffect(() => {
    setSelectedWorker(0);
  }, [date, bookableWorkers.length]);

  const { data: services = [], isLoading: servicesLoading } = useSalonServices(selectedWorkerName);
  const [selectedService, setSelectedService] = useState(0);

  useEffect(() => {
    setSelectedService(0);
  }, [selectedWorkerName, services.length]);

  const selectedServiceItem = services[selectedService];
  const selectedServiceName = selectedServiceItem?.displayName ?? "";
  const [period, setPeriod] = useState<SalonPeriod>("morning");
  const { data: slots = [] } = useSalonTimeSlots(date, selectedWorkerName, selectedServiceName, { period });
  const [selectedSlot, setSelectedSlot] = useState("");
  const createAppointment = useCreateAppointment();

  useEffect(() => {
    setPeriod("morning");
  }, [date]);

  useEffect(() => {
    const firstAvailable = slots.find((slot) => slot.available);
    setSelectedSlot(firstAvailable?.label ?? "");
  }, [slots, date, selectedWorkerName, selectedServiceName, period]);

  const book = async () => {
    if (!currentUser) {
      toast.error(t("salon.book.sign-in-required"));
      return;
    }
    const service = services[selectedService];
    const worker = bookableWorkers[selectedWorker];
    if (!service || !worker || !selectedSlot) {
      toast.error(t("salon.book.validation"));
      return;
    }
    const slotInfo = slots.find((slot) => slot.label === selectedSlot);
    if (!slotInfo?.available) {
      toast.error(t("salon.book.slot-taken"));
      return;
    }
    if (!isSalonSlotOpenForBooking(date, selectedSlot)) {
      toast.error(t("salon.book.slot-too-soon"));
      return;
    }
    try {
      await createAppointment.mutateAsync({
        appointment: buildAppointmentInput({
          serviceName: service.displayName,
          servicePrice: service.price,
          workerName: worker.displayName,
          slot: selectedSlot,
          date,
          durationMinutes: service.durationMinutes || 60,
        }),
      });
      toast.success(t("salon.book.booked", { worker: worker.displayName, slot: selectedSlot, date }));
    } catch (error) {
      handleError(error, toast.error);
    }
  };

  const hasAvailableSlot = Boolean(selectedWorkerName) && Boolean(selectedServiceName) && slots.some((slot) => slot.available);
  const isLoading = servicesLoading || workersLoading;

  return (
    <SalonPage className="pb-8">
      <SalonPageHero title={t("salon.book.title")} centered className="pt-10">
        <div className="mt-4">
          <SalonDatePicker value={date} onChange={setDate} closedWeekdays={closedWeekdays} holidayDates={holidayDates} />
        </div>
      </SalonPageHero>

      <div className={cn("space-y-6 py-6", salonInset)}>
        <div>
          <h2 className="mb-1 text-lg font-bold text-neutral-800">{t("salon.book.select-specialist")}</h2>
          {bookableWorkers.length > 3 && !workersLoading && !stackPickers && (
            <p className="mb-3 text-xs text-neutral-500">{t("salon.book.scroll-specialists")}</p>
          )}
          {workersLoading ? (
            <div className="flex justify-center py-8">
              <div className="size-8 animate-spin rounded-full border-2 border-[#721c80] border-t-transparent" />
            </div>
          ) : bookableWorkers.length === 0 ? (
            <p className="text-sm text-neutral-500">
              {workers.length === 0 ? t("salon.book.no-specialists") : t("salon.book.no-specialists-date")}
            </p>
          ) : (
            <div className={cn(!stackPickers && "-mx-4 sm:mx-0")}>
              <div className={cn(stackPickers ? "flex flex-wrap gap-3 pb-3" : pickerCarouselClass)}>
                {bookableWorkers.map((worker, index) => (
                  <button
                    key={worker.name}
                    type="button"
                    onClick={() => setSelectedWorker(index)}
                    className={cn(
                      "w-[6.75rem] shrink-0 snap-start overflow-hidden rounded-xl border-2 bg-neutral-100 transition-colors active:scale-[0.98]",
                      selectedWorker === index ? "border-[#721c80] shadow-md ring-2 ring-[#721c80]/20" : "border-neutral-200",
                    )}
                  >
                    <div className="h-20 w-full bg-cover bg-center" style={{ backgroundImage: `url(${worker.imageUrl})` }} />
                    <div className="p-2 text-center">
                      <p className="line-clamp-2 text-xs font-medium leading-tight text-[#721c80]">{worker.displayName}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div>
          <h2 className="mb-1 text-lg font-bold text-neutral-800">{t("salon.book.select-services")}</h2>
          {!selectedWorkerName ? (
            <p className="text-sm text-neutral-500">{t("salon.book.select-specialist-for-services")}</p>
          ) : services.length > 3 && !isLoading && !stackPickers ? (
            <p className="mb-3 text-xs text-neutral-500">{t("salon.book.scroll-services")}</p>
          ) : null}
          {isLoading ? (
            <div className="flex justify-center py-8">
              <div className="size-8 animate-spin rounded-full border-2 border-[#721c80] border-t-transparent" />
            </div>
          ) : services.length === 0 ? (
            <p className="text-sm text-neutral-500">{t("salon.book.no-services")}</p>
          ) : (
            <div className={cn(!stackPickers && "-mx-4 sm:mx-0")}>
              <div className={cn(stackPickers ? "flex flex-wrap gap-3 pb-3" : pickerCarouselClass)}>
                {services.map((service, index) => (
                  <button
                    key={service.name}
                    type="button"
                    onClick={() => setSelectedService(index)}
                    className={cn(
                      "w-[6.75rem] shrink-0 snap-start overflow-hidden rounded-xl border-2 bg-neutral-100 transition-colors active:scale-[0.98]",
                      selectedService === index ? "border-[#721c80] shadow-md ring-2 ring-[#721c80]/20" : "border-neutral-200",
                    )}
                  >
                    <div className="h-20 w-full bg-cover bg-center" style={{ backgroundImage: `url(${service.imageUrl})` }} />
                    <div className="p-2 text-center">
                      <p className="line-clamp-2 text-xs font-medium leading-tight text-[#721c80]">{service.displayName}</p>
                      <p className="mt-0.5 text-xs text-[#721c80]">₹{service.price}</p>
                      <p className="text-[10px] text-neutral-500">{formatSalonDuration(service.durationMinutes || 60)}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div>
          <h2 className="mb-1 text-lg font-bold text-neutral-800">{t("salon.book.available-slots")}</h2>
          {selectedServiceName ? (
            <>
              <p className="mb-2 text-xs text-neutral-500">{t("salon.book.select-period")}</p>
              <div className="mb-3 flex flex-wrap gap-2">
                {SALON_PERIODS.map((periodId) => (
                  <button
                    key={periodId}
                    type="button"
                    onClick={() => setPeriod(periodId)}
                    className={cn(
                      "rounded-xl border-2 px-3 py-2 text-left transition-colors sm:px-4",
                      period === periodId ? "border-[#721c80] bg-[#721c80]/5 ring-2 ring-[#721c80]/20" : "border-neutral-200 bg-neutral-50",
                    )}
                  >
                    <span className="block text-xs font-semibold text-[#721c80]">{t(`salon.book.period-${periodId}`)}</span>
                    <span className="block text-[10px] text-neutral-500">{SALON_PERIOD_TIME_RANGE[periodId]}</span>
                  </button>
                ))}
              </div>
            </>
          ) : null}
          {!selectedWorkerName ? (
            <p className="text-sm text-neutral-500">{t("salon.book.select-specialist-hint")}</p>
          ) : !selectedServiceName ? (
            <p className="text-sm text-neutral-500">{t("salon.book.select-service-for-slots")}</p>
          ) : !hasAvailableSlot ? (
            <p className="text-sm text-neutral-500">{t("salon.book.no-slots")}</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {slots
                .filter((slot) => slot.available)
                .map((slot) => {
                  const isSelected = selectedSlot === slot.label;
                  return (
                    <button
                      key={slot.label}
                      type="button"
                      disabled={!slot.available}
                      onClick={() => slot.available && setSelectedSlot(slot.label)}
                      className={cn(
                        "rounded-full px-3 py-1.5 text-xs font-medium transition-colors sm:px-4 sm:py-2 sm:text-sm",
                        !slot.available &&
                          "cursor-not-allowed bg-neutral-200 text-neutral-400 line-through decoration-neutral-400 opacity-70",
                        slot.available && isSelected && "bg-[#721c80] text-white",
                        slot.available && !isSelected && "bg-neutral-100 text-neutral-800 hover:bg-neutral-200",
                      )}
                    >
                      {slot.label}
                    </button>
                  );
                })}
            </div>
          )}
        </div>

        {!currentUser && (
          <p className="text-center text-sm text-neutral-600">
            <Link to={ROUTES.AUTH} className="font-semibold text-[#721c80] underline">
              {t("salon.book.sign-in-prompt")}
            </Link>{" "}
            {t("salon.book.sign-in-to-save")}
          </p>
        )}

        <button
          type="button"
          disabled={
            createAppointment.isPending || !hasAvailableSlot || !selectedSlot || bookableWorkers.length === 0 || services.length === 0
          }
          onClick={book}
          className="w-full rounded-2xl bg-gradient-to-br from-[#721c80] to-[#c467a9] py-3.5 text-lg font-bold text-white disabled:opacity-60"
        >
          {createAppointment.isPending ? t("salon.book.booking") : t("salon.book.book-button")}
        </button>
      </div>
    </SalonPage>
  );
};

export default SalonBook;
