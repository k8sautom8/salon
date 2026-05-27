import { Bell, CalendarDays, Home, MapPin, Settings, User } from "lucide-react";
import { NavLink, Outlet } from "react-router-dom";
import useCurrentUser from "@/hooks/useCurrentUser";
import { useSalonUnreadNotificationCount } from "@/hooks/useUserQueries";
import { cn } from "@/lib/utils";
import { ROUTES } from "@/router/routes";
import { User_Role } from "@/types/proto/api/v1/user_service_pb";
import { type Translations, useTranslate } from "@/utils/i18n";

type SalonNavItem = {
  to: string;
  labelKey: string;
  icon: typeof Home;
  auth?: boolean;
  badge?: number;
};

const SalonLayout = () => {
  const t = useTranslate();
  const currentUser = useCurrentUser();
  const isAdmin = currentUser?.role === User_Role.ADMIN;
  const unreadCount = useSalonUnreadNotificationCount(Boolean(isAdmin && currentUser));

  const navItems: SalonNavItem[] = [
    { to: ROUTES.HOME, labelKey: "salon.nav.home", icon: Home },
    ...(isAdmin
      ? [{ to: ROUTES.SALON_NOTIFICATIONS, labelKey: "salon.nav.notifications", icon: Bell, auth: true, badge: unreadCount }]
      : [{ to: ROUTES.SALON_VISIT, labelKey: "salon.nav.visit", icon: MapPin }]),
    { to: ROUTES.SALON_BOOK, labelKey: "salon.nav.book", icon: CalendarDays },
    { to: ROUTES.SALON_PROFILE, labelKey: "salon.nav.profile", icon: User, auth: true },
    { to: ROUTES.SETTING, labelKey: "salon.nav.settings", icon: Settings, auth: true },
  ].filter((item) => !item.auth || currentUser);

  return (
    <div className="flex min-h-dvh w-full min-w-0 flex-col bg-neutral-50">
      <div className="w-full min-w-0 flex-1 pb-[calc(5rem+env(safe-area-inset-bottom,0px))]">
        <Outlet />
      </div>
      <nav className="fixed inset-x-0 bottom-0 z-50 border-t border-neutral-200 bg-white shadow-lg pb-[env(safe-area-inset-bottom,0px)]">
        <div className="flex w-full items-center justify-around px-1 py-2 sm:mx-auto sm:max-w-lg">
          {navItems.map(({ to, labelKey, icon: Icon, badge }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                cn(
                  "relative flex flex-col items-center gap-0.5 rounded-lg px-2 py-1.5 text-[10px] font-medium transition-colors sm:text-xs",
                  isActive ? "text-[#721c80]" : "text-neutral-500 hover:text-[#721c80]",
                )
              }
            >
              <Icon className="size-6" />
              {badge != null && badge > 0 ? (
                <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[9px] font-bold leading-none text-white">
                  {badge > 9 ? "9+" : badge}
                </span>
              ) : null}
              {t(labelKey as Translations)}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
};

export default SalonLayout;
