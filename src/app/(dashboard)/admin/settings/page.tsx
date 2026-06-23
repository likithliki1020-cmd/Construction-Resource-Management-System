"use client";

import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { Settings, Plus, Tag } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/convex-api";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function SettingsPage() {
  const [showAddCat, setShowAddCat] = useState(false);
  const [catForm, setCatForm] = useState({ name: "", unit: "", description: "" });

  const categories = useQuery(api.inventory.listCategories);
  const createCategory = useMutation(api.inventory.createCategory);

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createCategory({
        name: catForm.name,
        unit: catForm.unit,
        description: catForm.description || undefined,
      });
      toast.success("Category created");
      setShowAddCat(false);
      setCatForm({ name: "", unit: "", description: "" });
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const systemInfo = [
    { label: "Application", value: "ConStruck v0.1.0" },
    { label: "Backend", value: "Convex" },
    { label: "Authentication", value: "Convex Auth (Password)" },
    { label: "File storage", value: "UploadThing" },
    { label: "Material categories", value: `${categories?.length ?? 0} configured` },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="System settings"
        description="Configure material categories and system preferences"
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Material categories */}
        <div className="rounded-xl border border-border bg-card p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-semibold flex items-center gap-2">
              <Tag className="h-4 w-4" />
              Material categories
            </h2>
            <Button size="sm" variant="outline" className="h-7 gap-1.5 text-xs" onClick={() => setShowAddCat(true)}>
              <Plus className="h-3 w-3" />
              Add
            </Button>
          </div>

          {categories && categories.length > 0 ? (
            <div className="space-y-2">
              {categories.map((cat) => (
                <div key={cat._id} className="flex items-center justify-between rounded-lg border border-border p-3">
                  <div>
                    <p className="text-sm font-medium">{cat.name}</p>
                    {cat.description && (
                      <p className="text-xs text-muted-foreground">{cat.description}</p>
                    )}
                  </div>
                  <span className="text-xs rounded-full border border-border px-2 py-0.5 text-muted-foreground">
                    {cat.unit}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="py-6 text-center text-sm text-muted-foreground">No categories configured yet</p>
          )}
        </div>

        {/* System info */}
        <div className="rounded-xl border border-border bg-card p-5">
          <h2 className="mb-4 text-sm font-semibold flex items-center gap-2">
            <Settings className="h-4 w-4" />
            System information
          </h2>
          <div className="space-y-2">
            {systemInfo.map((item) => (
              <div key={item.label} className="flex items-center justify-between rounded-lg bg-muted/40 px-3 py-2.5 text-sm">
                <span className="text-muted-foreground">{item.label}</span>
                <span className="font-medium">{item.value}</span>
              </div>
            ))}
          </div>

          <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3">
            <p className="text-xs font-medium text-amber-800">Environment</p>
            <p className="mt-0.5 text-xs text-amber-700">
              Configure <code className="font-mono">NEXT_PUBLIC_CONVEX_URL</code> and other keys in <code className="font-mono">.env.local</code> before deploying.
            </p>
          </div>
        </div>
      </div>

      <Dialog open={showAddCat} onOpenChange={setShowAddCat}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Add category</DialogTitle></DialogHeader>
          <form onSubmit={handleCreateCategory} className="space-y-4">
            <div className="space-y-1.5">
              <Label className="text-xs">Category name</Label>
              <Input
                value={catForm.name}
                onChange={(e) => setCatForm(f => ({ ...f, name: e.target.value }))}
                required
                className="h-9"
                placeholder="Cement, Steel, Electrical…"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Default unit</Label>
              <Input
                value={catForm.unit}
                onChange={(e) => setCatForm(f => ({ ...f, unit: e.target.value }))}
                required
                className="h-9"
                placeholder="bags, kg, pcs, m³…"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Description</Label>
              <Input
                value={catForm.description}
                onChange={(e) => setCatForm(f => ({ ...f, description: e.target.value }))}
                className="h-9"
                placeholder="Optional"
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" size="sm" onClick={() => setShowAddCat(false)}>Cancel</Button>
              <Button type="submit" size="sm">Add category</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
