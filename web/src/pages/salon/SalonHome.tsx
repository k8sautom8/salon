import { MapPin, UserCircle } from "lucide-react";
import { Link } from "react-router-dom";
import SalonLogo from "@/components/salon/SalonLogo";
import SalonPage, { salonInset } from "@/components/salon/SalonPage";
import useCurrentUser from "@/hooks/useCurrentUser";
import useMediaQuery from "@/hooks/useMediaQuery";
import { useSalonProfile, useSalonServices, useSalonWorkers } from "@/hooks/useSalonQueries";
import { SALON_BRAND_TITLE } from "@/lib/brand";
import { formatSalonDuration } from "@/lib/salon-slots";
import { cn } from "@/lib/utils";
import { ROUTES } from "@/router/routes";
import { useTranslate } from "@/utils/i18n";

const serviceCarouselClass =
  "flex gap-3 overflow-x-auto overscroll-x-contain scroll-smooth px-4 pb-3 snap-x snap-mandatory touch-pan-x [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden";

const SalonHome = () => {
  const t = useTranslate();
  const stackServices = useMediaQuery("md");
  const { data: profile } = useSalonProfile();
  const { data: services = [], isLoading: loadingServices } = useSalonServices();
  const { data: workers = [], isLoading: loadingWorkers } = useSalonWorkers();
  const currentUser = useCurrentUser();

  return (
    <SalonPage className="pb-8">
      <header className={cn("rounded-b-[2.5rem] bg-gradient-to-br from-[#721c80] to-[#c467a9] pb-24 pt-10 text-white", salonInset)}>
        <div className="mb-6 flex items-center gap-3">
          <SalonLogo imgClassName="size-11 rounded-lg bg-white p-1 shadow-md ring-2 ring-white/25" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-white/90">{SALON_BRAND_TITLE}</p>
            <p className="flex items-center gap-1.5 truncate text-lg font-bold">
              <MapPin className="size-5 shrink-0" />
              {profile?.locationName ?? SALON_BRAND_TITLE}
            </p>
          </div>
          <div className="ml-auto">
            {currentUser ? (
              <Link to={ROUTES.SALON_PROFILE} className="rounded-full bg-white/20 p-1">
                <UserCircle className="size-8" />
              </Link>
            ) : (
              <Link to={ROUTES.AUTH} className="text-sm font-semibold underline">
                {t("salon.home.sign-in")}
              </Link>
            )}
          </div>
        </div>
        <input
          type="search"
          placeholder={t("salon.home.search-placeholder")}
          className="w-full rounded-xl border-0 bg-white/95 px-4 py-3 text-neutral-800 placeholder:text-neutral-400"
        />
      </header>

      <section className={cn("-mt-16", salonInset)}>
        <div className="grid gap-3">
          <PromoCard title={t("salon.home.promo-offers")} />
          <PromoCard
            title={t("salon.home.promo-book-title")}
            subtitle={t("salon.home.promo-book-subtitle")}
            cta={t("salon.home.promo-book-cta")}
            link={ROUTES.SALON_BOOK}
          />
        </div>
      </section>

      <section className={cn("mt-8", salonInset)}>
        <SectionHeader title={t("salon.home.best-specialists")} viewAll={t("salon.home.view-all")} />
        {loadingWorkers ? (
          <LoadingRow />
        ) : (
          <div className="flex gap-3 overflow-x-auto pb-2">
            {workers.map((worker) => (
              <div
                key={worker.name}
                className="relative h-40 w-28 shrink-0 overflow-hidden rounded-2xl bg-neutral-200"
                style={{
                  backgroundImage: `url(${worker.imageUrl})`,
                  backgroundSize: "cover",
                  backgroundPosition: "center",
                }}
              >
                <div className="absolute inset-x-0 bottom-0 bg-black/45 py-1.5 text-center text-sm text-white">{worker.displayName}</div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className={cn("mt-8", salonInset)}>
        <SectionHeader title={t("salon.home.best-services")} viewAll={t("salon.home.view-all")} />
        {loadingServices ? (
          <LoadingRow />
        ) : (
          <>
            {services.length > 3 && !stackServices ? (
              <p className="mb-3 text-xs text-neutral-500">{t("salon.book.scroll-services")}</p>
            ) : null}
            <div className={cn(!stackServices && "-mx-4 sm:mx-0")}>
              <div className={cn(stackServices ? "flex flex-wrap gap-3 pb-3" : serviceCarouselClass)}>
                {services.map((service) => (
                  <div
                    key={service.name}
                    className="w-[6.75rem] shrink-0 snap-start overflow-hidden rounded-xl border-2 border-neutral-200 bg-neutral-100"
                  >
                    <div className="h-20 w-full bg-cover bg-center" style={{ backgroundImage: `url(${service.imageUrl})` }} />
                    <div className="p-2 text-center">
                      <p className="line-clamp-2 text-xs font-medium leading-tight text-[#721c80]">{service.displayName}</p>
                      <p className="mt-0.5 text-xs text-[#721c80]">₹{service.price}</p>
                      <p className="text-[10px] text-neutral-500">{formatSalonDuration(service.durationMinutes || 60)}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </section>
    </SalonPage>
  );
};

const SectionHeader = ({ title, viewAll }: { title: string; viewAll: string }) => (
  <div className="mb-3 flex items-center justify-between">
    <h2 className="text-xl font-bold text-[#721c80]">{title}</h2>
    <span className="text-sm text-neutral-400">{viewAll}</span>
  </div>
);

const PromoCard = ({ title, subtitle, cta, link }: { title: string; subtitle?: string; cta?: string; link?: string }) => {
  const inner = (
    <div className="rounded-xl bg-gradient-to-br from-[#721c80] to-[#c467a9] p-4 text-white shadow-md">
      <p className="font-bold">{title}</p>
      {subtitle ? <p className="text-sm italic">{subtitle}</p> : null}
      {cta ? <span className="mt-3 inline-block rounded-full bg-white/20 px-4 py-1.5 text-sm">{cta}</span> : null}
    </div>
  );
  return link ? <Link to={link}>{inner}</Link> : inner;
};

const LoadingRow = () => (
  <div className="flex h-20 items-center justify-center">
    <div className="size-8 animate-spin rounded-full border-2 border-[#721c80] border-t-transparent" />
  </div>
);

export default SalonHome;
