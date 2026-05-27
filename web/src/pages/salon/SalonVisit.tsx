import SalonPage from "@/components/salon/SalonPage";
import SalonPageHero from "@/components/salon/SalonPageHero";
import { useSalonProfile } from "@/hooks/useSalonQueries";
import { SALON_BRAND_TITLE } from "@/lib/brand";
import { useTranslate } from "@/utils/i18n";

const SalonVisit = () => {
  const t = useTranslate();
  const { data: profile } = useSalonProfile();
  const lat = profile?.mapLatitude ?? 25.1193;
  const lng = profile?.mapLongitude ?? 55.3773;
  const mapSrc = `https://maps.google.com/maps?q=${lat},${lng}&z=14&output=embed`;

  return (
    <SalonPage className="flex min-h-[calc(100dvh-5rem-env(safe-area-inset-bottom,0px))] flex-col">
      <SalonPageHero
        className="shrink-0 rounded-b-2xl py-4"
        title={t("salon.visit.title")}
        subtitle={profile?.locationName ?? SALON_BRAND_TITLE}
      />
      <iframe
        title={t("salon.visit.map-title")}
        src={mapSrc}
        className="min-h-0 w-full flex-1 border-0 sm:mt-3 sm:rounded-2xl sm:border sm:border-neutral-200"
        allowFullScreen
        loading="lazy"
      />
    </SalonPage>
  );
};

export default SalonVisit;
