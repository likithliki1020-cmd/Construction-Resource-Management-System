"use client";

import { useState, useEffect } from "react";
import { useMutation, useQuery } from "convex/react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Plus, Trash2, ShoppingCart } from "lucide-react";
import { api } from "@/lib/convex-api";
import { Id } from "@/lib/convex-api";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatCurrency } from "@/lib/utils";
import { useCurrentUser } from "@/hooks/useCurrentUser";

interface LineItem {
  materialId: Id<"materials"> | "";
  quantity: number;
  unitPrice: number;
}

export default function NewOrderPage() {
  const router = useRouter();
  const { role } = useCurrentUser();

  useEffect(() => {
    if (role && !["admin", "project_manager"].includes(role)) {
      toast.error("Only Project Managers can create orders");
      router.replace("/orders");
    }
  }, [role, router]);

  const projects = useQuery(api.projects.list, {});
  const suppliers = useQuery(api.suppliers.list, { verificationStatus: "verified" });
  const materials = useQuery(api.inventory.list, {});
  const createOrder = useMutation(api.orders.create);

  const [projectId, setProjectId] = useState<Id<"projects"> | "">("");
  const [supplierId, setSupplierId] = useState<Id<"suppliers"> | "">("");
  const [expectedDelivery, setExpectedDelivery] = useState("");
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState<LineItem[]>([
    { materialId: "", quantity: 1, unitPrice: 0 },
  ]);
  const [loading, setLoading] = useState(false);

  const addItem = () => {
    setItems((prev) => [...prev, { materialId: "", quantity: 1, unitPrice: 0 }]);
  };

  const removeItem = (index: number) => {
    setItems((prev) => prev.filter((_, i) => i !== index));
  };

  const updateItem = (index: number, updates: Partial<LineItem>) => {
    setItems((prev) =>
      prev.map((item, i) => (i === index ? { ...item, ...updates } : item))
    );
  };

  const handleMaterialChange = (index: number, materialId: Id<"materials">) => {
    const material = materials?.find((m) => m._id === materialId);
    updateItem(index, {
      materialId,
      unitPrice: material?.unitPrice ?? 0,
    });
  };

  const total = items.reduce((acc, item) => acc + item.quantity * item.unitPrice, 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!projectId || !supplierId) {
      toast.error("Please select a project and supplier");
      return;
    }

    const validItems = items.filter((i) => i.materialId && i.quantity > 0);
    if (validItems.length === 0) {
      toast.error("Add at least one material item");
      return;
    }

    setLoading(true);
    try {
      const orderId = await createOrder({
        projectId,
        supplierId,
        expectedDelivery: expectedDelivery || undefined,
        notes: notes || undefined,
        items: validItems.map((i) => ({
          materialId: i.materialId as Id<"materials">,
          quantity: i.quantity,
          unitPrice: i.unitPrice,
        })),
      });
      toast.success("Order created");
      router.push(`/orders/${orderId}`);
    } catch (err: any) {
      toast.error(err.message ?? "Failed to create order");
    } finally {
      setLoading(false);
    }
  };

  if (role && !["admin", "project_manager"].includes(role)) {
    return null;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="New purchase order"
        description="Create a new material order for a project"
      />

      <form onSubmit={handleSubmit} className="space-y-6 max-w-3xl">
        <div className="rounded-xl border border-border bg-card p-5 space-y-4">
          <h2 className="text-sm font-semibold">Order details</h2>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs">Project</Label>
              <Select
                value={projectId}
                onValueChange={(v) => setProjectId(v as Id<"projects">)}
              >
                <SelectTrigger className="h-10">
                  <SelectValue placeholder="Select project" />
                </SelectTrigger>
                <SelectContent>
                  {projects?.map((p) => (
                    <SelectItem key={p._id} value={p._id}>
                      {p.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Supplier</Label>
              <Select
                value={supplierId}
                onValueChange={(v) => setSupplierId(v as Id<"suppliers">)}
              >
                <SelectTrigger className="h-10">
                  <SelectValue placeholder="Select supplier" />
                </SelectTrigger>
                <SelectContent>
                  {suppliers?.map((s) => (
                    <SelectItem key={s._id} value={s._id}>
                      {s.businessName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {suppliers?.length === 0 && (
                <p className="text-xs text-amber-600">No verified suppliers yet</p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Expected delivery</Label>
              <Input
                type="date"
                value={expectedDelivery}
                onChange={(e) => setExpectedDelivery(e.target.value)}
                className="h-10"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Notes</Label>
              <Input
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Optional"
                className="h-10"
              />
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">Order items</h2>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={addItem}
              className="gap-1.5 h-8 text-xs"
            >
              <Plus className="h-3 w-3" />
              Add item
            </Button>
          </div>

          <div className="space-y-3">
            {items.map((item, index) => (
              <div key={index} className="grid grid-cols-12 gap-2 items-end">
                <div className="col-span-5 space-y-1.5">
                  <Label className="text-xs">Material</Label>
                  <Select
                    value={item.materialId}
                    onValueChange={(v) =>
                      handleMaterialChange(index, v as Id<"materials">)
                    }
                  >
                    <SelectTrigger className="h-9">
                      <SelectValue placeholder="Select material" />
                    </SelectTrigger>
                    <SelectContent>
                      {materials?.map((m) => (
                        <SelectItem key={m._id} value={m._id}>
                          {m.name} ({m.unit})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="col-span-2 space-y-1.5">
                  <Label className="text-xs">Quantity</Label>
                  <Input
                    type="number"
                    min={1}
                    value={item.quantity}
                    onChange={(e) =>
                      updateItem(index, { quantity: +e.target.value })
                    }
                    className="h-9"
                  />
                </div>
                <div className="col-span-3 space-y-1.5">
                  <Label className="text-xs">Unit price (₹)</Label>
                  <Input
                    type="number"
                    min={0}
                    value={item.unitPrice}
                    onChange={(e) =>
                      updateItem(index, { unitPrice: +e.target.value })
                    }
                    className="h-9"
                  />
                </div>
                <div className="col-span-1 text-right text-sm font-medium pb-2">
                  {formatCurrency(item.quantity * item.unitPrice)}
                </div>
                <div className="col-span-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-9 w-9 text-destructive"
                    onClick={() => removeItem(index)}
                    disabled={items.length === 1}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-end border-t border-border pt-4">
            <div className="text-right">
              <p className="text-xs text-muted-foreground">Total amount</p>
              <p className="text-xl font-semibold">{formatCurrency(total)}</p>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={() => router.back()}>
            Cancel
          </Button>
          <Button type="submit" disabled={loading} className="gap-2">
            <ShoppingCart className="h-4 w-4" />
            {loading ? "Creating..." : "Create order"}
          </Button>
        </div>
      </form>
    </div>
  );
}