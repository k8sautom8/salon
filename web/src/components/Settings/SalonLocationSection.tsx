import { create } from "@bufbuild/protobuf";
import { LoaderIcon, MapPin } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "react-hot-toast";
import SettingSection from "@/components/Settings/SettingSection";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useSalonProfile, useUpdateSalonProfile } from "@/hooks/useSalonQueries";
import { handleError } from "@/lib/error";
import { SalonProfileSchema } from "@/types/proto/api/v1/salon_service_pb";
import { useTranslate } from "@/utils/i18n";

const SalonLocationSection = () => {
  const t = useTranslate();
  const { data: profile, isLoading } = useSalonProfile();
  const updateProfile = useUpdateSalonProfile();
  const [locationName, setLocationName] = useState("");
  const [mapLatitude, setMapLatitude] = useState("");
  const [mapLongitude, setMapLongitude] = useState("");

  useEffect(() => {
    if (!profile) {
      return;
    }
    setLocationName(profile.locationName);
    setMapLatitude(String(profile.mapLatitude || ""));
    setMapLongitude(String(profile.mapLongitude || ""));
  }, [profile]);

  const handleSave = async () => {
    const lat = Number.parseFloat(mapLatitude);
    const lng = Number.parseFloat(mapLongitude);
    if (!locationName.trim()) {
      toast.error(t("setting.salon.location-required"));
      return;
    }
    if (Number.isNaN(lat) || lat < -90 || lat > 90) {
      toast.error(t("setting.salon.latitude-invalid"));
      return;
    }
    if (Number.isNaN(lng) || lng < -180 || lng > 180) {
      toast.error(t("setting.salon.longitude-invalid"));
      return;
    }

    try {
      await updateProfile.mutateAsync(
        create(SalonProfileSchema, {
          locationName: locationName.trim(),
          mapLatitude: lat,
          mapLongitude: lng,
          destinationLatitude: profile?.destinationLatitude ?? lat,
          destinationLongitude: profile?.destinationLongitude ?? lng,
        }),
      );
      toast.success(t("setting.salon.saved"));
    } catch (error) {
      handleError(error, toast.error, { fallbackMessage: t("setting.salon.save-failed") });
    }
  };

  if (isLoading) {
    return (
      <SettingSection title={t("setting.salon.title")} description={t("setting.salon.description")}>
        <div className="flex justify-center py-10">
          <LoaderIcon className="size-8 animate-spin text-[#721c80]" />
        </div>
      </SettingSection>
    );
  }

  return (
    <SettingSection
      title={t("setting.salon.title")}
      description={t("setting.salon.description")}
      actions={
        <Button
          type="button"
          className="bg-gradient-to-br from-[#721c80] to-[#c467a9] text-white hover:opacity-95"
          disabled={updateProfile.isPending}
          onClick={handleSave}
        >
          {updateProfile.isPending && <LoaderIcon className="mr-2 size-4 animate-spin" />}
          {t("setting.salon.save")}
        </Button>
      }
    >
      <div className="space-y-4">
        <div className="flex items-start gap-2 rounded-xl border border-[#721c80]/20 bg-[#721c80]/5 p-3 text-sm text-neutral-700">
          <MapPin className="mt-0.5 size-4 shrink-0 text-[#721c80]" />
          <p>{t("setting.salon.hint")}</p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="salon-location-name">{t("setting.salon.location-name")}</Label>
          <Input
            id="salon-location-name"
            value={locationName}
            onChange={(e) => setLocationName(e.target.value)}
            placeholder="Glowup Unisex Salon, Kalyan"
            className="h-10"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="salon-map-lat">{t("setting.salon.map-latitude")}</Label>
            <Input
              id="salon-map-lat"
              type="number"
              step="any"
              value={mapLatitude}
              onChange={(e) => setMapLatitude(e.target.value)}
              placeholder="25.1193"
              className="h-10"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="salon-map-lng">{t("setting.salon.map-longitude")}</Label>
            <Input
              id="salon-map-lng"
              type="number"
              step="any"
              value={mapLongitude}
              onChange={(e) => setMapLongitude(e.target.value)}
              placeholder="55.3773"
              className="h-10"
            />
          </div>
        </div>

        <p className="text-xs text-neutral-500">{t("setting.salon.coordinates-hint")}</p>
      </div>
    </SettingSection>
  );
};

export default SalonLocationSection;
