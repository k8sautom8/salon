import { ChevronLeft } from "lucide-react";
import { Link } from "react-router-dom";
import SalonLogo from "@/components/salon/SalonLogo";
import SalonPage, { salonInset } from "@/components/salon/SalonPage";
import { type SettingSectionDefinition, useSettingsPage } from "@/hooks/useSettingsPage";
import { cn } from "@/lib/utils";
import { ROUTES } from "@/router/routes";
import { useTranslate } from "@/utils/i18n";

const GITHUB_COMMIT_URL_PREFIX = "https://github.com/usememos/memos/commit/";
const isCommitSha = (commit: string) => /^[0-9a-f]{7,40}$/i.test(commit);

const SalonSetting = () => {
  const t = useTranslate();
  const { profile, isHost, sectionGroups, selectedSection, selectSection, selectedSectionDefinition, ActiveSection } = useSettingsPage();
  const commitUrl = isCommitSha(profile.commit) ? `${GITHUB_COMMIT_URL_PREFIX}${profile.commit}` : "";

  const renderSectionChips = (sections: SettingSectionDefinition[]) =>
    sections.map((section) => {
      const Icon = section.icon;
      const active = selectedSection === section.key;
      return (
        <button
          key={section.key}
          type="button"
          onClick={() => selectSection(section.key)}
          className={cn(
            "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
            active ? "border-[#721c80] bg-[#721c80] text-white" : "border-neutral-200 bg-white text-neutral-700 hover:border-[#721c80]/40",
          )}
        >
          <Icon className="size-3.5" />
          {t(section.labelKey)}
        </button>
      );
    });

  return (
    <SalonPage className="pt-4 pb-6">
      <div className={salonInset}>
        <div className="mb-4 flex items-center gap-2">
          <Link
            to={ROUTES.SALON_PROFILE}
            className="flex size-9 items-center justify-center rounded-full text-[#721c80] hover:bg-[#721c80]/10"
            aria-label="Back to profile"
          >
            <ChevronLeft className="size-5" />
          </Link>
          <SalonLogo imgClassName="size-10 rounded-lg border border-[#721c80]/15 bg-white p-1" />
          <h1 className="text-2xl font-bold text-[#721c80]">{t("common.settings")}</h1>
        </div>

        <div className="mb-4 space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-neutral-500">{t("common.basic")}</p>
          <div className="flex flex-wrap gap-2">{renderSectionChips(sectionGroups.basic)}</div>
          {isHost && (
            <>
              <p className="pt-1 text-xs font-semibold uppercase tracking-wide text-neutral-500">{t("common.admin")}</p>
              <div className="flex flex-wrap gap-2">{renderSectionChips(sectionGroups.admin)}</div>
            </>
          )}
        </div>

        {isHost && (
          <p className="mb-3 text-xs text-neutral-500">
            {t("setting.version")}: {profile.version}
            {profile.commit && (
              <>
                {" · "}
                {commitUrl ? (
                  <a className="underline" href={commitUrl} target="_blank" rel="noreferrer">
                    {profile.commit.slice(0, 7)}
                  </a>
                ) : (
                  profile.commit
                )}
              </>
            )}
          </p>
        )}

        <div className="min-w-0 w-full rounded-xl border border-neutral-200 bg-white p-3 shadow-sm sm:p-4">
          <p className="mb-4 text-sm font-medium text-neutral-600">{t(selectedSectionDefinition.labelKey)}</p>
          <div className="min-w-0 w-full [&_section]:max-w-none">
            <ActiveSection />
          </div>
        </div>
      </div>
    </SalonPage>
  );
};

export default SalonSetting;
