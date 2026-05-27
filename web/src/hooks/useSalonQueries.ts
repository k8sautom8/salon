import { create } from "@bufbuild/protobuf";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { salonServiceClient } from "@/connect";
import { isSalonSlotOpenForBooking } from "@/lib/salon-time";
import {
  type Appointment,
  AppointmentSchema,
  CreateAppointmentRequestSchema,
  CreateSalonHolidayRequestSchema,
  CreateSalonRotaEntryRequestSchema,
  CreateSalonServiceRequestSchema,
  CreateSalonWorkerRequestSchema,
  type SalonHoliday,
  type SalonProfile,
  type SalonRotaEntry,
  type SalonServiceItem,
  type SalonWorker,
  UpdateSalonProfileRequestSchema,
} from "@/types/proto/api/v1/salon_service_pb";

export const salonKeys = {
  all: ["salon"] as const,
  profile: () => [...salonKeys.all, "profile"] as const,
  services: (workerName?: string) => [...salonKeys.all, "services", workerName ?? ""] as const,
  servicesPrefix: () => [...salonKeys.all, "services"] as const,
  workers: (date?: string) => [...salonKeys.all, "workers", date ?? ""] as const,
  workersPrefix: () => [...salonKeys.all, "workers"] as const,
  rota: () => [...salonKeys.all, "rota"] as const,
  holidays: () => [...salonKeys.all, "holidays"] as const,
  slots: (date?: string, workerName?: string, serviceName?: string, period?: string) =>
    [...salonKeys.all, "slots", date ?? "", workerName ?? "", serviceName ?? "", period ?? ""] as const,
  slotsPrefix: () => [...salonKeys.all, "slots"] as const,
  appointments: () => [...salonKeys.all, "appointments"] as const,
  allAppointments: () => [...salonKeys.all, "appointments", "all"] as const,
};

function invalidateBookingQueries(queryClient: ReturnType<typeof useQueryClient>) {
  void queryClient.invalidateQueries({ queryKey: salonKeys.appointments() });
  void queryClient.invalidateQueries({ queryKey: salonKeys.allAppointments() });
  void queryClient.invalidateQueries({ queryKey: salonKeys.slotsPrefix() });
  void queryClient.invalidateQueries({ queryKey: salonKeys.workersPrefix() });
}

export function useSalonProfile() {
  return useQuery({
    queryKey: salonKeys.profile(),
    queryFn: () => salonServiceClient.getSalonProfile({}),
    staleTime: 1000 * 60 * 10,
  });
}

export function useSalonServices(workerName?: string) {
  return useQuery({
    queryKey: salonKeys.services(workerName),
    queryFn: async () => {
      const { services } = await salonServiceClient.listSalonServices({ workerName: workerName ?? "" });
      return services;
    },
    enabled: workerName === undefined || workerName.length > 0,
    staleTime: 1000 * 60 * 5,
  });
}

export function useSalonWorkers(date?: string) {
  return useQuery({
    queryKey: salonKeys.workers(date),
    queryFn: async () => {
      const { workers } = await salonServiceClient.listSalonWorkers({ date: date ?? "" });
      return workers;
    },
    staleTime: 1000 * 60 * 5,
  });
}

export function useSalonRotaEntries() {
  return useQuery({
    queryKey: salonKeys.rota(),
    queryFn: async () => {
      const { entries } = await salonServiceClient.listSalonRotaEntries({});
      return entries;
    },
  });
}

export function useCreateSalonRotaEntry() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (entry: SalonRotaEntry) =>
      salonServiceClient.createSalonRotaEntry(create(CreateSalonRotaEntryRequestSchema, { entry })),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: salonKeys.rota() });
      invalidateBookingQueries(queryClient);
    },
  });
}

export function useUpdateSalonRotaEntry() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (entry: SalonRotaEntry) => salonServiceClient.updateSalonRotaEntry({ entry }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: salonKeys.rota() });
      invalidateBookingQueries(queryClient);
    },
  });
}

export function useDeleteSalonRotaEntry() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (name: string) => salonServiceClient.deleteSalonRotaEntry({ name }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: salonKeys.rota() });
      invalidateBookingQueries(queryClient);
    },
  });
}

export function useSalonHolidays() {
  return useQuery({
    queryKey: salonKeys.holidays(),
    queryFn: async () => {
      const { holidays } = await salonServiceClient.listSalonHolidays({});
      return holidays;
    },
    staleTime: 1000 * 60 * 5,
  });
}

export function useCreateSalonHoliday() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (holiday: SalonHoliday) =>
      salonServiceClient.createSalonHoliday(create(CreateSalonHolidayRequestSchema, { holiday })),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: salonKeys.holidays() });
      invalidateBookingQueries(queryClient);
    },
  });
}

