import { timestampDate } from "@bufbuild/protobuf/wkt";
import { useQueryClient } from "@tanstack/react-query";
import { BellIcon } from "lucide-react";
import { useMemo, useState } from "react";
import { Navigate } from "react-router-dom";
import SalonNotificationMessage from "@/components/salon/SalonNotificationMessage";
import SalonPage, { salonInset } from "@/components/salon/SalonPage";
import SalonPageHero from "@/components/salon/SalonPageHero";
import useCurrentUser from "@/hooks/useCurrentUser";
import { useNotifications, userKeys } from "@/hooks/useUserQueries";
import { cn } from "@/lib/utils";
import { ROUTES } from "@/router/routes";
import { User_Role, UserNotification, UserNotification_Status, UserNotification_Type } from "@/types/proto/api/v1/user_service_pb";
import { useTranslate } from "@/utils/i18n";

const SALON_NOTIFICATION_TYPES = new Set([
  UserNotification_Type.SALON_USER_REGISTERED,
  UserNotification_Type.SALON_APPOINTMENT_BOOKED,
  UserNotification_Type.SALON_APPOINTMENT_MODIFIED,
  UserNotification_Type.SALON_APPOINTMENT_CANCELLED,
]);

const SalonNotifications = () => {
  const currentUser = useCurrentUser();
  const t = useTranslate();
  const queryClient = useQueryClient();

  if (currentUser?.role !== User_Role.ADMIN) {
    return <Navigate to={ROUTES.HOME} replace />;
  }
  const [filter, setFilter] = useState<"all" | "unread">("unread");
  const { data: fetched = [], isLoading } = useNotifications();

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: userKeys.notifications() });
  };

  const salonNotifications = useMemo(() => {
    return [...fetched]
      .filter((n) => SALON_NOTIFICATION_TYPES.has(n.type))
      .sort((a, b) => {
        const ta = a.createTime ? timestampDate(a.createTime).getTime() : 0;
        const tb = b.createTime ? timestampDate(b.createTime).getTime() : 0;
        return tb - ta;
      });
  }, [fetched]);

  const visible = salonNotifications.filter((n) => {
    if (filter === "unread") {
      return n.status === UserNotification_Status.UNREAD;
    }
    return true;
  });

  const unreadCount = salonNotifications.filter((n) => n.status === UserNotification_Status.UNREAD).length;

  return (
    <SalonPage className="pb-8">
      <SalonPageHero title={t("salon.notifications.title")} centered className="pt-10" />

      <div className={cn("py-6", salonInset)}>
        <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-neutral-200 px-4 py-3">
            <div className="flex items-center gap-2">
              <BellIcon className="size-5 text-[#721c80]" />
              <h2 className="font-semibold text-neutral-800">{t("salon.notifications.title")}</h2>
              {unreadCount > 0 ? (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1.5 text-[10px] font-bold text-white">
                  {unreadCount > 99 ? "99+" : unreadCount}
                </span>
              ) : null}
            </div>
            <div className="flex gap-1 rounded-lg bg-neutral-100 p-0.5">
              <button
                type="button"
                onClick={() => setFilter("unread")}
                className={cn(
                  "rounded-md px-3 py-1 text-xs font-medium",
                  filter === "unread" ? "bg-white text-[#721c80] shadow-sm" : "text-neutral-600",
                )}
              >
                {t("salon.notifications.unread")} ({unreadCount})
              </button>
              <button
                type="button"
                onClick={() => setFilter("all")}
                className={cn(
                  "rounded-md px-3 py-1 text-xs font-medium",
                  filter === "all" ? "bg-white text-[#721c80] shadow-sm" : "text-neutral-600",
                )}
              >
                {t("common.all")} ({salonNotifications.length})
              </button>
            </div>
          </div>

          {isLoading ? (
            <div className="flex justify-center py-12">
              <div className="size-8 animate-spin rounded-full border-2 border-[#721c80] border-t-transparent" />
            </div>
          ) : visible.length === 0 ? (
            <p className="px-4 py-12 text-center text-sm text-neutral-500">
              {filter === "unread" ? t("salon.notifications.empty-unread") : t("salon.notifications.empty")}
            </p>
          ) : (
            visible.map((notification: UserNotification) => (
              <SalonNotificationMessage key={notification.name} notification={notification} onChanged={refresh} />
            ))
          )}
        </div>
        <p className="mt-4 text-center text-xs text-neutral-500">{t("salon.notifications.email-hint")}</p>
      </div>
    </SalonPage>
  );
};

export default SalonNotifications;
