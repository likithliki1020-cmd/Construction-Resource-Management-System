"use client";

import { useQuery } from "convex/react";
import { Package, ShoppingCart, FolderKanban, AlertTriangle } from "lucide-react";
import { api } from "@/lib/convex-api";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { PageHeader } from "@/components/layout/PageHeader";
import { StatsCard } from "@/components/shared/StatsCard";
import { DataTable } from "@/components/shared/DataTable";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { formatCurrency, formatDateTime } from "@/lib/utils";
import type { Column } from "@/components/shared/DataTable";

export default function DashboardPage() {
  const { user } = useCurrentUser();
  const invStats = useQuery(api.inventory.getStats);
  const orderStats = useQuery(api.orders.getStats);
  const projectStats = useQuery(api.projects.getStats);
  const recentTxns = useQuery(api.transactions.list, { limit: 5 });
  const alerts = useQuery(api.alerts.list, { isResolved: false });

  const txnColumns: Column[] = [
    {
      key: "type",
      header: "Type",
      cell: (r) => (
        <StatusBadge
          status={r.type}
          colorClass={
            r.type === "issue"
              ? "text-amber-600 bg-amber-50 border-amber-200"
              : "text-emerald-600 bg-emerald-50 border-emerald-200"
          }
        />
      ),
    },
    {
      key: "material",
      header: "Material",
      cell: (r) => r.material?.name ?? "—",
    },
    {
      key: "qty",
      header: "Qty",
      cell: (r) => `${r.quantity} ${r.material?.unit ?? ""}`,
    },
    {
      key: "time",
      header: "Time",
      cell: (r) => formatDateTime(r._creationTime),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Good ${new Date().getHours() < 12 ? "morning" : "afternoon"}, ${user?.name?.split(" ")[0] ?? ""}`}
        description="Here's what's happening on site today"
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatsCard
          label="Total Materials"
          value={invStats?.total ?? "—"}
          icon={Package}
        />
        <StatsCard
          label="Critical Stock"
          value={invStats?.critical ?? "—"}
          icon={AlertTriangle}
          accent="danger"
        />
        <StatsCard
          label="Active Orders"
          value={orderStats?.pending ?? "—"}
          icon={ShoppingCart}
          accent="warning"
        />
        <StatsCard
          label="Active Projects"
          value={projectStats?.active ?? "—"}
          icon={FolderKanban}
          accent="success"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-border bg-card p-5">
          <h2 className="mb-4 text-sm font-semibold text-foreground">
            Recent transactions
          </h2>
          {recentTxns && recentTxns.length > 0 ? (
            <DataTable
              data={recentTxns}
              columns={txnColumns}
              pageSize={5}
            />
          ) : (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No recent transactions
            </p>
          )}
        </div>

        <div className="rounded-xl border border-border bg-card p-5">
          <h2 className="mb-4 text-sm font-semibold text-foreground">
            Active alerts
          </h2>
          {alerts && alerts.length > 0 ? (
            <div className="space-y-2">
              {alerts.slice(0, 5).map((alert) => (
                <div
                  key={alert._id}
                  className="flex items-start gap-3 rounded-lg border border-border p-3"
                >
                  <AlertTriangle
                    className={`mt-0.5 h-4 w-4 shrink-0 ${
                      alert.type === "critical_stock"
                        ? "text-red-500"
                        : "text-amber-500"
                    }`}
                  />
                  <div>
                    <p className="text-sm font-medium">{alert.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {alert.message}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No active alerts
            </p>
          )}
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card p-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-foreground">
            Inventory value breakdown
          </h2>
          <span className="text-lg font-semibold text-foreground">
            {invStats ? formatCurrency(invStats.totalValue) : "—"}
          </span>
        </div>
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: "Normal stock", value: invStats?.normal ?? 0, color: "bg-emerald-500" },
            { label: "Low stock", value: invStats?.low ?? 0, color: "bg-amber-500" },
            { label: "Critical stock", value: invStats?.critical ?? 0, color: "bg-red-500" },
          ].map((item) => (
            <div
              key={item.label}
              className="flex items-center gap-2.5 rounded-lg border border-border p-3"
            >
              <div className={`h-2.5 w-2.5 shrink-0 rounded-full ${item.color}`} />
              <div>
                <p className="text-xs text-muted-foreground">{item.label}</p>
                <p className="text-sm font-semibold">{item.value} items</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}