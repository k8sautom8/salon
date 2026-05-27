import { ROUTES } from "./routes";

/** Paths that use the salon bottom-nav shell (no memos sidebar). */
export function isSalonShellRoute(pathname: string): boolean {
  if (pathname === ROUTES.HOME) {
    return true;
  }
  if (
    pathname === ROUTES.SALON_BOOK ||
    pathname === ROUTES.SALON_VISIT ||
    pathname === ROUTES.SALON_PROFILE ||
    pathname === ROUTES.SALON_NOTIFICATIONS
  ) {
    return true;
  }
  if (pathname === ROUTES.SETTING) {
    return true;
  }
  if (pathname.startsWith(ROUTES.AUTH)) {
    return true;
  }
  return false;
}
