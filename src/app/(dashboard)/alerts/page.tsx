"use client";

import { Bell, CheckCircle, AlertTriangle, XCircle, Package, ShoppingCart } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { useAlerts } from "@/hooks/useAlerts";
import { EmptyState } from "@/components/shared/EmptyState";
import { formatDateTime, cn } from "@/lib/utils";
import { toast } from "sonner";

const ALERT_ICONS: Record<string, React.ElementType> = {
  low_stock: AlertTriangle,
  critical_stock: XCircle,
  order_update: ShoppingCart,
  payment_due: Bell,
  delivery_update: Package,
};

const ALERT_COLORS: Record<string, string> = {
  low_stock: "text-amber-500 bg-amber-50 border-amber-100",
  critical_stock: "text-red-500 bg-red-50 border-red-100",
  order_update: "text-blue-500 bg-blue-50 border-blue-100",
  payment_due: "text-purple-500 bg-purple-50 border-purple-100",
  delivery_update: "text-emerald-500 bg-emerald-50 border-emerald-100",
};

export default function AlertsPage() {
  const { alerts, markRead, resolve, markAllRead } = useAlerts();

  const handleMarkAllRead = async () => {
    await markAllRead();
    toast.success("All alerts marked as read");
  };

  const handleResolve = async (id: any) => {
    await resolve({ id });
    toast.success("Alert resolved");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Alerts"
        description="Stock warnings and system notifications"
        actions={
          alerts && alerts.some((a) => !a.isRead) ? (
            <Button variant="outline" size="sm" onClick={handleMarkAllRead}>
              Mark all as read
            </Button>
          ) : undefined
        }
      />

      {!alerts || alerts.length === 0 ? (
        <EmptyState icon={Bell} title="No active alerts" description="All systems are running normally. Alerts will appear here when action is needed." />
      ) : (
        <div className="space-y-3">
          {alerts.map((alert) => {
            const Icon = ALERT_ICONS[alert.type] ?? Bell;
            const color = ALERT_COLORS[alert.type] ?? "text-gray-500 bg-gray-50 border-gray-100";
            return (
              <div
                key={alert._id}
                className={cn(
                  "flex items-start gap-4 rounded-xl border p-4 transition-opacity",
                  alert.isRead ? "opacity-60" : ""
                )}
              >
                <div className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border", color)}>
                  <Icon className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className={cn("text-sm font-medium", !alert.isRead && "text-foreground")}>{alert.title}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">{alert.message}</p>
                    </div>
                    <p className="shrink-0 text-xs text-muted-foreground">{formatDateTime(alert._creationTime)}</p>
                  </div>
                  <div className="mt-3 flex gap-2">
                    {!alert.isRead && (
                      <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => markRead({ id: alert._id as any })}>
                        Mark as read
                      </Button>
                    )}
                    <Button size="sm" variant="outline" className="h-7 text-xs gap-1.5" onClick={() => handleResolve(alert._id)}>
                      <CheckCircle className="h-3 w-3" />
                      Resolve
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
