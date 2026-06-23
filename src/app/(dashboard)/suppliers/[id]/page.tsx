"use client";

import { useQuery } from "convex/react";
import { useParams } from "next/navigation";
import { Truck, Mail, Phone, MapPin, FileText, Star } from "lucide-react";
import { api } from "@/lib/convex-api";
import { Id } from "@/lib/convex-api";
import { PageHeader } from "@/components/layout/PageHeader";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { DataTable, Column } from "@/components/shared/DataTable";
import { formatCurrency, getOrderStatusColor, getInvoiceStatusColor, formatDate } from "@/lib/utils";

export default function SupplierDetailPage() {
  const { id } = useParams();
  const supplier = useQuery(api.suppliers.getById, { id: id as Id<"suppliers"> });
  const orders = useQuery(api.orders.list, { supplierId: id as Id<"suppliers"> });
  const invoices = useQuery(api.invoices.list, { supplierId: id as Id<"suppliers"> });

  if (!supplier) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  const orderColumns: Column<any>[] = [
    { key: "number", header: "Order #", cell: (r) => <span className="font-mono text-xs text-primary">{r.orderNumber}</span> },
    { key: "status", header: "Status", cell: (r) => <StatusBadge status={r.status} colorClass={getOrderStatusColor(r.status)} /> },
    { key: "amount", header: "Amount", cell: (r) => formatCurrency(r.totalAmount) },
    { key: "date", header: "Date", cell: (r) => formatDate(r._creationTime) },
  ];

  const invoiceColumns: Column<any>[] = [
    { key: "number", header: "Invoice #", cell: (r) => <span className="font-mono text-xs text-primary">{r.invoiceNumber}</span> },
    { key: "status", header: "Status", cell: (r) => <StatusBadge status={r.status} colorClass={getInvoiceStatusColor(r.status)} /> },
    { key: "amount", header: "Amount", cell: (r) => formatCurrency(r.totalAmount) },
    { key: "due", header: "Due date", cell: (r) => formatDate(r.dueDate) },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={supplier.businessName}
        description={`Supplier profile — ${supplier.category}`}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Profile card */}
        <div className="rounded-xl border border-border bg-card p-5 space-y-4">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
              <Truck className="h-6 w-6 text-primary" />
            </div>
            <div>
              <p className="font-semibold">{supplier.businessName}</p>
              <StatusBadge
                status={supplier.verificationStatus}
                colorClass={
                  supplier.verificationStatus === "verified"
                    ? "text-emerald-600 bg-emerald-50 border-emerald-200"
                    : supplier.verificationStatus === "pending"
                    ? "text-amber-600 bg-amber-50 border-amber-200"
                    : "text-red-600 bg-red-50 border-red-200"
                }
              />
            </div>
          </div>

          <div className="space-y-2 text-sm">
            {supplier.user?.email && (
              <div className="flex items-center gap-2 text-muted-foreground">
                <Mail className="h-3.5 w-3.5 shrink-0" />
                {supplier.user.email}
              </div>
            )}
            {supplier.user?.phone && (
              <div className="flex items-center gap-2 text-muted-foreground">
                <Phone className="h-3.5 w-3.5 shrink-0" />
                {supplier.user.phone}
              </div>
            )}
            {supplier.address && (
              <div className="flex items-center gap-2 text-muted-foreground">
                <MapPin className="h-3.5 w-3.5 shrink-0" />
                {supplier.address}
              </div>
            )}
            {supplier.gstNumber && (
              <div className="flex items-center gap-2 text-muted-foreground">
                <FileText className="h-3.5 w-3.5 shrink-0" />
                GST: {supplier.gstNumber}
              </div>
            )}
            {supplier.rating && (
              <div className="flex items-center gap-2 text-muted-foreground">
                <Star className="h-3.5 w-3.5 shrink-0" />
                Rating: {supplier.rating}/5
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2 pt-2">
            <div className="rounded-lg border border-border p-3 text-center">
              <p className="text-lg font-semibold">{orders?.length ?? 0}</p>
              <p className="text-xs text-muted-foreground">Total orders</p>
            </div>
            <div className="rounded-lg border border-border p-3 text-center">
              <p className="text-lg font-semibold">{invoices?.length ?? 0}</p>
              <p className="text-xs text-muted-foreground">Invoices</p>
            </div>
          </div>
        </div>

        {/* Orders + invoices */}
        <div className="space-y-6 lg:col-span-2">
          <div className="rounded-xl border border-border bg-card p-5">
            <h2 className="mb-4 text-sm font-semibold">Orders</h2>
            <DataTable data={(orders ?? []) as any} columns={orderColumns} pageSize={5} />
          </div>
          <div className="rounded-xl border border-border bg-card p-5">
            <h2 className="mb-4 text-sm font-semibold">Invoices</h2>
            <DataTable data={(invoices ?? []) as any} columns={invoiceColumns} pageSize={5} />
          </div>
        </div>
      </div>
    </div>
  );
}