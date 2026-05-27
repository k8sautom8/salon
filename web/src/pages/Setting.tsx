import { useLocation } from "react-router-dom";
import MobileHeader from "@/components/MobileHeader";
import SectionMenuItem from "@/components/Settings/SectionMenuItem";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import useMediaQuery from "@/hooks/useMediaQuery";
import { type SettingSectionDefinition, type SettingSectionKey, useSettingsPage } from "@/hooks/useSettingsPage";
import SalonSetting from "@/pages/salon/SalonSetting";
import { isSalonShellRoute } from "@/router/salon-routes";
import { useTranslate } from "@/utils/i18n";

const GITHUB_COMMIT_URL_PREFIX = "https://github.com/usememos/memos/commit/";
const isCommitSha = (commit: string) => /^[0-9a-f]{7,40}$/i.test(commit);

const MemosSetting = () => {
  const t = useTranslate();
  const sm = useMediaQuery("sm");
  const { profile, isHost, sectionGroups, selectedSection, selectSection, ActiveSection } = useSettingsPage();
  const commitUrl = isCommitSha(profile.commit) ? `${GITHUB_COMMIT_URL_PREFIX}${profile.commit}` : "";

  const renderSectionMenuItems = (sections: SettingSectionDefinition[]) =>
    sections.map((section) => (
      <SectionMenuItem
        key={section.key}
        text={t(section.labelKey)}
        icon={section.icon}
        isSelected={selectedSection === section.key}
        onClick={() => selectSection(section.key)}
      />
    ));

  return (
    <section className="@container w-full max-w-5xl min-h-full flex flex-col justify-start items-start sm:pt-3 md:pt-6 pb-8">
      {!sm && <MobileHeader />}
      <div className="w-full px-4 sm:px-6">
        <div className="w-full border border-border flex flex-row justify-start items-start px-4 py-3 rounded-xl bg-background text-muted-foreground">
          {sm && (
            <div className="flex flex-col justify-start items-start w-40 h-auto shrink-0 py-2">
              <span className="text-sm mt-0.5 pl-3 font-mono select-none text-muted-foreground">{t("common.basic")}</span>
              <div className="w-full flex flex-col justify-start items-start mt-1">{renderSectionMenuItems(sectionGroups.basic)}</div>
              {isHost && (
                <>
                  <span className="text-sm mt-4 pl-3 font-mono select-none text-muted-foreground">{t("common.admin")}</span>
                  <div className="w-full flex flex-col justify-start items-start mt-1">
                    {renderSectionMenuItems(sectionGroups.admin)}
                    <div className="px-3 mt-2 opacity-70 text-sm leading-5">
                      {t("setting.version")}: {profile.version}
                      {profile.commit && (
                        <span className="block font-mono break-all">
                          Commit:{" "}
                          {commitUrl ? (
                            <a className="underline hover:text-foreground" href={commitUrl} target="_blank" rel="noreferrer">
                              {profile.commit}
                            </a>
                          ) : (
                            profile.commit
                          )}
                        </span>
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>
          )}
          <div className="w-full min-w-0 grow sm:pl-4 overflow-x-auto">
            {!sm && (
              <div className="w-auto inline-block my-2">
                <Select value={selectedSection} onValueChange={(value) => selectSection(value as SettingSectionKey)}>
                  <SelectTrigger className="w-[min(100%,280px)]">
                    <SelectValue placeholder={t("setting.select-section")} />
                  </SelectTrigger>
                  <SelectContent>
                    {sectionGroups.all.map((section) => (
                      <SelectItem key={section.key} value={section.key}>
                        {t(section.labelKey)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            <ActiveSection />
          </div>
        </div>
      </div>
    </section>
  );
};

const Setting = () => {
  const location = useLocation();
  if (isSalonShellRoute(location.pathname)) {
    return <SalonSetting />;
  }
  return <MemosSetting />;
};

export default Setting;
