"use client";

import { useQuery, useMutation } from "convex/react";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import { ShoppingCart, Package, Truck, Calendar } from "lucide-react";
import { api } from "@/lib/convex-api";
import { Id } from "@/lib/convex-api";
import { PageHeader } from "@/components/layout/PageHeader";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatCurrency, formatDate, getOrderStatusColor } from "@/lib/utils";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { OrderStatus } from "@/types";

export default function OrderDetailPage() {
  const { id } = useParams();
  const { role } = useCurrentUser();
  const order = useQuery(api.orders.getById, { id: id as Id<"orders"> });
  const updateStatus = useMutation(api.orders.updateStatus);

  if (!order) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  const handleStatusChange = async (status: OrderStatus) => {
    try {
      await updateStatus({
        id: order._id,
        status,
        actualDelivery: status === "delivered" ? new Date().toISOString().split("T")[0] : undefined,
      });
      toast.success("Order status updated");
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const canChangeStatus =
    role === "admin" ||
    role === "project_manager" ||
    (role === "supplier" && ["pending", "accepted", "in_transit"].includes(order.status));

  const nextStatuses: Record<string, OrderStatus[]> = {
    admin: ["pending", "accepted", "rejected", "in_transit", "delivered", "cancelled"],
    project_manager: ["cancelled"],
    supplier: ["accepted", "rejected", "in_transit", "delivered"],
  };

  const availableStatuses = role ? (nextStatuses[role] ?? []) : [];

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Order ${order.orderNumber}`}
        description={`Created ${formatDate(order._creationTime)}`}
        actions={
          canChangeStatus ? (
            <Select value={order.status} onValueChange={handleStatusChange}>
              <SelectTrigger className="h-9 w-44 text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {availableStatuses.map((s) => (
                  <SelectItem key={s} value={s} className="capitalize">
                    {s.replace("_", " ")}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : undefined
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Order info */}
        <div className="space-y-4">
          <div className="rounded-xl border border-border bg-card p-5 space-y-3">
            <h2 className="text-sm font-semibold">Order details</h2>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Status</span>
                <StatusBadge status={order.status} colorClass={getOrderStatusColor(order.status)} />
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Total amount</span>
                <span className="font-semibold">{formatCurrency(order.totalAmount)}</span>
              </div>
              {order.expectedDelivery && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Expected delivery</span>
                  <span>{formatDate(order.expectedDelivery)}</span>
                </div>
              )}
              {order.actualDelivery && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Delivered on</span>
                  <span>{formatDate(order.actualDelivery)}</span>
                </div>
              )}
            </div>
          </div>

          <div className="rounded-xl border border-border bg-card p-5 space-y-3">
            <h2 className="text-sm font-semibold flex items-center gap-2">
              <Truck className="h-4 w-4" />
              Supplier
            </h2>
            <div className="text-sm space-y-1">
              <p className="font-medium">{order.supplier?.businessName}</p>
              <p className="text-muted-foreground">{order.supplier?.category}</p>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-card p-5 space-y-3">
            <h2 className="text-sm font-semibold flex items-center gap-2">
              <ShoppingCart className="h-4 w-4" />
              Project
            </h2>
            <div className="text-sm space-y-1">
              <p className="font-medium">{order.project?.name}</p>
              <p className="text-muted-foreground">{order.project?.location}</p>
            </div>
          </div>
        </div>

        {/* Line items */}
        <div className="lg:col-span-2 rounded-xl border border-border bg-card p-5">
          <h2 className="mb-4 text-sm font-semibold flex items-center gap-2">
            <Package className="h-4 w-4" />
            Order items
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="pb-2 text-left text-xs font-medium text-muted-foreground">Material</th>
                  <th className="pb-2 text-right text-xs font-medium text-muted-foreground">Qty</th>
                  <th className="pb-2 text-right text-xs font-medium text-muted-foreground">Unit price</th>
                  <th className="pb-2 text-right text-xs font-medium text-muted-foreground">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {order.items?.map((item: any) => (
                  <tr key={item._id}>
                    <td className="py-3">
                      <p className="font-medium">{item.material?.name ?? "—"}</p>
                      <p className="text-xs text-muted-foreground">{item.material?.sku}</p>
                    </td>
                    <td className="py-3 text-right">{item.quantity} {item.material?.unit}</td>
                    <td className="py-3 text-right text-muted-foreground">{formatCurrency(item.unitPrice)}</td>
                    <td className="py-3 text-right font-medium">{formatCurrency(item.totalPrice)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-border">
                  <td colSpan={3} className="pt-3 text-right text-sm font-medium text-muted-foreground">Total</td>
                  <td className="pt-3 text-right text-base font-semibold">{formatCurrency(order.totalAmount)}</td>
                </tr>
              </tfoot>
            </table>
          </div>

          {order.notes && (
            <div className="mt-4 rounded-lg bg-muted/50 p-3">
              <p className="text-xs font-medium text-muted-foreground mb-1">Notes</p>
              <p className="text-sm">{order.notes}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}