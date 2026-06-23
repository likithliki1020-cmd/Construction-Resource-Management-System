"use client";

import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { Users, Plus, UserCheck, UserX } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/convex-api";
import { PageHeader } from "@/components/layout/PageHeader";
import { DataTable, Column } from "@/components/shared/DataTable";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { StatsCard } from "@/components/shared/StatsCard";
import { ExportButton } from "@/components/shared/ExportButton";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatDate, getRoleLabel } from "@/lib/utils";
import { Role, User } from "@/types";

export default function UsersPage() {
  const [roleFilter, setRoleFilter] = useState<Role | "all">("all");
  const [showAdd, setShowAdd] = useState(false);
  const [deactivateId, setDeactivateId] = useState<string | null>(null);

  const users = useQuery(api.users.list, {
    role: roleFilter !== "all" ? roleFilter : undefined,
  });
  const createUser = useMutation(api.users.create);
  const removeUser = useMutation(api.users.remove);
  const activateUser = useMutation(api.users.activate);

  const [form, setForm] = useState({
    name: "",
    email: "",
    role: "engineer" as Role,
    phone: "",
    companyName: "",
  });

  const handleActivate = async (id: string) => {
    try {
      await activateUser({ id: id as any });
      toast.success("User activated");
    } catch (err: any) {
      toast.error(err.message ?? "Failed to activate user");
    }
  };

  const columns: Column<User & { _id: string }>[] = [
    {
      key: "name",
      header: "Name",
      cell: (r) => (
        <div>
          <p className="font-medium">{r.name}</p>
          <p className="text-xs text-muted-foreground">{r.email}</p>
        </div>
      ),
    },
    {
      key: "role",
      header: "Role",
      cell: (r) => (
        <StatusBadge
          status={getRoleLabel(r.role)}
          colorClass="text-blue-600 bg-blue-50 border-blue-200"
        />
      ),
    },
    {
      key: "status",
      header: "Status",
      cell: (r) => {
        const active = r.isActive !== false;
        return (
          <StatusBadge
            status={active ? "active" : "inactive"}
            colorClass={
              active
                ? "text-emerald-600 bg-emerald-50 border-emerald-200"
                : "text-gray-500 bg-gray-50 border-gray-200"
            }
          />
        );
      },
    },
    { key: "phone", header: "Phone", cell: (r) => r.phone ?? "—" },
    { key: "company", header: "Company", cell: (r) => r.companyName ?? "—" },
    {
      key: "actions",
      header: "",
      cell: (r) => {
        const active = r.isActive !== false;
        return (
          <Button
            size="sm"
            variant="ghost"
            className={`h-7 text-xs ${active
                ? "text-destructive hover:text-destructive"
                : "text-emerald-600 hover:text-emerald-600"
              }`}
            onClick={() =>
              active ? setDeactivateId(r._id) : handleActivate(r._id)
            }
          >
            {active ? "Deactivate" : "Activate"}
          </Button>
        );
      },
    },
  ];

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createUser(form);
      toast.success("User created");
      setShowAdd(false);
      setForm({ name: "", email: "", role: "engineer", phone: "", companyName: "" });
    } catch (err: any) {
      toast.error(err.message ?? "Failed to create user");
    }
  };

  const handleDeactivate = async () => {
    if (!deactivateId) return;
    await removeUser({ id: deactivateId as any });
    toast.success("User deactivated");
    setDeactivateId(null);
  };

  const activeCount = users?.filter((u) => u.isActive !== false).length ?? 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="User management"
        description="Manage system users and their roles"
        actions={
          <div className="flex gap-2">
            {users && <ExportButton data={users as any} filename="users" />}
            <Button size="sm" className="gap-2" onClick={() => setShowAdd(true)}>
              <Plus className="h-3.5 w-3.5" />
              Add user
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatsCard label="Total users" value={users?.length ?? "—"} icon={Users} />
        <StatsCard label="Active" value={activeCount} icon={UserCheck} accent="success" />
        <StatsCard
          label="Inactive"
          value={(users?.length ?? 0) - activeCount}
          icon={UserX}
          accent="danger"
        />
        <StatsCard
          label="Admins"
          value={users?.filter((u) => u.role === "admin").length ?? 0}
          icon={Users}
        />
      </div>

      <Select value={roleFilter} onValueChange={(v) => setRoleFilter(v as typeof roleFilter)}>
        <SelectTrigger className="h-9 w-44 text-sm">
          <SelectValue placeholder="Filter by role" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All roles</SelectItem>
          {(["admin", "project_manager", "engineer", "supplier"] as Role[]).map((r) => (
            <SelectItem key={r} value={r}>
              {getRoleLabel(r)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <DataTable
        data={(users ?? []) as any}
        columns={columns as any}
        searchable
        searchKeys={["name", "email"] as any}
      />

      <Dialog open={showAdd} onOpenChange={setShowAdd}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add user</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Full name</Label>
                <Input
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  required
                  className="h-9"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Email</Label>
                <Input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                  required
                  className="h-9"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Role</Label>
                <Select
                  value={form.role}
                  onValueChange={(v) => setForm((f) => ({ ...f, role: v as Role }))}
                >
                  <SelectTrigger className="h-9">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(["admin", "project_manager", "engineer", "supplier"] as Role[]).map((r) => (
                      <SelectItem key={r} value={r}>
                        {getRoleLabel(r)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Phone</Label>
                <Input
                  value={form.phone}
                  onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                  className="h-9"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Company (optional)</Label>
              <Input
                value={form.companyName}
                onChange={(e) => setForm((f) => ({ ...f, companyName: e.target.value }))}
                className="h-9"
              />
            </div>
            <p className="text-xs text-muted-foreground">
              Note: this creates a user record with a role. They'll need to sign up with this
              same email to set their password and activate their account.
            </p>
            <DialogFooter>
              <Button type="button" variant="outline" size="sm" onClick={() => setShowAdd(false)}>
                Cancel
              </Button>
              <Button type="submit" size="sm">
                Create user
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!deactivateId}
        onOpenChange={(o) => !o && setDeactivateId(null)}
        title="Deactivate user"
        description="This user will lose access to the system. You can reactivate them later."
        onConfirm={handleDeactivate}
        confirmLabel="Deactivate"
        variant="destructive"
      />
    </div>
  );
}