"use client";

import { useState } from "react";
import { useQuery } from "convex/react";
import { BarChart3, TrendingUp, Package, DollarSign, ShoppingCart, Download } from "lucide-react";
import { api } from "@/lib/convex-api";
import { PageHeader } from "@/components/layout/PageHeader";
import { StatsCard } from "@/components/shared/StatsCard";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatCurrency } from "@/lib/utils";
import { exportToCSV } from "@/lib/export";

type Period = "daily" | "weekly" | "monthly";

export default function ReportsPage() {
  const [activeTab, setActiveTab] = useState<"inventory" | "procurement" | "financial">("inventory");
  const [period, setPeriod] = useState<Period>("weekly");

  const inventoryReport = useQuery(api.reports.inventorySummary, { period });
  const procurementReport = useQuery(api.reports.procurementSummary, { period });
  const financialReport = useQuery(api.reports.financialSummary);

  const handleExport = () => {
    if (activeTab === "inventory" && inventoryReport) {
      exportToCSV(inventoryReport.materialUsage, `inventory-report-${period}`);
    } else if (activeTab === "procurement" && procurementReport) {
      exportToCSV([procurementReport.byStatus], `procurement-report-${period}`);
    } else if (activeTab === "financial" && financialReport) {
      exportToCSV([financialReport], "financial-report");
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports"
        description="Analyze inventory, procurement, and financial data"
        actions={
          <Button variant="outline" size="sm" className="gap-2" onClick={handleExport}>
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </Button>
        }
      />

      {/* Tab + period selectors */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex gap-1.5 rounded-lg border border-border p-1 bg-muted/30">
          {(["inventory", "procurement", "financial"] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium capitalize transition-all ${
                activeTab === tab
                  ? "bg-background text-foreground shadow-sm border border-border"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {activeTab !== "financial" && (
          <Select value={period} onValueChange={(v) => setPeriod(v as Period)}>
            <SelectTrigger className="h-9 w-36 text-sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="daily">Daily</SelectItem>
              <SelectItem value="weekly">Weekly</SelectItem>
              <SelectItem value="monthly">Monthly</SelectItem>
            </SelectContent>
          </Select>
        )}
      </div>

      {/* Inventory report */}
      {activeTab === "inventory" && inventoryReport && (
        <div className="space-y-6">
          <div className="grid grid-cols-3 gap-4">
            <StatsCard label="Total issued" value={inventoryReport.totalIssued} icon={TrendingUp} accent="warning" />
            <StatsCard label="Total received" value={inventoryReport.totalReceived} icon={Package} accent="success" />
            <StatsCard label="Transactions" value={inventoryReport.transactions} icon={BarChart3} />
          </div>

          <div className="rounded-xl border border-border bg-card p-5">
            <h2 className="mb-4 text-sm font-semibold">Top materials by usage</h2>
            {inventoryReport.materialUsage.length > 0 ? (
              <div className="space-y-3">
                {inventoryReport.materialUsage.slice(0, 10).map((item, i) => {
                  const maxQty = inventoryReport.materialUsage[0]?.quantity ?? 1;
                  const pct = (item.quantity / maxQty) * 100;
                  return (
                    <div key={i} className="space-y-1">
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-medium">{item.name}</span>
                        <div className="flex items-center gap-4 text-right">
                          <span className="text-muted-foreground">{item.quantity} units</span>
                          <span className="font-medium w-24 text-right">{formatCurrency(item.value)}</span>
                        </div>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                        <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="py-8 text-center text-sm text-muted-foreground">No material usage data for this period</p>
            )}
          </div>
        </div>
      )}

      {/* Procurement report */}
      {activeTab === "procurement" && procurementReport && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatsCard label="Total orders" value={procurementReport.totalOrders} icon={ShoppingCart} />
            <StatsCard label="Total value" value={formatCurrency(procurementReport.totalValue)} icon={DollarSign} />
            <StatsCard label="Pending" value={procurementReport.byStatus.pending} icon={ShoppingCart} accent="warning" />
            <StatsCard label="Delivered" value={procurementReport.byStatus.delivered} icon={ShoppingCart} accent="success" />
          </div>

          <div className="rounded-xl border border-border bg-card p-5">
            <h2 className="mb-4 text-sm font-semibold">Order status breakdown</h2>
            <div className="space-y-3">
              {Object.entries(procurementReport.byStatus).map(([status, count]) => {
                const total = procurementReport.totalOrders || 1;
                const pct = ((count as number) / total) * 100;
                return (
                  <div key={status} className="space-y-1">
                    <div className="flex justify-between text-sm">
                      <span className="capitalize text-muted-foreground">{status.replace("_", " ")}</span>
                      <span className="font-medium">{count as number}</span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                      <div
                        className={`h-full rounded-full transition-all ${
                          status === "delivered" ? "bg-emerald-500" : status === "cancelled" ? "bg-red-500" : "bg-amber-500"
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Financial report */}
      {activeTab === "financial" && financialReport && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatsCard label="Total invoiced" value={formatCurrency(financialReport.totalInvoiced)} icon={DollarSign} />
            <StatsCard label="Total paid" value={formatCurrency(financialReport.totalPaid)} icon={DollarSign} accent="success" />
            <StatsCard label="Pending" value={formatCurrency(financialReport.totalPending)} icon={DollarSign} accent="warning" />
            <StatsCard label="Overdue" value={formatCurrency(financialReport.overdue)} icon={DollarSign} accent="danger" />
          </div>

          <div className="rounded-xl border border-border bg-card p-5">
            <h2 className="mb-4 text-sm font-semibold">Payment collection rate</h2>
            {financialReport.totalInvoiced > 0 ? (
              <div className="space-y-4">
                {[
                  { label: "Paid", value: financialReport.totalPaid, color: "bg-emerald-500" },
                  { label: "Pending", value: financialReport.totalPending, color: "bg-amber-500" },
                  { label: "Overdue", value: financialReport.overdue, color: "bg-red-500" },
                ].map((item) => {
                  const pct = (item.value / financialReport.totalInvoiced) * 100;
                  return (
                    <div key={item.label} className="space-y-1.5">
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">{item.label}</span>
                        <div className="flex gap-3">
                          <span className="text-xs text-muted-foreground">{pct.toFixed(1)}%</span>
                          <span className="font-medium">{formatCurrency(item.value)}</span>
                        </div>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-muted">
                        <div className={`h-full rounded-full transition-all ${item.color}`} style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="py-8 text-center text-sm text-muted-foreground">No financial data available</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
