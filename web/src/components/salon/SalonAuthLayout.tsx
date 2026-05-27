import { MapPin } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import SalonLogo from "@/components/salon/SalonLogo";
import { useInstance } from "@/contexts/InstanceContext";
import { useSalonProfile } from "@/hooks/useSalonQueries";
import { SALON_BRAND_TITLE } from "@/lib/brand";
import { cn } from "@/lib/utils";
import { ROUTES } from "@/router/routes";
import { useTranslate } from "@/utils/i18n";

export const salonAuthInputClass =
  "h-11 rounded-xl border-neutral-200 bg-white text-neutral-900 placeholder:text-neutral-400 focus-visible:border-[#721c80] focus-visible:ring-[#721c80]/30";

export const salonAuthLabelClass = "text-sm font-medium text-neutral-600";

export const salonAuthPrimaryButtonClass =
  "h-11 w-full rounded-xl bg-gradient-to-br from-[#721c80] to-[#c467a9] text-base font-semibold text-white shadow-md hover:opacity-95 disabled:opacity-60";

export const salonAuthOutlineButtonClass = "h-11 w-full rounded-xl border-[#721c80]/30 bg-white text-[#721c80] hover:bg-[#721c80]/5";

type SalonAuthLayoutProps = {
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
};

const SalonAuthLayout = ({ title, subtitle, children, footer, className }: SalonAuthLayoutProps) => {
  const t = useTranslate();
  const { generalSetting } = useInstance();
  const { data: salonProfile } = useSalonProfile();
  const brandTitle = generalSetting.customProfile?.title || SALON_BRAND_TITLE;

  return (
    <div className={cn("min-h-dvh w-full bg-neutral-50", className)}>
      <header className="bg-gradient-to-br from-[#721c80] to-[#c467a9] px-6 pb-20 pt-8 text-white">
        <Link to={ROUTES.HOME} className="mb-6 inline-block text-sm font-medium text-white/90 underline-offset-2 hover:underline">
          {t("salon.auth.back")}
        </Link>
        <div className="flex items-center gap-4">
          <SalonLogo imgClassName="size-16 rounded-xl bg-white p-1.5 shadow-lg ring-2 ring-white/30" />
          <div className="min-w-0">
            <h1 className="truncate text-2xl font-bold">{brandTitle}</h1>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-white/85">
              <MapPin className="size-4 shrink-0" />
              <span className="truncate">{salonProfile?.locationName ?? t("salon.tagline")}</span>
            </p>
          </div>
        </div>
        <h2 className="mt-8 text-xl font-semibold tracking-tight">{title}</h2>
        {subtitle && <p className="mt-1 text-sm text-white/80">{subtitle}</p>}
      </header>

      <div className="mx-auto w-full max-w-md -mt-12 px-4 pb-10">
        <div className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-lg">{children}</div>
        {footer}
      </div>
    </div>
  );
};

export default SalonAuthLayout;
