import { CalendarDays, Home, MapPin, Settings, User } from "lucide-react";
import { NavLink, Outlet } from "react-router-dom";
import useCurrentUser from "@/hooks/useCurrentUser";
import { cn } from "@/lib/utils";
import { ROUTES } from "@/router/routes";
import { useTranslate } from "@/utils/i18n";

type SalonNavItem = {
  to: string;
  labelKey: "salon.nav.home" | "salon.nav.visit" | "salon.nav.book" | "salon.nav.profile" | "salon.nav.settings";
  icon: typeof Home;
  auth?: boolean;
};

const baseNavItems: SalonNavItem[] = [
  { to: ROUTES.HOME, labelKey: "salon.nav.home", icon: Home },
  { to: ROUTES.SALON_VISIT, labelKey: "salon.nav.visit", icon: MapPin },
  { to: ROUTES.SALON_BOOK, labelKey: "salon.nav.book", icon: CalendarDays },
  { to: ROUTES.SALON_PROFILE, labelKey: "salon.nav.profile", icon: User, auth: true },
  { to: ROUTES.SETTING, labelKey: "salon.nav.settings", icon: Settings, auth: true },
];

const SalonLayout = () => {
  const t = useTranslate();
  const currentUser = useCurrentUser();
  const navItems = baseNavItems.filter((item) => !item.auth || currentUser);

  return (
    <div className="flex min-h-dvh w-full min-w-0 flex-col bg-neutral-50">
      <div className="w-full min-w-0 flex-1 pb-[calc(5rem+env(safe-area-inset-bottom,0px))]">
        <Outlet />
      </div>
      <nav className="fixed inset-x-0 bottom-0 z-50 border-t border-neutral-200 bg-white shadow-lg pb-[env(safe-area-inset-bottom,0px)]">
        <div className="flex w-full items-center justify-around px-1 py-2 sm:mx-auto sm:max-w-lg">
          {navItems.map(({ to, labelKey, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                cn(
                  "flex flex-col items-center gap-0.5 rounded-lg px-2 py-1.5 text-[10px] font-medium transition-colors sm:text-xs",
                  isActive ? "text-[#721c80]" : "text-neutral-500 hover:text-[#721c80]",
                )
              }
            >
              <Icon className="size-6" />
              {t(labelKey)}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
};

export default SalonLayout;
