"use client";

import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { Truck, CheckCircle, XCircle, Clock } from "lucide-react";
import { toast } from "sonner";
import Link from "next/link";
import { api } from "@/lib/convex-api";
import { PageHeader } from "@/components/layout/PageHeader";
import { DataTable, Column } from "@/components/shared/DataTable";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { StatsCard } from "@/components/shared/StatsCard";
import { EmptyState } from "@/components/shared/EmptyState";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export default function SuppliersPage() {
  const [statusFilter, setStatusFilter] = useState<"all" | "pending" | "verified" | "rejected">("all");
  const [verifyAction, setVerifyAction] = useState<{ id: string; action: "verified" | "rejected" } | null>(null);

  const suppliers = useQuery(api.suppliers.list, {
    verificationStatus: statusFilter !== "all" ? statusFilter : undefined,
  });
  const verifySupplier = useMutation(api.suppliers.verify);

  const verified = suppliers?.filter(s => s.verificationStatus === "verified").length ?? 0;
  const pending = suppliers?.filter(s => s.verificationStatus === "pending").length ?? 0;

  const columns: Column<any>[] = [
    {
      key: "name",
      header: "Business",
      cell: (r) => (
        <Link href={`/suppliers/${r._id}`} className="group">
          <p className="font-medium text-foreground group-hover:text-primary transition-colors">{r.businessName}</p>
          <p className="text-xs text-muted-foreground">{r.user?.email}</p>
        </Link>
      ),
    },
    { key: "category", header: "Category", cell: (r) => r.category },
    {
      key: "status",
      header: "Verification",
      cell: (r) => (
        <StatusBadge
          status={r.verificationStatus}
          colorClass={
            r.verificationStatus === "verified"
              ? "text-emerald-600 bg-emerald-50 border-emerald-200"
              : r.verificationStatus === "pending"
              ? "text-amber-600 bg-amber-50 border-amber-200"
              : "text-red-600 bg-red-50 border-red-200"
          }
        />
      ),
    },
    { key: "contact", header: "Contact", cell: (r) => r.user?.phone ?? "—" },
    { key: "gst", header: "GST", cell: (r) => r.gstNumber ?? "—" },
    {
      key: "actions",
      header: "Actions",
      cell: (r) =>
        r.verificationStatus === "pending" ? (
          <div className="flex gap-1.5">
            <Button
              size="sm"
              variant="outline"
              className="h-7 gap-1.5 text-xs text-emerald-600 border-emerald-200 hover:bg-emerald-50"
              onClick={() => setVerifyAction({ id: r._id, action: "verified" })}
            >
              <CheckCircle className="h-3 w-3" />
              Approve
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="h-7 gap-1.5 text-xs text-red-600 border-red-200 hover:bg-red-50"
              onClick={() => setVerifyAction({ id: r._id, action: "rejected" })}
            >
              <XCircle className="h-3 w-3" />
              Reject
            </Button>
          </div>
        ) : (
          <Button size="sm" variant="ghost" className="h-7 text-xs" asChild>
            <Link href={`/suppliers/${r._id}`}>View</Link>
          </Button>
        ),
    },
  ];

  const handleVerify = async () => {
    if (!verifyAction) return;
    await verifySupplier({ id: verifyAction.id as any, status: verifyAction.action });
    toast.success(`Supplier ${verifyAction.action}`);
    setVerifyAction(null);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Suppliers"
        description="Manage vendor profiles and verification status"
      />

      <div className="grid grid-cols-3 gap-4">
        <StatsCard label="Total suppliers" value={suppliers?.length ?? "—"} icon={Truck} />
        <StatsCard label="Verified" value={verified} icon={CheckCircle} accent="success" />
        <StatsCard label="Pending review" value={pending} icon={Clock} accent="warning" />
      </div>

      <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as typeof statusFilter)}>
        <SelectTrigger className="h-9 w-44 text-sm">
          <SelectValue placeholder="Filter by status" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All suppliers</SelectItem>
          <SelectItem value="pending">Pending review</SelectItem>
          <SelectItem value="verified">Verified</SelectItem>
          <SelectItem value="rejected">Rejected</SelectItem>
        </SelectContent>
      </Select>

      {suppliers?.length === 0 ? (
        <EmptyState icon={Truck} title="No suppliers found" description="Suppliers will appear here after they register." />
      ) : (
        <DataTable
          data={(suppliers ?? []) as any}
          columns={columns}
          searchable
          searchKeys={["businessName"] as any}
        />
      )}

      <ConfirmDialog
        open={!!verifyAction}
        onOpenChange={(o) => !o && setVerifyAction(null)}
        title={verifyAction?.action === "verified" ? "Approve supplier" : "Reject supplier"}
        description={
          verifyAction?.action === "verified"
            ? "This supplier will be approved and can start receiving orders."
            : "This supplier will be rejected and cannot receive orders."
        }
        onConfirm={handleVerify}
        confirmLabel={verifyAction?.action === "verified" ? "Approve" : "Reject"}
        variant={verifyAction?.action === "rejected" ? "destructive" : "default"}
      />
    </div>
  );
}
