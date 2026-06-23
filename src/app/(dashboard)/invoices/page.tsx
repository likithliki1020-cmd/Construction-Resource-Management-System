"use client";

import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import {
  FileText,
  Plus,
  DollarSign,
  Clock,
  CheckCircle,
  AlertTriangle,
} from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/convex-api";
import { Id } from "@/lib/convex-api";
import { PageHeader } from "@/components/layout/PageHeader";
import { DataTable, Column } from "@/components/shared/DataTable";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { StatsCard } from "@/components/shared/StatsCard";
import { EmptyState } from "@/components/shared/EmptyState";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatCurrency, formatDate, getInvoiceStatusColor } from "@/lib/utils";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { canPerform } from "@/lib/permissions";
import { InvoiceStatus } from "@/types";

export default function InvoicesPage() {
  const { role } = useCurrentUser();
  const [statusFilter, setStatusFilter] = useState<InvoiceStatus | "all">("all");
  const [showAdd, setShowAdd] = useState(false);

  const isSupplier = role === "supplier";

  // Get supplier profile for filtering
  const myProfile = useQuery(
    api.suppliers.getMyProfile,
    isSupplier ? {} : "skip"
  );

  const invoices = useQuery(api.invoices.list, {
    status: statusFilter !== "all" ? statusFilter : undefined,
    supplierId: isSupplier ? myProfile?._id : undefined,
  });

  const stats = useQuery(api.invoices.getStats);

  // Get delivered orders for the supplier to invoice
  const deliveredOrders = useQuery(api.orders.list, {
    status: "delivered",
    supplierId: isSupplier ? myProfile?._id : undefined,
  });

  // Get full order detail for auto-fill
  const [selectedOrderId, setSelectedOrderId] = useState<Id<"orders"> | "">("");
  const selectedOrder = useQuery(
    api.orders.getById,
    selectedOrderId ? { id: selectedOrderId as Id<"orders"> } : "skip"
  );

  const [taxPercent, setTaxPercent] = useState(18);
  const [dueDate, setDueDate] = useState("");
  const [notes, setNotes] = useState("");

  const createInvoice = useMutation(api.invoices.create);
  const updateStatus = useMutation(api.invoices.updateStatus);

  // Auto-calculate from selected order
  const baseAmount = selectedOrder?.totalAmount ?? 0;
  const taxAmount = Math.round((baseAmount * taxPercent) / 100);
  const totalAmount = baseAmount + taxAmount;

  const handleOrderSelect = (orderId: Id<"orders">) => {
    setSelectedOrderId(orderId);
  };

  const resetForm = () => {
    setSelectedOrderId("");
    setTaxPercent(18);
    setDueDate("");
    setNotes("");
  };

  const columns: Column<any>[] = [
    {
      key: "number",
      header: "Invoice #",
      cell: (r) => (
        <span className="font-mono text-xs font-medium text-primary">
          {r.invoiceNumber}
        </span>
      ),
    },
    {
      key: "supplier",
      header: "Supplier",
      cell: (r) => r.supplier?.businessName ?? "—",
    },
    {
      key: "order",
      header: "Order #",
      cell: (r) => (
        <span className="font-mono text-xs text-muted-foreground">
          {r.order?.orderNumber}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      cell: (r) => (
        <StatusBadge
          status={r.status}
          colorClass={getInvoiceStatusColor(r.status)}
        />
      ),
    },
    {
      key: "amount",
      header: "Amount",
      cell: (r) => formatCurrency(r.totalAmount),
    },
    {
      key: "due",
      header: "Due date",
      cell: (r) => formatDate(r.dueDate),
    },
    {
      key: "actions",
      header: "",
      cell: (r) =>
        role === "admin" && r.status === "submitted" ? (
          <div className="flex gap-1.5">
            <Button
              size="sm"
              variant="outline"
              className="h-7 text-xs text-emerald-600 border-emerald-200 hover:bg-emerald-50"
              onClick={() =>
                updateStatus({ id: r._id, status: "approved" }).then(() =>
                  toast.success("Invoice approved")
                )
              }
            >
              Approve
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="h-7 text-xs"
              onClick={() =>
                updateStatus({
                  id: r._id,
                  status: "paid",
                  paidDate: new Date().toISOString().split("T")[0],
                }).then(() => toast.success("Marked as paid"))
              }
            >
              Mark paid
            </Button>
          </div>
        ) : role === "admin" && r.status === "approved" ? (
          <Button
            size="sm"
            variant="outline"
            className="h-7 text-xs text-emerald-600 border-emerald-200 hover:bg-emerald-50"
            onClick={() =>
              updateStatus({
                id: r._id,
                status: "paid",
                paidDate: new Date().toISOString().split("T")[0],
              }).then(() => toast.success("Marked as paid"))
            }
          >
            Mark paid
          </Button>
        ) : null,
    },
  ];

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrderId) {
      toast.error("Please select an order");
      return;
    }
    if (!dueDate) {
      toast.error("Please set a due date");
      return;
    }
    try {
      await createInvoice({
        orderId: selectedOrderId as Id<"orders">,
        amount: baseAmount,
        taxAmount: taxAmount,
        dueDate,
        notes: notes || undefined,
      });
      toast.success("Invoice submitted");
      setShowAdd(false);
      resetForm();
    } catch (err: any) {
      toast.error(err.message ?? "Failed to submit invoice");
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Invoices"
        description={
          isSupplier
            ? "Submit and track your invoices"
            : "Review and process supplier invoices"
        }
        actions={
          role && canPerform("createInvoice", role as any) ? (
            <Button
              size="sm"
              className="gap-2"
              onClick={() => setShowAdd(true)}
            >
              <Plus className="h-3.5 w-3.5" />
              Submit invoice
            </Button>
          ) : undefined
        }
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatsCard
          label="Total paid"
          value={stats ? formatCurrency(stats.totalPaid) : "—"}
          icon={DollarSign}
          accent="success"
        />
        <StatsCard
          label="Pending review"
          value={stats?.pending ?? "—"}
          icon={Clock}
          accent="warning"
        />
        <StatsCard
          label="Approved"
          value={stats?.approved ?? "—"}
          icon={CheckCircle}
        />
        <StatsCard
          label="Overdue"
          value={stats?.overdue ?? "—"}
          icon={AlertTriangle}
          accent="danger"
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
              "submitted",
              "under_review",
              "approved",
              "paid",
              "overdue",
              "rejected",
            ] as InvoiceStatus[]
          ).map((s) => (
            <SelectItem key={s} value={s} className="capitalize">
              {s.replace("_", " ")}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {invoices?.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No invoices yet"
          description={
            isSupplier
              ? "Submit an invoice for a delivered order."
              : "Supplier invoices will appear here."
          }
          action={
            isSupplier
              ? { label: "Submit invoice", onClick: () => setShowAdd(true) }
              : undefined
          }
        />
      ) : (
        <DataTable
          data={(invoices ?? []) as any}
          columns={columns}
          searchable
          searchKeys={["invoiceNumber"]}
        />
      )}

      {/* Submit invoice dialog */}
      <Dialog
        open={showAdd}
        onOpenChange={(o) => {
          setShowAdd(o);
          if (!o) resetForm();
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Submit invoice</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4">
            {/* Order selection */}
            <div className="space-y-1.5">
              <Label className="text-xs">Select delivered order</Label>
              <Select
                value={selectedOrderId}
                onValueChange={(v) => handleOrderSelect(v as Id<"orders">)}
              >
                <SelectTrigger className="h-10">
                  <SelectValue placeholder="Select order" />
                </SelectTrigger>
                <SelectContent>
                  {deliveredOrders?.length === 0 ? (
                    <div className="px-3 py-2 text-xs text-muted-foreground">
                      No delivered orders available
                    </div>
                  ) : (
                    deliveredOrders?.map((o) => (
                      <SelectItem key={o._id} value={o._id}>
                        {o.orderNumber} — {formatCurrency(o.totalAmount)}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>

            {/* Auto-filled amounts */}
            {selectedOrder && (
              <div className="rounded-xl border border-border bg-muted/30 p-4 space-y-3">
                <p className="text-xs font-medium text-muted-foreground">
                  Auto-calculated from order
                </p>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Order total</span>
                    <span className="font-medium">
                      {formatCurrency(baseAmount)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Tax %</span>
                    <div className="flex items-center gap-2">
                      <Input
                        type="number"
                        min={0}
                        max={100}
                        value={taxPercent}
                        onChange={(e) => setTaxPercent(+e.target.value)}
                        className="h-7 w-20 text-xs text-right"
                      />
                      <span className="text-xs text-muted-foreground">%</span>
                    </div>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Tax amount</span>
                    <span>{formatCurrency(taxAmount)}</span>
                  </div>
                  <div className="flex justify-between border-t border-border pt-2">
                    <span className="font-semibold">Total payable</span>
                    <span className="font-semibold text-primary">
                      {formatCurrency(totalAmount)}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Due date */}
            <div className="space-y-1.5">
              <Label className="text-xs">Payment due date</Label>
              <Input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                required
                className="h-10"
              />
            </div>

            {/* Notes */}
            <div className="space-y-1.5">
              <Label className="text-xs">Notes (optional)</Label>
              <Input
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Any additional notes..."
                className="h-10"
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setShowAdd(false);
                  resetForm();
                }}
              >
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={!selectedOrderId}>
                Submit invoice
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}