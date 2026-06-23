"use client";

import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { Plus, Package } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/convex-api";
import { PageHeader } from "@/components/layout/PageHeader";
import { DataTable, Column } from "@/components/shared/DataTable";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { StatsCard } from "@/components/shared/StatsCard";
import { EmptyState } from "@/components/shared/EmptyState";
import { ExportButton } from "@/components/shared/ExportButton";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatCurrency, getStockStatusColor } from "@/lib/utils";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { canPerform } from "@/lib/permissions";
import { Material } from "@/types";
import { Id } from "@/lib/convex-api";

export default function InventoryPage() {
  const { role } = useCurrentUser();
  const [stockFilter, setStockFilter] = useState<"all" | "low" | "critical" | "normal">("all");
  const [categoryId, setCategoryId] = useState<string>("all");
  const [showAdd, setShowAdd] = useState(false);

  const materials = useQuery(api.inventory.list, {
    stockFilter,
    categoryId: categoryId !== "all" ? (categoryId as Id<"materialCategories">) : undefined,
  });
  const categories = useQuery(api.inventory.listCategories);
  const stats = useQuery(api.inventory.getStats);
  const createMaterial = useMutation(api.inventory.create);

  const [form, setForm] = useState({
    name: "", sku: "", unit: "", categoryId: "" as Id<"materialCategories">,
    currentStock: 0, minStockLevel: 0, criticalStockLevel: 0, unitPrice: 0,
    location: "", description: "",
  });

  const columns: Column<Material & { _id: string }>[] = [
    { key: "name", header: "Material", cell: (r) => (
      <div>
        <p className="font-medium text-foreground">{r.name}</p>
        <p className="text-xs text-muted-foreground">{r.sku}</p>
      </div>
    )},
    { key: "category", header: "Category", cell: (r) => r.category?.name ?? "—" },
    { key: "stock", header: "Current stock", cell: (r) => (
      <div>
        <p className="font-medium">{r.currentStock} {r.unit}</p>
        <p className="text-xs text-muted-foreground">Min: {r.minStockLevel}</p>
      </div>
    )},
    { key: "status", header: "Status", cell: (r) => (
      <StatusBadge status={r.stockStatus ?? "normal"} colorClass={getStockStatusColor(r.stockStatus ?? "normal")} />
    )},
    { key: "price", header: "Unit price", cell: (r) => formatCurrency(r.unitPrice) },
    { key: "value", header: "Stock value", cell: (r) => formatCurrency(r.currentStock * r.unitPrice) },
    { key: "location", header: "Location", cell: (r) => r.location ?? "—" },
  ];

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createMaterial(form);
      toast.success("Material added");
      setShowAdd(false);
      setForm({ name: "", sku: "", unit: "", categoryId: "" as Id<"materialCategories">, currentStock: 0, minStockLevel: 0, criticalStockLevel: 0, unitPrice: 0, location: "", description: "" });
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Inventory"
        description="Manage materials and track stock levels"
        actions={
          <div className="flex items-center gap-2">
            {materials && <ExportButton data={materials as any} filename="inventory" />}
            {role && canPerform("createMaterial", role as any) && (
              <Button size="sm" onClick={() => setShowAdd(true)} className="gap-2">
                <Plus className="h-3.5 w-3.5" />
                Add material
              </Button>
            )}
          </div>
        }
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatsCard label="Total materials" value={stats?.total ?? "—"} icon={Package} />
        <StatsCard label="Normal" value={stats?.normal ?? "—"} icon={Package} accent="success" />
        <StatsCard label="Low stock" value={stats?.low ?? "—"} icon={Package} accent="warning" />
        <StatsCard label="Critical" value={stats?.critical ?? "—"} icon={Package} accent="danger" />
      </div>

      <div className="flex items-center gap-3">
        <Select value={stockFilter} onValueChange={(v) => setStockFilter(v as typeof stockFilter)}>
          <SelectTrigger className="h-9 w-40 text-sm">
            <SelectValue placeholder="Stock level" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All levels</SelectItem>
            <SelectItem value="normal">Normal</SelectItem>
            <SelectItem value="low">Low stock</SelectItem>
            <SelectItem value="critical">Critical</SelectItem>
          </SelectContent>
        </Select>
        <Select value={categoryId} onValueChange={setCategoryId}>
          <SelectTrigger className="h-9 w-44 text-sm">
            <SelectValue placeholder="Category" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All categories</SelectItem>
            {categories?.map((c) => (
              <SelectItem key={c._id} value={c._id}>{c.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {materials && materials.length === 0 ? (
        <EmptyState icon={Package} title="No materials found" description="Add materials to start tracking inventory." action={role && canPerform("createMaterial", role as any) ? { label: "Add material", onClick: () => setShowAdd(true) } : undefined} />
      ) : (
        <DataTable data={(materials ?? []) as any} columns={columns as any} searchable searchKeys={["name", "sku"]} />
      )}

      <Dialog open={showAdd} onOpenChange={setShowAdd}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Add material</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Name</Label>
                <Input value={form.name} onChange={(e) => setForm(f => ({ ...f, name: e.target.value }))} required className="h-9" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">SKU</Label>
                <Input value={form.sku} onChange={(e) => setForm(f => ({ ...f, sku: e.target.value }))} required className="h-9" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Category</Label>
                <Select value={form.categoryId} onValueChange={(v) => setForm(f => ({ ...f, categoryId: v as Id<"materialCategories"> }))}>
                  <SelectTrigger className="h-9"><SelectValue placeholder="Select" /></SelectTrigger>
                  <SelectContent>
                    {categories?.map((c) => <SelectItem key={c._id} value={c._id}>{c.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Unit</Label>
                <Input value={form.unit} onChange={(e) => setForm(f => ({ ...f, unit: e.target.value }))} placeholder="bags, kg, pcs" required className="h-9" />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Current stock</Label>
                <Input type="number" min={0} value={form.currentStock} onChange={(e) => setForm(f => ({ ...f, currentStock: +e.target.value }))} required className="h-9" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Min level</Label>
                <Input type="number" min={0} value={form.minStockLevel} onChange={(e) => setForm(f => ({ ...f, minStockLevel: +e.target.value }))} required className="h-9" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Critical level</Label>
                <Input type="number" min={0} value={form.criticalStockLevel} onChange={(e) => setForm(f => ({ ...f, criticalStockLevel: +e.target.value }))} required className="h-9" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Unit price (₹)</Label>
                <Input type="number" min={0} value={form.unitPrice} onChange={(e) => setForm(f => ({ ...f, unitPrice: +e.target.value }))} required className="h-9" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Storage location</Label>
                <Input value={form.location} onChange={(e) => setForm(f => ({ ...f, location: e.target.value }))} placeholder="Yard A, Block 2…" className="h-9" />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" size="sm" onClick={() => setShowAdd(false)}>Cancel</Button>
              <Button type="submit" size="sm">Add material</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
