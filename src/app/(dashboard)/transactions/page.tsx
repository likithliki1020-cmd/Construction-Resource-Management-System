"use client";

import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { ArrowLeftRight, ArrowDown, ArrowUp } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/convex-api";
import { PageHeader } from "@/components/layout/PageHeader";
import { DataTable, Column } from "@/components/shared/DataTable";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatDateTime } from "@/lib/utils";
import { Id } from "@/lib/convex-api";

export default function TransactionsPage() {
  const [typeFilter, setTypeFilter] = useState<"issue" | "receive" | "adjustment" | "all">("all");
  const [showDialog, setShowDialog] = useState<"issue" | "receive" | null>(null);

  const transactions = useQuery(api.transactions.list, {
    type: typeFilter !== "all" ? typeFilter : undefined,
  });
  const materials = useQuery(api.inventory.list, {});
  const projects = useQuery(api.projects.list, {});
  const issue = useMutation(api.transactions.issue);
  const receive = useMutation(api.transactions.receive);

  const [form, setForm] = useState({
    materialId: "" as Id<"materials">,
    quantity: 1,
    projectId: "" as Id<"projects"> | "",
    reason: "",
    notes: "",
  });

  const columns: Column<any>[] = [
    { key: "type", header: "Type", cell: (r) => (
      <div className="flex items-center gap-1.5">
        {r.type === "issue" ? <ArrowUp className="h-3.5 w-3.5 text-amber-500" /> : <ArrowDown className="h-3.5 w-3.5 text-emerald-500" />}
        <StatusBadge status={r.type} colorClass={r.type === "issue" ? "text-amber-600 bg-amber-50 border-amber-200" : r.type === "receive" ? "text-emerald-600 bg-emerald-50 border-emerald-200" : "text-blue-600 bg-blue-50 border-blue-200"} />
      </div>
    )},
    { key: "material", header: "Material", cell: (r) => r.material?.name ?? "—" },
    { key: "qty", header: "Quantity", cell: (r) => `${r.quantity} ${r.material?.unit ?? ""}` },
    { key: "stock", header: "Stock after", cell: (r) => `${r.newStock} ${r.material?.unit ?? ""}` },
    { key: "project", header: "Project", cell: (r) => r.project?.name ?? "—" },
    { key: "by", header: "Performed by", cell: (r) => r.performedByUser?.name ?? "—" },
    { key: "time", header: "Time", cell: (r) => formatDateTime(r._creationTime) },
  ];

  const handleIssue = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await issue({ ...form, projectId: form.projectId || undefined });
      toast.success("Material issued");
      setShowDialog(null);
    } catch (err: any) { toast.error(err.message); }
  };

  const handleReceive = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await receive({ materialId: form.materialId, quantity: form.quantity, notes: form.notes });
      toast.success("Material received");
      setShowDialog(null);
    } catch (err: any) { toast.error(err.message); }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Transactions"
        description="Issue and receive construction materials"
        actions={
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={() => setShowDialog("receive")} className="gap-2">
              <ArrowDown className="h-3.5 w-3.5" />
              Receive
            </Button>
            <Button size="sm" onClick={() => setShowDialog("issue")} className="gap-2">
              <ArrowUp className="h-3.5 w-3.5" />
              Issue
            </Button>
          </div>
        }
      />

      <div className="flex gap-2">
        {(["all", "issue", "receive", "adjustment"] as const).map((t) => (
          <Button key={t} size="sm" variant={typeFilter === t ? "default" : "outline"} onClick={() => setTypeFilter(t)} className="capitalize h-8 text-xs">
            {t === "all" ? "All types" : t}
          </Button>
        ))}
      </div>

      <DataTable data={(transactions ?? []) as any} columns={columns} />

      {(showDialog === "issue" || showDialog === "receive") && (
        <Dialog open onOpenChange={() => setShowDialog(null)}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>{showDialog === "issue" ? "Issue material" : "Receive material"}</DialogTitle>
            </DialogHeader>
            <form onSubmit={showDialog === "issue" ? handleIssue : handleReceive} className="space-y-4">
              <div className="space-y-1.5">
                <Label className="text-xs">Material</Label>
                <Select value={form.materialId} onValueChange={(v) => setForm(f => ({ ...f, materialId: v as Id<"materials"> }))}>
                  <SelectTrigger className="h-9"><SelectValue placeholder="Select material" /></SelectTrigger>
                  <SelectContent>
                    {materials?.map((m) => <SelectItem key={m._id} value={m._id}>{m.name} ({m.currentStock} {m.unit})</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Quantity</Label>
                <Input type="number" min={1} value={form.quantity} onChange={(e) => setForm(f => ({ ...f, quantity: +e.target.value }))} required className="h-9" />
              </div>
              {showDialog === "issue" && (
                <div className="space-y-1.5">
                  <Label className="text-xs">Project (optional)</Label>
                  <Select value={form.projectId} onValueChange={(v) => setForm(f => ({ ...f, projectId: v as Id<"projects"> }))}>
                    <SelectTrigger className="h-9"><SelectValue placeholder="Select project" /></SelectTrigger>
                    <SelectContent>
                      {projects?.map((p) => <SelectItem key={p._id} value={p._id}>{p.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              )}
              <div className="space-y-1.5">
                <Label className="text-xs">Notes</Label>
                <Input value={form.notes} onChange={(e) => setForm(f => ({ ...f, notes: e.target.value }))} placeholder="Optional notes…" className="h-9" />
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" size="sm" onClick={() => setShowDialog(null)}>Cancel</Button>
                <Button type="submit" size="sm">{showDialog === "issue" ? "Issue" : "Receive"}</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
