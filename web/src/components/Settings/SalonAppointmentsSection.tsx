import { create } from "@bufbuild/protobuf";
import { LoaderIcon, PencilIcon, PlusIcon } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "react-hot-toast";
import SettingSection from "@/components/Settings/SettingSection";
import { getTodayISO } from "@/components/salon/SalonDatePicker";
import SalonSettingsDateStrip from "@/components/salon/SalonSettingsDateStrip";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  buildAppointmentInput,
  useAllAppointments,
  useCancelAppointment,
  useCreateAppointment,
  useSalonServices,
  useSalonTimeSlots,
  useSalonWorkers,
  useUpdateAppointment,
} from "@/hooks/useSalonQueries";
import { useListUsers } from "@/hooks/useUserQueries";
import { handleError } from "@/lib/error";
import { compareSalonSlots } from "@/lib/salon-slots";
import { getSalonTodayISO, isSalonDateBeforeToday } from "@/lib/salon-time";
import { cn } from "@/lib/utils";
import { State } from "@/types/proto/api/v1/common_pb";
import { type Appointment, AppointmentSchema } from "@/types/proto/api/v1/salon_service_pb";
import type { User } from "@/types/proto/api/v1/user_service_pb";
import { useTranslate } from "@/utils/i18n";

function memberOptionLabel(user: User): string {
  const name = user.displayName?.trim() || user.username;
  const phone = user.phone?.trim();
  return phone ? `${name} · ${phone}` : name;
}

function customerLabel(apt: Appointment): string {
  const name = apt.customerDisplayName?.trim();
  if (name) {
    return name;
  }
  return apt.customerUsername?.trim() || "—";
}

