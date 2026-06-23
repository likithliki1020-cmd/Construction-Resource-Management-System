import { AlertTriangle, XCircle, X } from "lucide-react";
import { cn } from "@/lib/utils";

interface AlertBannerProps {
  type: "warning" | "critical";
  title: string;
  message: string;
  onDismiss?: () => void;
  className?: string;
}

export function AlertBanner({ type, title, message, onDismiss, className }: AlertBannerProps) {
  const styles = {
    warning: "border-amber-200 bg-amber-50 text-amber-800",
    critical: "border-red-200 bg-red-50 text-red-800",
  };
  const Icon = type === "critical" ? XCircle : AlertTriangle;

  return (
    <div className={cn("flex items-start gap-3 rounded-xl border p-4", styles[type], className)}>
      <Icon className="mt-0.5 h-4 w-4 shrink-0" />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium">{title}</p>
        <p className="mt-0.5 text-xs opacity-80">{message}</p>
      </div>
      {onDismiss && (
        <button onClick={onDismiss} className="shrink-0 opacity-60 hover:opacity-100 transition-opacity">
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