export function useDeleteSalonHoliday() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (name: string) => salonServiceClient.deleteSalonHoliday({ name }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: salonKeys.holidays() });
      invalidateBookingQueries(queryClient);
    },
  });
}

export function useSalonTimeSlots(
  date?: string,
  workerName?: string,
  serviceName?: string,
  options?: { period?: string; adminRelaxed?: boolean },
) {
  const isoDate = date ?? "";
  const period = options?.period ?? "";
  const adminRelaxed = options?.adminRelaxed ?? false;
  return useQuery({
    queryKey: [...salonKeys.slots(date, workerName, serviceName, period), adminRelaxed ? "admin-relaxed" : "book"],
    queryFn: async () => {
      const { slots } = await salonServiceClient.listSalonTimeSlots({
        date: isoDate,
        workerName: workerName ?? "",
        serviceName: serviceName ?? "",
        period,
        adminRelaxed,
      });
      if (!isoDate || adminRelaxed) {
        return slots;
      }
      return slots.map((slot) => ({
        ...slot,
        available: slot.available && isSalonSlotOpenForBooking(isoDate, slot.label),
      }));
    },
    enabled: Boolean(workerName) && Boolean(serviceName || adminRelaxed),
    staleTime: 30_000,
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
  });
}

export function useAppointments() {
  return useQuery({
    queryKey: salonKeys.appointments(),
    queryFn: async () => {
      const { appointments } = await salonServiceClient.listAppointments({});
      return appointments;
    },
  });
}

export function useCreateAppointment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: { appointment: Appointment; customer?: string }) => {
      return salonServiceClient.createAppointment(
        create(CreateAppointmentRequestSchema, {
          appointment: input.appointment,
          customer: input.customer ?? "",
        }),
      );
    },
    onSuccess: () => invalidateBookingQueries(queryClient),
  });
}

export function useAllAppointments() {
  return useQuery({
    queryKey: salonKeys.allAppointments(),
    queryFn: async () => {
      const { appointments } = await salonServiceClient.listAllAppointments({});
      return appointments;
    },
  });
}

export function useUpdateAppointment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (appointment: Appointment) => salonServiceClient.updateAppointment({ appointment }),
    onSuccess: () => invalidateBookingQueries(queryClient),
  });
}

export function useUpdateSalonProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (profile: SalonProfile) =>
      salonServiceClient.updateSalonProfile(create(UpdateSalonProfileRequestSchema, { profile })),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: salonKeys.profile() });
    },
  });
}

function invalidateCatalogQueries(queryClient: ReturnType<typeof useQueryClient>) {
  void queryClient.invalidateQueries({ queryKey: salonKeys.servicesPrefix() });
  void queryClient.invalidateQueries({ queryKey: salonKeys.workersPrefix() });
}

export function useCreateSalonService() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (service: SalonServiceItem) =>
      salonServiceClient.createSalonService(create(CreateSalonServiceRequestSchema, { service })),
    onSuccess: () => invalidateCatalogQueries(queryClient),
  });
}

export function useUpdateSalonService() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (service: SalonServiceItem) => salonServiceClient.updateSalonService({ service }),
    onSuccess: () => invalidateCatalogQueries(queryClient),
  });
}

export function useDeleteSalonService() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (name: string) => salonServiceClient.deleteSalonService({ name }),
    onSuccess: () => invalidateCatalogQueries(queryClient),
  });
}

export function useCreateSalonWorker() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (worker: SalonWorker) => salonServiceClient.createSalonWorker(create(CreateSalonWorkerRequestSchema, { worker })),
    onSuccess: () => invalidateCatalogQueries(queryClient),
  });
}

export function useUpdateSalonWorker() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (worker: SalonWorker) => salonServiceClient.updateSalonWorker({ worker }),
    onSuccess: () => invalidateCatalogQueries(queryClient),
  });
}

export function useDeleteSalonWorker() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (name: string) => salonServiceClient.deleteSalonWorker({ name }),
    onSuccess: () => invalidateCatalogQueries(queryClient),
  });
}

export function useCancelAppointment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (name: string) => salonServiceClient.cancelAppointment({ name }),
    onSuccess: () => invalidateBookingQueries(queryClient),
  });
}

export function buildAppointmentInput(fields: {
  serviceName: string;
  servicePrice: string;
  workerName: string;
  slot: string;
  date: string;
  durationMinutes?: number;
}): Appointment {
  return create(AppointmentSchema, {
    serviceName: fields.serviceName,
    servicePrice: fields.servicePrice,
    workerName: fields.workerName,
    slot: fields.slot,
    date: fields.date,
    durationMinutes: fields.durationMinutes ?? 60,
    status: "confirmed",
  });
}
