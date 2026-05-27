import type { ReactNode } from "react";
import SalonLogo from "@/components/salon/SalonLogo";
import { salonInset } from "@/components/salon/SalonPage";
import { cn } from "@/lib/utils";

type SalonPageHeroProps = {
  title: string;
  subtitle?: string;
  children?: ReactNode;
  className?: string;
  centered?: boolean;
};

const SalonPageHero = ({ title, subtitle, children, className, centered = false }: SalonPageHeroProps) => (
  <div
    className={cn(
      "rounded-b-[1.875rem] bg-gradient-to-br from-[#721c80] to-[#c467a9] pb-6 pt-8 text-white",
      salonInset,
      centered && "text-center",
      className,
    )}
  >
    <SalonLogo
      className={cn("mb-4", centered && "mx-auto")}
      imgClassName="size-14 rounded-xl bg-white p-1.5 shadow-md ring-2 ring-white/30"
    />
    <h1 className="text-xl font-medium tracking-wide">{title}</h1>
    {subtitle ? <p className="mt-1 text-sm text-white/85">{subtitle}</p> : null}
    {children}
  </div>
);

export default SalonPageHero;
