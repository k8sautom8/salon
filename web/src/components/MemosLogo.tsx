import SalonLogo from "@/components/salon/SalonLogo";
import { useInstance } from "@/contexts/InstanceContext";
import { SALON_BRAND_TITLE } from "@/lib/brand";
import { cn } from "@/lib/utils";

interface Props {
  className?: string;
  collapsed?: boolean;
}

function MemosLogo(props: Props) {
  const { collapsed } = props;
  const { generalSetting: instanceGeneralSetting } = useInstance();
  const title = instanceGeneralSetting.customProfile?.title || SALON_BRAND_TITLE;

  return (
    <div className={cn("relative w-full h-auto shrink-0", props.className)}>
      <div className={cn("w-auto flex flex-row justify-start items-center text-foreground", collapsed ? "px-1" : "px-3")}>
        <SalonLogo imgClassName={cn("rounded-md bg-background", collapsed ? "size-8" : "size-9")} />
        {!collapsed && <span className="ml-2 text-lg font-medium text-foreground shrink truncate">{title}</span>}
      </div>
    </div>
  );
}

export default MemosLogo;