const SalonAppointmentsSection = () => {
  const t = useTranslate();
  const [selectedDate, setSelectedDate] = useState(getTodayISO);
  const { data: appointments = [], isLoading, refetch } = useAllAppointments();
  const { data: workers = [] } = useSalonWorkers();
  const { data: members = [] } = useListUsers();
  const activeMembers = useMemo(() => members.filter((m) => m.state === State.NORMAL), [members]);
  const cancelAppointment = useCancelAppointment();
  const createAppointment = useCreateAppointment();
  const updateAppointment = useUpdateAppointment();
  const [bookingOpen, setBookingOpen] = useState(false);
  const [bookCustomer, setBookCustomer] = useState("");
  const [bookDate, setBookDate] = useState(getTodayISO);
  const [bookWorkerName, setBookWorkerName] = useState("");
  const { data: bookWorkers = [] } = useSalonWorkers(bookDate);
  const { data: bookServices = [] } = useSalonServices(bookWorkerName || undefined);
  const [bookServiceName, setBookServiceName] = useState("");
  const [bookServicePrice, setBookServicePrice] = useState("");
  const [bookSlot, setBookSlot] = useState("");
  const { data: bookSlots = [] } = useSalonTimeSlots(bookDate, bookWorkerName, bookServiceName, { adminRelaxed: true });
  const [editing, setEditing] = useState<Appointment | null>(null);
  const [editDate, setEditDate] = useState(getTodayISO);
  const [editWorkerName, setEditWorkerName] = useState("");
  const { data: editWorkers = [] } = useSalonWorkers(editDate);
  const { data: services = [] } = useSalonServices(editWorkerName || undefined);
  const [editSlot, setEditSlot] = useState("");
  const [editServiceName, setEditServiceName] = useState("");
  const [editServicePrice, setEditServicePrice] = useState("");
  const [editStatus, setEditStatus] = useState("confirmed");
  const { data: editSlots = [] } = useSalonTimeSlots(editDate, editWorkerName, editServiceName, { adminRelaxed: true });

  const openBook = () => {
    setBookDate(isSalonDateBeforeToday(selectedDate) ? getSalonTodayISO() : selectedDate);
    setBookCustomer("");
    setBookWorkerName("");
    setBookServiceName("");
    setBookServicePrice("");
    setBookSlot("");
    setBookingOpen(true);
  };

  useEffect(() => {
    if (!bookingOpen) {
      return;
    }
    const first = bookSlots.find((s) => s.available);
    setBookSlot(first?.label ?? "");
  }, [bookingOpen, bookSlots, bookDate, bookWorkerName]);

  useEffect(() => {
    if (!bookingOpen) {
      return;
    }
    setBookServiceName("");
    setBookServicePrice("");
    setBookSlot("");
  }, [bookWorkerName, bookingOpen]);

  useEffect(() => {
    if (!editing) {
      return;
    }
    setEditDate(editing.date || getTodayISO());
    setEditSlot(editing.slot);
    setEditWorkerName(editing.workerName);
    setEditServiceName(editing.serviceName);
    setEditServicePrice(editing.servicePrice);
    setEditStatus(editing.status || "confirmed");
  }, [editing]);

  const dayAppointments = useMemo(
    () => appointments.filter((apt) => apt.date === selectedDate).sort((a, b) => compareSalonSlots(a.slot, b.slot)),
    [appointments, selectedDate],
  );

  const appointmentsByWorker = useMemo(() => {
    const map = new Map<string, Appointment[]>();
    for (const apt of dayAppointments) {
      const key = apt.workerName || "";
      const list = map.get(key) ?? [];
      list.push(apt);
      map.set(key, list);
    }
    return map;
  }, [dayAppointments]);

  const specialistOrder = useMemo(() => {
    const fromCatalog = workers.map((w) => w.displayName);
    const withBookings = [...appointmentsByWorker.keys()].filter(Boolean);
    const seen = new Set<string>();
    const ordered: string[] = [];
    for (const name of fromCatalog) {
      if (!seen.has(name)) {
        seen.add(name);
        ordered.push(name);
      }
    }
    for (const name of withBookings) {
      if (!seen.has(name)) {
        seen.add(name);
        ordered.push(name);
      }
    }
    return ordered;
  }, [workers, appointmentsByWorker]);

  const openEdit = (appointment: Appointment) => setEditing(appointment);

  const saveBook = async () => {
    if (!bookCustomer || !bookSlot || !bookDate || !bookServiceName || !bookWorkerName) {
      toast.error(t("setting.salon-appointments.validation"));
      return;
    }
    const workerInfo = bookWorkers.find((w) => w.displayName === bookWorkerName);
    if (workerInfo && !workerInfo.bookable) {
      toast.error(t("setting.salon-appointments.worker-unavailable"));
      return;
    }
    if (isSalonDateBeforeToday(bookDate)) {
      toast.error(t("salon.book.date-past"));
      return;
    }
    const slotInfo = bookSlots.find((s) => s.label === bookSlot);
    if (!slotInfo?.available) {
      toast.error(t("setting.salon-appointments.slot-taken"));
      return;
    }
    try {
      await createAppointment.mutateAsync({
        appointment: buildAppointmentInput({
          serviceName: bookServiceName,
          servicePrice: bookServicePrice,
          workerName: bookWorkerName,
          slot: bookSlot,
          date: bookDate,
          durationMinutes: bookServices.find((s) => s.displayName === bookServiceName)?.durationMinutes || 60,
        }),
        customer: bookCustomer,
      });
      toast.success(t("setting.salon-appointments.booked"));
      setBookingOpen(false);
      setSelectedDate(bookDate);
      await refetch();
    } catch (error) {
      handleError(error, toast.error, { fallbackMessage: t("setting.salon-appointments.book-failed") });
    }
  };

  const saveEdit = async () => {
    if (!editing?.name) {
      return;
    }
    if (!editSlot || !editDate || !editServiceName || !editWorkerName) {
      toast.error(t("setting.salon-appointments.validation"));
      return;
    }
    const workerInfo = editWorkers.find((worker) => worker.displayName === editWorkerName);
    if (editStatus !== "cancelled" && workerInfo && !workerInfo.bookable) {
      toast.error(t("setting.salon-appointments.worker-unavailable"));
      return;
    }
    if (editStatus !== "cancelled") {
      const keepingSameSlot =
        editing.status !== "cancelled" && editing.date === editDate && editing.slot === editSlot && editing.workerName === editWorkerName;
      const slotInfo = editSlots.find((slot) => slot.label === editSlot);
      if (slotInfo && !slotInfo.available && !keepingSameSlot) {
        toast.error(t("setting.salon-appointments.slot-taken"));
        return;
      }
    }
    try {
      await updateAppointment.mutateAsync(
        create(AppointmentSchema, {
          name: editing.name,
          serviceName: editServiceName,
          servicePrice: editServicePrice,
          workerName: editWorkerName,
          slot: editSlot,
          date: editDate,
          status: editStatus,
        }),
      );
      toast.success(t("setting.salon-appointments.saved"));
      setEditing(null);
      await refetch();
    } catch (error) {
      handleError(error, toast.error, { fallbackMessage: t("setting.salon-appointments.save-failed") });
    }
  };

  const handleCancel = async (appointment: Appointment) => {
    if (!appointment.name) {
      return;
    }
    try {
      await cancelAppointment.mutateAsync(appointment.name);
      toast.success(t("setting.salon-appointments.cancelled"));
      await refetch();
    } catch (error) {
      handleError(error, toast.error);
    }
  };

  const selectedDayLabel = useMemo(() => {
    const d = new Date(`${selectedDate}T12:00:00`);
    return d.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric", year: "numeric" });
  }, [selectedDate]);

  return (
    <SettingSection title={t("setting.salon-appointments.title")} description={t("setting.salon-appointments.day-view-description")}>
      <div className="flex flex-col gap-3">
        <SalonSettingsDateStrip value={selectedDate} onChange={setSelectedDate} allowPast />
        <Button type="button" className="w-fit bg-gradient-to-br from-[#721c80] to-[#c467a9] text-white" onClick={openBook}>
          <PlusIcon className="mr-1.5 size-4" />
          {t("setting.salon-appointments.book")}
        </Button>
      </div>

      <p className="mt-4 text-sm font-medium text-neutral-600">{selectedDayLabel}</p>

      {isLoading ? (
        <div className="flex justify-center py-10">
          <LoaderIcon className="size-8 animate-spin text-[#721c80]" />
        </div>
      ) : specialistOrder.length === 0 ? (
        <p className="mt-4 text-sm text-neutral-500">{t("setting.salon-appointments.no-specialists")}</p>
      ) : (
        <div className="mt-4 space-y-4">
          {specialistOrder.map((workerName) => {
            const workerAppointments = appointmentsByWorker.get(workerName) ?? [];
            return (
              <section key={workerName} className="overflow-hidden rounded-xl border border-neutral-200 bg-white">
                <header className="border-b border-neutral-100 bg-gradient-to-r from-[#721c80]/10 to-transparent px-4 py-3">
                  <h3 className="text-base font-bold text-[#721c80]">{workerName}</h3>
                  <p className="text-xs text-neutral-500">
                    {workerAppointments.length === 0
                      ? t("setting.salon-appointments.specialist-empty")
                      : t("setting.salon-appointments.booking-count", { count: workerAppointments.length })}
                  </p>
                </header>
                {workerAppointments.length === 0 ? (
                  <p className="px-4 py-3 text-sm text-neutral-400">{t("setting.salon-appointments.specialist-empty")}</p>
                ) : (
                  <div className="divide-y divide-neutral-100">
                    <div className="grid grid-cols-[5.5rem_1fr_6.5rem_auto] gap-2 bg-neutral-50 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-neutral-500">
                      <span>{t("setting.salon-appointments.col-time")}</span>
                      <span>{t("setting.salon-appointments.col-name")}</span>
                      <span>{t("setting.salon-appointments.col-phone")}</span>
                      <span className="sr-only">{t("setting.salon-appointments.edit")}</span>
                    </div>
                    {workerAppointments.map((apt) => {
                      const cancelled = apt.status === "cancelled";
                      return (
                        <div
                          key={apt.name}
                          className={cn(
                            "grid grid-cols-[5.5rem_1fr_6.5rem_auto] items-center gap-2 px-4 py-2.5",
                            cancelled && "bg-neutral-50/80 opacity-60",
                          )}
                        >
                          <span className={cn("text-sm font-semibold tabular-nums text-neutral-900", cancelled && "line-through")}>
                            {apt.slot}
                          </span>
                          <div className="min-w-0">
                            <p className={cn("truncate font-medium text-neutral-900", cancelled && "line-through")}>{customerLabel(apt)}</p>
                            <p className="truncate text-xs text-neutral-500">
                              {apt.serviceName}
                              {cancelled ? ` · ${t("setting.salon-appointments.status-cancelled")}` : ""}
                            </p>
                          </div>
                          <span className={cn("text-sm tabular-nums text-neutral-700", cancelled && "line-through")}>
                            {apt.customerPhone?.trim() || "—"}
                          </span>
                          <div className="flex shrink-0 gap-1">
                            <Button type="button" size="icon" variant="ghost" className="size-8" onClick={() => openEdit(apt)}>
                              <PencilIcon className="size-3.5" />
                              <span className="sr-only">{t("setting.salon-appointments.edit")}</span>
                            </Button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}

      <Dialog open={bookingOpen} onOpenChange={setBookingOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{t("setting.salon-appointments.book-title")}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>{t("setting.salon-appointments.customer")}</Label>
              <Select value={bookCustomer} onValueChange={setBookCustomer}>
                <SelectTrigger>
                  <SelectValue placeholder={t("setting.salon-appointments.customer")} />
                </SelectTrigger>
                <SelectContent>
                  {activeMembers.map((member) => (
                    <SelectItem key={member.name} value={member.name}>
                      {memberOptionLabel(member)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>{t("setting.salon-appointments.specialist")}</Label>
              <Select value={bookWorkerName} onValueChange={setBookWorkerName}>
                <SelectTrigger>
                  <SelectValue placeholder={t("setting.salon-appointments.specialist")} />
                </SelectTrigger>
                <SelectContent>
                  {bookWorkers.map((worker) => (
                    <SelectItem key={worker.name} value={worker.displayName}>
                      {worker.displayName}
                      {!worker.bookable ? ` (${t("setting.salon-appointments.worker-unavailable-short")})` : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>{t("setting.salon-appointments.service")}</Label>
              <Select
                value={bookServiceName}
                onValueChange={(value) => {
                  const service = bookServices.find((item) => item.displayName === value);
                  setBookServiceName(value);
                  if (service) {
                    setBookServicePrice(service.price);
                  }
                }}
                disabled={!bookWorkerName}
              >
                <SelectTrigger>
                  <SelectValue placeholder={t("setting.salon-appointments.service")} />
                </SelectTrigger>
                <SelectContent>
                  {bookServices.map((service) => (
                    <SelectItem key={service.name} value={service.displayName}>
                      {service.displayName} (₹{service.price})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="book-appointment-date">{t("setting.salon-appointments.date")}</Label>
              <Input
                id="book-appointment-date"
                type="date"
                min={getSalonTodayISO()}
                value={bookDate}
                onChange={(e) => setBookDate(e.target.value)}
                className="h-10"
              />
            </div>

            <div className="space-y-2">
              <Label>{t("setting.salon-appointments.slot")}</Label>
              {!bookWorkerName ? (
                <p className="text-sm text-neutral-500">{t("setting.salon-appointments.select-specialist-hint")}</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {bookSlots.map((slot) => (
                    <button
                      key={slot.label}
                      type="button"
                      disabled={!slot.available}
                      onClick={() => slot.available && setBookSlot(slot.label)}
                      className={cn(
                        "rounded-full px-3 py-1.5 text-xs font-medium",
                        !slot.available &&
                          "cursor-not-allowed bg-neutral-200 text-neutral-400 line-through decoration-neutral-400 opacity-70",
                        slot.available && bookSlot === slot.label && "bg-[#721c80] text-white",
                        slot.available && bookSlot !== slot.label && "bg-neutral-100 text-neutral-800 hover:bg-neutral-200",
                      )}
                    >
                      {slot.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setBookingOpen(false)}>
              {t("common.cancel")}
            </Button>
            <Button
              type="button"
              className="bg-gradient-to-br from-[#721c80] to-[#c467a9] text-white"
              disabled={createAppointment.isPending}
              onClick={() => void saveBook()}
            >
              {createAppointment.isPending ? t("setting.salon-appointments.booking") : t("setting.salon-appointments.book")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={editing !== null} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{t("setting.salon-appointments.edit-title")}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>{t("setting.salon-appointments.specialist")}</Label>
              <Select value={editWorkerName} onValueChange={setEditWorkerName}>
                <SelectTrigger>
                  <SelectValue placeholder={t("setting.salon-appointments.specialist")} />
                </SelectTrigger>
                <SelectContent>
                  {editWorkers.map((worker) => (
                    <SelectItem key={worker.name} value={worker.displayName}>
                      {worker.displayName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>{t("setting.salon-appointments.service")}</Label>
              <Select
                value={editServiceName}
                onValueChange={(value) => {
                  const service = services.find((item) => item.displayName === value);
                  setEditServiceName(value);
                  if (service) {
                    setEditServicePrice(service.price);
                  }
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder={t("setting.salon-appointments.service")} />
                </SelectTrigger>
                <SelectContent>
                  {services.map((service) => (
                    <SelectItem key={service.name} value={service.displayName}>
                      {service.displayName} (₹{service.price})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-appointment-date">{t("setting.salon-appointments.date")}</Label>
              <Input
                id="edit-appointment-date"
                type="date"
                value={editDate}
                onChange={(e) => setEditDate(e.target.value)}
                className="h-10"
              />
            </div>

            <div className="space-y-2">
              <Label>{t("setting.salon-appointments.slot")}</Label>
              <div className="flex flex-wrap gap-2">
                {editSlots.map((slot) => {
                  const isCurrent =
                    editing?.date === editDate &&
                    editing?.slot === slot.label &&
                    editing?.workerName === editWorkerName &&
                    editing?.status !== "cancelled";
                  const disabled = !slot.available && !isCurrent;
                  return (
                    <button
                      key={slot.label}
                      type="button"
                      disabled={disabled}
                      onClick={() => !disabled && setEditSlot(slot.label)}
                      className={cn(
                        "rounded-full px-3 py-1.5 text-xs font-medium",
                        disabled && "cursor-not-allowed bg-neutral-200 text-neutral-400 line-through opacity-70",
                        !disabled && editSlot === slot.label && "bg-[#721c80] text-white",
                        !disabled && editSlot !== slot.label && "bg-neutral-100 text-neutral-800",
                      )}
                    >
                      {slot.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <Label>{t("setting.salon-appointments.status")}</Label>
              <Select value={editStatus} onValueChange={setEditStatus}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="confirmed">{t("setting.salon-appointments.status-confirmed")}</SelectItem>
                  <SelectItem value="cancelled">{t("setting.salon-appointments.status-cancelled")}</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>{t("setting.salon-appointments.price")}</Label>
              <Input value={editServicePrice} onChange={(e) => setEditServicePrice(e.target.value)} />
            </div>
          </div>
          <DialogFooter className="flex-col gap-2 sm:flex-row">
            {editing && editing.status !== "cancelled" && (
              <Button
                type="button"
                variant="outline"
                className="mr-auto text-red-600 hover:text-red-700"
                disabled={cancelAppointment.isPending}
                onClick={() => void handleCancel(editing)}
              >
                {t("setting.salon-appointments.cancel")}
              </Button>
            )}
            <Button type="button" variant="outline" onClick={() => setEditing(null)}>
              {t("common.cancel")}
            </Button>
            <Button
              type="button"
              className="bg-gradient-to-br from-[#721c80] to-[#c467a9] text-white"
              disabled={updateAppointment.isPending}
              onClick={() => void saveEdit()}
            >
              {updateAppointment.isPending ? t("setting.salon-appointments.saving") : t("setting.salon-appointments.save")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </SettingSection>
  );
};

export default SalonAppointmentsSection;
