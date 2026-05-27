export const ROUTES = {
  HOME: "/",
  SALON_BOOK: "/book",
  SALON_VISIT: "/visit",
  SALON_NOTIFICATIONS: "/notifications",
  SALON_PROFILE: "/profile",
  ABOUT: "/about",
  ATTACHMENTS: "/attachments",
  INBOX: "/inbox",
  ARCHIVED: "/archived",
  SHORTCUTS: "/shortcuts",
  SETTING: "/setting",
  EXPLORE: "/explore",
  AUTH: "/auth",
  SHARED_MEMO: "/memos/shares",
} as const;

export type RouteKey = keyof typeof ROUTES;
export type RoutePath = (typeof ROUTES)[RouteKey];
