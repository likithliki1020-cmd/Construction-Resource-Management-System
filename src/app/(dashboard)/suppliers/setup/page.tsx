"use client";

import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Truck } from "lucide-react";
import { api } from "@/lib/convex-api";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export default function SupplierSetupPage() {
  const router = useRouter();
  const existingProfile = useQuery(api.suppliers.getMyProfile);
  const createSupplier = useMutation(api.suppliers.create);

  const [form, setForm] = useState({
    businessName: "",
    category: "",
    address: "",
    gstNumber: "",
    bankDetails: "",
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await createSupplier({
        businessName: form.businessName,
        category: form.category,
        address: form.address || undefined,
        gstNumber: form.gstNumber || undefined,
        bankDetails: form.bankDetails || undefined,
      });
      toast.success("Supplier profile created — pending admin verification");
      router.push("/orders");
    } catch (err: any) {
      toast.error(err.message ?? "Failed to create profile");
    } finally {
      setLoading(false);
    }
  };

  if (existingProfile) {
    return (
      <div className="space-y-6">
        <PageHeader title="Supplier profile" description="Your business profile" />
        <div className="rounded-xl border border-border bg-card p-6 max-w-md">
          <div className="flex items-center gap-3 mb-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
              <Truck className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="font-semibold">{existingProfile.businessName}</p>
              <p className="text-xs text-muted-foreground">{existingProfile.category}</p>
            </div>
          </div>
          <div className={`text-sm rounded-lg p-3 ${
            existingProfile.verificationStatus === "verified"
              ? "bg-emerald-50 text-emerald-700"
              : existingProfile.verificationStatus === "rejected"
              ? "bg-red-50 text-red-700"
              : "bg-amber-50 text-amber-700"
          }`}>
            Status: <span className="font-medium capitalize">{existingProfile.verificationStatus}</span>
            {existingProfile.verificationStatus === "pending" && " — waiting for admin approval"}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Complete your supplier profile" description="Required before you can receive orders" />
      <form onSubmit={handleSubmit} className="space-y-4 max-w-md rounded-xl border border-border bg-card p-6">
        <div className="space-y-1.5">
          <Label className="text-xs">Business name</Label>
          <Input
            value={form.businessName}
            onChange={(e) => setForm((f) => ({ ...f, businessName: e.target.value }))}
            required
            className="h-10"
            placeholder="ABC Construction Supplies"
          />
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs">Category</Label>
          <Input
            value={form.category}
            onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
            required
            className="h-10"
            placeholder="Cement, Steel, Electrical..."
          />
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs">Address</Label>
          <Textarea
            value={form.address}
            onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
            className="resize-none text-sm"
            rows={2}
          />
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs">GST number</Label>
          <Input
            value={form.gstNumber}
            onChange={(e) => setForm((f) => ({ ...f, gstNumber: e.target.value }))}
            className="h-10"
          />
        </div>
        <Button type="submit" className="w-full h-10" disabled={loading}>
          {loading ? "Submitting..." : "Submit profile"}
        </Button>
      </form>
    </div>
  );
}