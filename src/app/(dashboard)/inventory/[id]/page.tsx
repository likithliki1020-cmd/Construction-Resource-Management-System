"use client";

import { useQuery } from "convex/react";
import { useParams } from "next/navigation";
import { Package, TrendingDown, TrendingUp, ArrowLeft } from "lucide-react";
import Link from "next/link";
import { api } from "@/lib/convex-api";
import { Id } from "@/lib/convex-api";
import { PageHeader } from "@/components/layout/PageHeader";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { DataTable, Column } from "@/components/shared/DataTable";
import { Button } from "@/components/ui/button";
import { formatCurrency, formatDateTime, getStockStatusColor } from "@/lib/utils";

export default function MaterialDetailPage() {
  const { id } = useParams();
  const material = useQuery(api.inventory.getById, { id: id as Id<"materials"> });
  const transactions = useQuery(api.transactions.list, { materialId: id as Id<"materials"> });

  if (!material) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  const stockStatus =
    material.currentStock <= material.criticalStockLevel
      ? "critical"
      : material.currentStock <= material.minStockLevel
      ? "low"
      : "normal";

  const stockPct = Math.min(100, (material.currentStock / (material.minStockLevel * 2)) * 100);

  const txnColumns: Column<any>[] = [
    {
      key: "type",
      header: "Type",
      cell: (r) => (
        <div className="flex items-center gap-1.5">
          {r.type === "issue"
            ? <TrendingDown className="h-3.5 w-3.5 text-amber-500" />
            : <TrendingUp className="h-3.5 w-3.5 text-emerald-500" />}
          <StatusBadge
            status={r.type}
            colorClass={r.type === "issue" ? "text-amber-600 bg-amber-50 border-amber-200" : "text-emerald-600 bg-emerald-50 border-emerald-200"}
          />
        </div>
      ),
    },
    { key: "qty", header: "Quantity", cell: (r) => `${r.quantity} ${material.unit}` },
    { key: "prev", header: "Previous stock", cell: (r) => `${r.previousStock} ${material.unit}` },
    { key: "new", header: "New stock", cell: (r) => `${r.newStock} ${material.unit}` },
    { key: "project", header: "Project", cell: (r) => r.project?.name ?? "—" },
    { key: "by", header: "By", cell: (r) => r.performedByUser?.name ?? "—" },
    { key: "time", header: "Time", cell: (r) => formatDateTime(r._creationTime) },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="sm" asChild className="h-8 gap-1.5 text-xs">
          <Link href="/inventory"><ArrowLeft className="h-3.5 w-3.5" />Back</Link>
        </Button>
      </div>

      <PageHeader
        title={material.name}
        description={`SKU: ${material.sku} · ${material.category?.name}`}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left: info */}
        <div className="space-y-4">
          <div className="rounded-xl border border-border bg-card p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
                <Package className="h-5 w-5 text-primary" />
              </div>
              <StatusBadge status={stockStatus} colorClass={getStockStatusColor(stockStatus)} />
            </div>

            <div>
              <p className="text-3xl font-bold tracking-tight">{material.currentStock}</p>
              <p className="text-sm text-muted-foreground">{material.unit} in stock</p>
            </div>

            {/* Stock bar */}
            <div>
              <div className="mb-1.5 flex justify-between text-xs text-muted-foreground">
                <span>0</span>
                <span>Min: {material.minStockLevel}</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-muted">
                <div
                  className={`h-full rounded-full transition-all ${
                    stockStatus === "critical" ? "bg-red-500" : stockStatus === "low" ? "bg-amber-500" : "bg-emerald-500"
                  }`}
                  style={{ width: `${stockPct}%` }}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-2 text-sm">
              <div className="rounded-lg bg-muted/50 p-2.5">
                <p className="text-xs text-muted-foreground">Unit price</p>
                <p className="font-semibold">{formatCurrency(material.unitPrice)}</p>
              </div>
              <div className="rounded-lg bg-muted/50 p-2.5">
                <p className="text-xs text-muted-foreground">Stock value</p>
                <p className="font-semibold">{formatCurrency(material.currentStock * material.unitPrice)}</p>
              </div>
              <div className="rounded-lg bg-muted/50 p-2.5">
                <p className="text-xs text-muted-foreground">Min level</p>
                <p className="font-semibold">{material.minStockLevel} {material.unit}</p>
              </div>
              <div className="rounded-lg bg-muted/50 p-2.5">
                <p className="text-xs text-muted-foreground">Critical level</p>
                <p className="font-semibold">{material.criticalStockLevel} {material.unit}</p>
              </div>
            </div>

            {material.location && (
              <div className="rounded-lg bg-muted/50 p-2.5 text-sm">
                <p className="text-xs text-muted-foreground">Storage location</p>
                <p className="font-medium">{material.location}</p>
              </div>
            )}
          </div>
        </div>

        {/* Right: transaction history */}
        <div className="lg:col-span-2 rounded-xl border border-border bg-card p-5">
          <h2 className="mb-4 text-sm font-semibold">Transaction history</h2>
          <DataTable
            data={(transactions ?? []) as any}
            columns={txnColumns}
            emptyMessage="No transactions recorded for this material"
          />
        </div>
      </div>
    </div>
  );
}