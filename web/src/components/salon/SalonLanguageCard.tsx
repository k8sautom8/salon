import { toast } from "react-hot-toast";
import LocaleSelect from "@/components/LocaleSelect";
import { useAuth } from "@/contexts/AuthContext";
import { useUpdateUserGeneralSetting } from "@/hooks/useUserQueries";
import { getLocaleWithFallback, loadLocale, useTranslate } from "@/utils/i18n";

const SalonLanguageCard = () => {
  const t = useTranslate();
  const { currentUser, userGeneralSetting, refetchSettings } = useAuth();
  const { mutate: updateUserGeneralSetting } = useUpdateUserGeneralSetting(currentUser?.name);

  const locale = getLocaleWithFallback(userGeneralSetting?.locale);

  const handleLocaleChange = (next: Locale) => {
    loadLocale(next);
    if (!currentUser?.name) {
      return;
    }
    updateUserGeneralSetting(
      { generalSetting: { locale: next }, updateMask: ["locale"] },
      {
        onSuccess: () => {
          void refetchSettings();
          toast.success(t("salon.language.saved"));
        },
      },
    );
  };

  return (
    <div className="mt-6 rounded-xl border border-neutral-200 bg-white p-4">
      <p className="font-semibold text-neutral-900">{t("salon.language.label")}</p>
      <p className="mt-1 text-sm text-neutral-500">{t("salon.language.description")}</p>
      <div className="mt-3">
        <LocaleSelect value={locale} onChange={handleLocaleChange} />
      </div>
    </div>
  );
};

export default SalonLanguageCard;
