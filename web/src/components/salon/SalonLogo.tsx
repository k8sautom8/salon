import { useInstance } from "@/contexts/InstanceContext";
import { SALON_LOGO_URL } from "@/lib/brand";
import { cn } from "@/lib/utils";

type SalonLogoProps = {
  className?: string;
  imgClassName?: string;
  alt?: string;
};

const SalonLogo = ({ className, imgClassName, alt = "Salon logo" }: SalonLogoProps) => {
  const { generalSetting } = useInstance();
  const logoUrl = generalSetting.customProfile?.logoUrl || SALON_LOGO_URL;

  return (
    <span className={cn("inline-flex shrink-0 items-center justify-center", className)}>
      <img src={logoUrl} alt={alt} className={cn("object-contain", imgClassName)} draggable={false} />
    </span>
  );
};

export default SalonLogo;
