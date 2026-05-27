import { create } from "@bufbuild/protobuf";
import { FieldMaskSchema, timestampDate } from "@bufbuild/protobuf/wkt";
import { CalendarDaysIcon, CheckIcon, UserPlusIcon, XIcon } from "lucide-react";
import { toast } from "react-hot-toast";
import { Link } from "react-router-dom";
import { userServiceClient } from "@/connect";
import { ROUTES } from "@/router/routes";
import { UserNotification, UserNotification_Status, UserNotification_Type } from "@/types/proto/api/v1/user_service_pb";
import { useTranslate } from "@/utils/i18n";

interface Props {
  notification: UserNotification;
  onChanged: () => void;
}

const SalonNotificationMessage = ({ notification, onChanged }: Props) => {
  const t = useTranslate();
  const salon = notification.payload?.case === "salonEvent" ? notification.payload.value : undefined;
  const isUnread = notification.status === UserNotification_Status.UNREAD;
  const createdAt = notification.createTime ? timestampDate(notification.createTime) : undefined;
  const customer = salon?.customerDisplayName?.trim() || notification.senderUser?.displayName || notification.senderUser?.username || "";

  const archive = async () => {
    await userServiceClient.updateUserNotification({
      notification: { name: notification.name, status: UserNotification_Status.ARCHIVED },
      updateMask: create(FieldMaskSchema, { paths: ["status"] }),
    });
    onChanged();
  };

  const remove = async () => {
    await userServiceClient.deleteUserNotification({ name: notification.name });
    toast.success(t("salon.notifications.deleted"));
    onChanged();
  };

  let body = t("salon.notifications.unknown");
  if (notification.type === UserNotification_Type.SALON_USER_REGISTERED) {
    body = t("salon.notifications.user-registered", { name: customer });
  } else if (notification.type === UserNotification_Type.SALON_APPOINTMENT_BOOKED) {
    body = t("salon.notifications.appointment-booked", {
      customer,
      service: salon?.serviceName ?? "",
      worker: salon?.workerName ?? "",
      date: salon?.appointmentDate ?? "",
      slot: salon?.slot ?? "",
    });
  } else if (notification.type === UserNotification_Type.SALON_APPOINTMENT_MODIFIED) {
    body = t("salon.notifications.appointment-modified", {
      customer,
      service: salon?.serviceName ?? "",
      worker: salon?.workerName ?? "",
      date: salon?.appointmentDate ?? "",
      slot: salon?.slot ?? "",
    });
  } else if (notification.type === UserNotification_Type.SALON_APPOINTMENT_CANCELLED) {
    body = t("salon.notifications.appointment-cancelled", {
      customer,
      service: salon?.serviceName ?? "",
      worker: salon?.workerName ?? "",
      date: salon?.appointmentDate ?? "",
      slot: salon?.slot ?? "",
    });
  }

  const Icon = notification.type === UserNotification_Type.SALON_USER_REGISTERED ? UserPlusIcon : CalendarDaysIcon;
  const settingsHref = salon?.settingsUrl || `${ROUTES.SETTING}#salon-appointments`;

  return (
    <div className={`border-b border-neutral-200 px-4 py-4 last:border-b-0 ${isUnread ? "bg-[#721c80]/5" : "bg-white"}`}>
      <div className="flex gap-3">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#721c80]/10 text-[#721c80]">
          <Icon className="size-5" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm text-neutral-800">{body}</p>
          {createdAt ? (
            <p className="mt-1 text-xs text-neutral-500">
              {createdAt.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}
            </p>
          ) : null}
          <Link to={settingsHref} className="mt-2 inline-block text-xs font-semibold text-[#721c80] underline">
            {t("salon.notifications.view-appointments")}
          </Link>
        </div>
        <div className="flex shrink-0 flex-col gap-1">
          {isUnread ? (
            <button
              type="button"
              onClick={() => void archive()}
              className="rounded-lg p-1.5 text-neutral-500 hover:bg-neutral-100 hover:text-[#721c80]"
              title={t("salon.notifications.mark-read")}
            >
              <CheckIcon className="size-4" />
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => void remove()}
            className="rounded-lg p-1.5 text-neutral-500 hover:bg-neutral-100 hover:text-red-600"
            title={t("common.delete")}
          >
            <XIcon className="size-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default SalonNotificationMessage;
