"use client";

import { useState } from "react";
import { useQuery } from "convex/react";
import { ShoppingCart, Plus } from "lucide-react";
import Link from "next/link";
import { api } from "@/lib/convex-api";
import { PageHeader } from "@/components/layout/PageHeader";
import { DataTable, Column } from "@/components/shared/DataTable";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { StatsCard } from "@/components/shared/StatsCard";
import { EmptyState } from "@/components/shared/EmptyState";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatCurrency, formatDate, getOrderStatusColor } from "@/lib/utils";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { canPerform } from "@/lib/permissions";
import { OrderStatus } from "@/types";

export default function OrdersPage() {
  const { role } = useCurrentUser();
  const [statusFilter, setStatusFilter] = useState<OrderStatus | "all">("all");

  const isSupplier = role === "supplier";

  // Get supplier's own profile first
  const myProfile = useQuery(
    api.suppliers.getMyProfile,
    isSupplier ? {} : "skip"
  );

  // Wait for supplier profile to load before firing orders query
  const supplierId = isSupplier ? myProfile?._id : undefined;
  const shouldSkipOrders = isSupplier && myProfile === undefined;

  const orders = useQuery(
    api.orders.list,
    shouldSkipOrders
      ? "skip"
      : {
        status: statusFilter !== "all" ? statusFilter : undefined,
        supplierId: supplierId,
      }
  );

  // Compute stats from the loaded orders instead of global stats
  const computedStats = {
    total: orders?.length ?? 0,
    pending: orders?.filter((o) => o.status === "pending").length ?? 0,
    accepted: orders?.filter((o) => o.status === "accepted").length ?? 0,
    totalValue: orders?.reduce((a, o) => a + o.totalAmount, 0) ?? 0,
  };

  const columns: Column<any>[] = [
    {
      key: "number",
      header: "Order #",
      cell: (r) => (
        <Link
          href={`/orders/${r._id}`}
          className="font-mono text-xs font-medium text-primary hover:underline"
        >
          {r.orderNumber}
        </Link>
      ),
    },
    {
      key: "supplier",
      header: "Supplier",
      cell: (r) => r.supplier?.businessName ?? "—",
    },
    {
      key: "project",
      header: "Project",
      cell: (r) => r.project?.name ?? "—",
    },
    {
      key: "status",
      header: "Status",
      cell: (r) => (
        <StatusBadge status={r.status} colorClass={getOrderStatusColor(r.status)} />
      ),
    },
    {
      key: "amount",
      header: "Amount",
      cell: (r) => formatCurrency(r.totalAmount),
    },
    {
      key: "delivery",
      header: "Expected delivery",
      cell: (r) => (r.expectedDelivery ? formatDate(r.expectedDelivery) : "—"),
    },
    {
      key: "created",
      header: "Created",
      cell: (r) => formatDate(r._creationTime),
    },
  ];

  // Supplier hasn't set up profile yet
  if (isSupplier && myProfile === null) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Orders"
          description="Orders assigned to your business"
        />
        <EmptyState
          icon={ShoppingCart}
          title="Complete your supplier profile"
          description="Set up your business profile before you can receive orders."
          action={{
            label: "Complete profile",
            onClick: () => (window.location.href = "/suppliers/setup"),
          }}
        />
      </div>
    );
  }

  // Still loading profile
  if (isSupplier && myProfile === undefined) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Orders"
        description={
          isSupplier
            ? "Orders assigned to your business"
            : "Manage purchase orders and track deliveries"
        }
        actions={
          role && canPerform("createOrder", role as any) ? (
            <Button size="sm" className="gap-2" asChild>
              <Link href="/orders/new">
                <Plus className="h-3.5 w-3.5" />
                New order
              </Link>
            </Button>
          ) : undefined
        }
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatsCard
          label="Total orders"
          value={orders === undefined ? "—" : computedStats.total}
          icon={ShoppingCart}
        />
        <StatsCard
          label="Pending"
          value={orders === undefined ? "—" : computedStats.pending}
          icon={ShoppingCart}
          accent="warning"
        />
        <StatsCard
          label="Accepted"
          value={orders === undefined ? "—" : computedStats.accepted}
          icon={ShoppingCart}
          accent="success"
        />
        <StatsCard
          label="Total value"
          value={
            orders === undefined ? "—" : formatCurrency(computedStats.totalValue)
          }
          icon={ShoppingCart}
        />
      </div>

      <Select
        value={statusFilter}
        onValueChange={(v) => setStatusFilter(v as typeof statusFilter)}
      >
        <SelectTrigger className="h-9 w-44 text-sm">
          <SelectValue placeholder="Filter by status" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All statuses</SelectItem>
          {(
            [
              "pending",
              "accepted",
              "rejected",
              "in_transit",
              "delivered",
              "cancelled",
            ] as OrderStatus[]
          ).map((s) => (
            <SelectItem key={s} value={s} className="capitalize">
              {s.replace("_", " ")}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {orders === undefined ? (
        <div className="flex h-32 items-center justify-center">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        </div>
      ) : orders.length === 0 ? (
        <EmptyState
          icon={ShoppingCart}
          title="No orders found"
          description={
            isSupplier
              ? "Orders assigned to you will appear here."
              : "Create a purchase order to get started."
          }
        />
      ) : (
        <DataTable
          data={orders as any}
          columns={columns}
          searchable
          searchKeys={["orderNumber"]}
        />
      )}
    </div>
  );
}