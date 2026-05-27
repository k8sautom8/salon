import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type SalonPageProps = {
  children: ReactNode;
  className?: string;
};

/** Standard horizontal inset for salon body sections (not full-bleed headers/maps). */
export const salonInset = "px-4 sm:px-5";

/** Full-width salon screen shell. Use {@link salonInset} on inner sections; headers/maps stay edge-to-edge. */
const SalonPage = ({ children, className }: SalonPageProps) => {
  return <div className={cn("w-full min-w-0 sm:mx-auto sm:max-w-lg", className)}>{children}</div>;
};

export default SalonPage;
