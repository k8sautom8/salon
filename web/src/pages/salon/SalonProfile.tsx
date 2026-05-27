import { CalendarCheck, LogOut, Settings } from "lucide-react";
import { toast } from "react-hot-toast";
import { Link, useNavigate } from "react-router-dom";
import SalonLanguageCard from "@/components/salon/SalonLanguageCard";
import SalonLogo from "@/components/salon/SalonLogo";
import SalonPage, { salonInset } from "@/components/salon/SalonPage";
import { authServiceClient } from "@/connect";
import { useAuth } from "@/contexts/AuthContext";
import useCurrentUser from "@/hooks/useCurrentUser";
import { useAppointments, useCancelAppointment } from "@/hooks/useSalonQueries";
import { handleError } from "@/lib/error";
import { ROUTES } from "@/router/routes";
import { User_Role } from "@/types/proto/api/v1/user_service_pb";
import { useTranslate } from "@/utils/i18n";

const SalonProfile = () => {
  const t = useTranslate();
  const currentUser = useCurrentUser();
  const { data: appointments = [], isLoading } = useAppointments();
  const cancelAppointment = useCancelAppointment();
  const { logout } = useAuth();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    try {
      await authServiceClient.signOut({});
      await logout();
      navigate(ROUTES.AUTH);
    } catch (error) {
      handleError(error, toast.error);
    }
  };

  if (!currentUser) {
    return null;
  }

  const isAdmin = currentUser.role === User_Role.ADMIN;

  return (
    <SalonPage className="py-8">
      <div className={salonInset}>
        <div className="flex items-center gap-3">
          <SalonLogo imgClassName="size-12 rounded-xl border border-[#721c80]/15 bg-white p-1 shadow-sm" />
          <h1 className="text-3xl font-bold text-[#721c80]">{t("salon.profile.title")}</h1>
        </div>
        <hr className="my-3 border-neutral-200" />

        <div className="mt-4 flex items-center gap-4">
          <div className="flex size-[4.5rem] items-center justify-center overflow-hidden rounded-full bg-[#721c80]/10 text-3xl text-[#721c80]">
            {currentUser.displayName?.[0] ?? currentUser.username[0]?.toUpperCase()}
          </div>
          <div>
            <p className="text-2xl font-bold">{currentUser.displayName || currentUser.username}</p>
            {currentUser.phone ? <p className="text-sm font-medium text-neutral-500">{currentUser.phone}</p> : null}
            {currentUser.email ? <p className="text-sm text-neutral-500">{currentUser.email}</p> : null}
          </div>
        </div>

        <SalonLanguageCard />

        <Link
          to={`${ROUTES.SETTING}${isAdmin ? "#salon" : ""}`}
          className="mt-6 flex items-center gap-3 rounded-xl border border-neutral-200 bg-white p-4 transition-colors hover:border-[#721c80]/40"
        >
          <Settings className="size-6 text-[#721c80]" />
          <div>
            <p className="font-semibold text-neutral-900">{t("salon.profile.settings")}</p>
            <p className="text-sm text-neutral-500">
              {isAdmin ? t("salon.profile.settings-admin-hint") : t("salon.profile.settings-user-hint")}
            </p>
          </div>
        </Link>

        <section className="mt-8">
          <h2 className="text-xl font-bold text-[#721c80]">{t("salon.profile.appointments")}</h2>
          {isLoading ? (
            <div className="py-8 text-center text-neutral-500">{t("salon.profile.loading")}</div>
          ) : appointments.length === 0 ? (
            <p className="mt-2 text-neutral-600">{t("salon.profile.no-appointments")}</p>
          ) : (
            <ul className="mt-3 space-y-3">
              {[...appointments].reverse().map((apt) => (
                <li key={apt.name} className="flex items-start gap-3 rounded-xl border border-neutral-200 bg-white p-3">
                  <CalendarCheck className="mt-0.5 size-5 shrink-0 text-[#721c80]" />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">
                      {apt.serviceName} · {apt.slot}
                    </p>
                    <p className="text-sm text-neutral-500">
                      {apt.workerName ? `${apt.workerName} · ` : ""}
                      {apt.date} · ₹{apt.servicePrice}
                      {apt.status === "cancelled" ? ` · ${t("salon.profile.cancelled")}` : ""}
                    </p>
                  </div>
                  {apt.status !== "cancelled" && (
                    <button
                      type="button"
                      className="text-xs text-red-600 underline"
                      disabled={cancelAppointment.isPending}
                      onClick={() => cancelAppointment.mutate(apt.name)}
                    >
                      {t("salon.profile.cancel")}
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>

        <button
          type="button"
          onClick={handleSignOut}
          className="mt-10 flex w-full items-center justify-center gap-2 rounded-xl border border-neutral-300 py-3 font-medium"
        >
          <LogOut className="size-4" />
          {t("salon.profile.sign-out")}
        </button>
      </div>
    </SalonPage>
  );
};

export default SalonProfile;
