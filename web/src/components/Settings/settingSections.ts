import {
  BarChart3Icon,
  CalendarClockIcon,
  CalendarDaysIcon,
  CogIcon,
  DatabaseIcon,
  HeartHandshakeIcon,
  KeyIcon,
  type LucideIcon,
  MailIcon,
  MapPinIcon,
  ScissorsIcon,
  Settings2Icon,
  UserCircle2Icon,
  UserIcon,
  UsersIcon,
  WebhookIcon,
} from "lucide-react";
import { type ComponentType } from "react";
import AISection from "@/components/Settings/AISection";
import InstanceSection from "@/components/Settings/InstanceSection";
import MemberSection from "@/components/Settings/MemberSection";
import MyAccountSection from "@/components/Settings/MyAccountSection";
import NotificationSection from "@/components/Settings/NotificationSection";
import PreferencesSection from "@/components/Settings/PreferencesSection";
import ResourceStatsSection from "@/components/Settings/ResourceStatsSection";
import SalonAppointmentsSection from "@/components/Settings/SalonAppointmentsSection";
import SalonLocationSection from "@/components/Settings/SalonLocationSection";
import SalonRotaSection from "@/components/Settings/SalonRotaSection";
import SalonScheduleSection from "@/components/Settings/SalonScheduleSection";
import SalonServicesSection from "@/components/Settings/SalonServicesSection";
import SalonSpecialistsSection from "@/components/Settings/SalonSpecialistsSection";
import SSOSection from "@/components/Settings/SSOSection";
import StorageSection from "@/components/Settings/StorageSection";
import WebhookSection from "@/components/Settings/WebhookSection";
import { InstanceSetting_Key } from "@/types/proto/api/v1/instance_service_pb";

export type SettingSectionKey =
  | "my-account"
  | "preference"
  | "webhook"
  | "member"
  | "system"
  | "storage"
  | "notification"
  | "sso"
  | "ai"
  | "resource-stats"
  | "salon"
  | "salon-appointments"
  | "salon-services"
  | "salon-specialists"
  | "salon-schedule"
  | "salon-rota";

type SettingSectionScope = "basic" | "admin";

export interface SettingSectionDefinition {
  key: SettingSectionKey;
  scope: SettingSectionScope;
  labelKey: `setting.${SettingSectionKey}.label`;
  icon: LucideIcon;
  component: ComponentType;
  preloadSettingKeys?: InstanceSetting_Key[];
}

export const SETTINGS_SECTIONS: SettingSectionDefinition[] = [
  {
    key: "my-account",
    scope: "basic",
    labelKey: "setting.my-account.label",
    icon: UserIcon,
    component: MyAccountSection,
  },
  {
    key: "preference",
    scope: "basic",
    labelKey: "setting.preference.label",
    icon: CogIcon,
    component: PreferencesSection,
  },
  {
    key: "webhook",
    scope: "basic",
    labelKey: "setting.webhook.label",
    icon: WebhookIcon,
    component: WebhookSection,
  },
  {
    key: "member",
    scope: "admin",
    labelKey: "setting.member.label",
    icon: UsersIcon,
    component: MemberSection,
  },
  {
    key: "system",
    scope: "admin",
    labelKey: "setting.system.label",
    icon: Settings2Icon,
    component: InstanceSection,
  },
  {
    key: "storage",
    scope: "admin",
    labelKey: "setting.storage.label",
    icon: DatabaseIcon,
    component: StorageSection,
    preloadSettingKeys: [InstanceSetting_Key.STORAGE],
  },
  {
    key: "notification",
    scope: "admin",
    labelKey: "setting.notification.label",
    icon: MailIcon,
    component: NotificationSection,
    preloadSettingKeys: [InstanceSetting_Key.NOTIFICATION],
  },
  {
    key: "salon",
    scope: "admin",
    labelKey: "setting.salon.label",
    icon: MapPinIcon,
    component: SalonLocationSection,
  },
  {
    key: "salon-services",
    scope: "admin",
    labelKey: "setting.salon-services.label",
    icon: ScissorsIcon,
    component: SalonServicesSection,
  },
  {
    key: "salon-specialists",
    scope: "admin",
    labelKey: "setting.salon-specialists.label",
    icon: UserCircle2Icon,
    component: SalonSpecialistsSection,
  },
  {
    key: "salon-schedule",
    scope: "admin",
    labelKey: "setting.salon-schedule.label",
    icon: CalendarClockIcon,
    component: SalonScheduleSection,
  },
  {
    key: "salon-rota",
    scope: "admin",
    labelKey: "setting.salon-rota.label",
    icon: CalendarDaysIcon,
    component: SalonRotaSection,
  },
  {
    key: "salon-appointments",
    scope: "admin",
    labelKey: "setting.salon-appointments.label",
    icon: CalendarDaysIcon,
    component: SalonAppointmentsSection,
  },
  {
    key: "sso",
    scope: "admin",
    labelKey: "setting.sso.label",
    icon: KeyIcon,
    component: SSOSection,
  },
  {
    key: "ai",
    scope: "admin",
    labelKey: "setting.ai.label",
    icon: HeartHandshakeIcon,
    component: AISection,
    preloadSettingKeys: [InstanceSetting_Key.AI],
  },
  {
    key: "resource-stats",
    scope: "admin",
    labelKey: "setting.resource-stats.label",
    icon: BarChart3Icon,
    component: ResourceStatsSection,
  },
];

export const DEFAULT_SETTING_SECTION: SettingSectionKey = "my-account";

export const isSettingSectionKey = (value: string): value is SettingSectionKey => {
  return SETTINGS_SECTIONS.some((section) => section.key === value);
};
