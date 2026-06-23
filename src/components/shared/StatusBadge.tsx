import { cn } from "@/lib/utils";
import { formatLabel } from "@/lib/utils";

interface StatusBadgeProps {
  status: string;
  colorClass: string;
  className?: string;
}

export function StatusBadge({ status, colorClass, className }: StatusBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium",
        colorClass,
        className
      )}
    >
      {formatLabel(status)}
    </span>
  );
}
