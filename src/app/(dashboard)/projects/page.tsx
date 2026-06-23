"use client";

import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { FolderKanban, Plus } from "lucide-react";
import { toast } from "sonner";
import Link from "next/link";
import { api } from "@/lib/convex-api";
import { PageHeader } from "@/components/layout/PageHeader";
import { DataTable, Column } from "@/components/shared/DataTable";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { StatsCard } from "@/components/shared/StatsCard";
import { EmptyState } from "@/components/shared/EmptyState";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { formatDate, formatCurrency, getProjectStatusColor } from "@/lib/utils";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { canPerform } from "@/lib/permissions";
import { ProjectStatus } from "@/types";
import { Id } from "@/lib/convex-api";

export default function ProjectsPage() {
  const { role } = useCurrentUser();
  const [statusFilter, setStatusFilter] = useState<ProjectStatus | "all">("all");
  const [showAdd, setShowAdd] = useState(false);

  const projects = useQuery(api.projects.list, {
    status: statusFilter !== "all" ? statusFilter : undefined,
  });
  const stats = useQuery(api.projects.getStats);
  const users = useQuery(api.users.list, { role: "project_manager" });
  const createProject = useMutation(api.projects.create);

  const [form, setForm] = useState({
    name: "",
    description: "",
    managerId: "" as Id<"users">,
    startDate: "",
    endDate: "",
    budget: 0,
    location: "",
  });

  const columns: Column<any>[] = [
    {
      key: "name",
      header: "Project",
      cell: (r) => (
        <Link href={`/projects/${r._id}`} className="group">
          <p className="font-medium text-foreground group-hover:text-primary transition-colors">{r.name}</p>
          {r.location && <p className="text-xs text-muted-foreground">{r.location}</p>}
        </Link>
      ),
    },
    {
      key: "status",
      header: "Status",
      cell: (r) => <StatusBadge status={r.status} colorClass={getProjectStatusColor(r.status)} />,
    },
    {
      key: "manager",
      header: "Manager",
      cell: (r) => r.manager?.name ?? "—",
    },
    {
      key: "dates",
      header: "Timeline",
      cell: (r) => (
        <div>
          <p className="text-xs">{formatDate(r.startDate)}</p>
          {r.endDate && <p className="text-xs text-muted-foreground">→ {formatDate(r.endDate)}</p>}
        </div>
      ),
    },
    {
      key: "budget",
      header: "Budget",
      cell: (r) => (r.budget ? formatCurrency(r.budget) : "—"),
    },
    {
      key: "action",
      header: "",
      cell: (r) => (
        <Button size="sm" variant="ghost" className="h-7 text-xs" asChild>
          <Link href={`/projects/${r._id}`}>View</Link>
        </Button>
      ),
    },
  ];

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createProject({
        ...form,
        budget: form.budget || undefined,
        endDate: form.endDate || undefined,
        description: form.description || undefined,
        location: form.location || undefined,
      });
      toast.success("Project created");
      setShowAdd(false);
      setForm({ name: "", description: "", managerId: "" as Id<"users">, startDate: "", endDate: "", budget: 0, location: "" });
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Projects"
        description="Monitor construction project status and material allocation"
        actions={
          role && canPerform("createOrder", role as any) ? (
            <Button size="sm" className="gap-2" onClick={() => setShowAdd(true)}>
              <Plus className="h-3.5 w-3.5" />
              New project
            </Button>
          ) : undefined
        }
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatsCard label="Total" value={stats?.total ?? "—"} icon={FolderKanban} />
        <StatsCard label="Active" value={stats?.active ?? "—"} icon={FolderKanban} accent="success" />
        <StatsCard label="Delayed" value={stats?.delayed ?? "—"} icon={FolderKanban} accent="warning" />
        <StatsCard label="Critical" value={stats?.critical ?? "—"} icon={FolderKanban} accent="danger" />
      </div>

      <div className="flex gap-2 flex-wrap">
        {(["all", "planning", "active", "on_track", "delayed", "critical", "completed"] as const).map((s) => (
          <Button
            key={s}
            size="sm"
            variant={statusFilter === s ? "default" : "outline"}
            onClick={() => setStatusFilter(s)}
            className="h-8 text-xs capitalize"
          >
            {s === "all" ? "All" : s.replace("_", " ")}
          </Button>
        ))}
      </div>

      {projects?.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="No projects found"
          description="Create a project to start planning material requirements."
          action={role && canPerform("createOrder", role as any) ? { label: "New project", onClick: () => setShowAdd(true) } : undefined}
        />
      ) : (
        <DataTable
          data={(projects ?? []) as any}
          columns={columns}
          searchable
          searchKeys={["name", "location"] as any}
        />
      )}

      <Dialog open={showAdd} onOpenChange={setShowAdd}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>New project</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="space-y-1.5">
              <Label className="text-xs">Project name</Label>
              <Input value={form.name} onChange={(e) => setForm(f => ({ ...f, name: e.target.value }))} required className="h-9" placeholder="Residential Block A" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Description</Label>
              <Textarea value={form.description} onChange={(e) => setForm(f => ({ ...f, description: e.target.value }))} className="resize-none text-sm" rows={2} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Project manager</Label>
                <Select value={form.managerId} onValueChange={(v) => setForm(f => ({ ...f, managerId: v as Id<"users"> }))}>
                  <SelectTrigger className="h-9"><SelectValue placeholder="Select manager" /></SelectTrigger>
                  <SelectContent>
                    {users?.map((u) => <SelectItem key={u._id} value={u._id}>{u.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Location</Label>
                <Input value={form.location} onChange={(e) => setForm(f => ({ ...f, location: e.target.value }))} className="h-9" placeholder="Chennai, TN" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Start date</Label>
                <Input type="date" value={form.startDate} onChange={(e) => setForm(f => ({ ...f, startDate: e.target.value }))} required className="h-9" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">End date</Label>
                <Input type="date" value={form.endDate} onChange={(e) => setForm(f => ({ ...f, endDate: e.target.value }))} className="h-9" />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Budget (₹)</Label>
              <Input type="number" min={0} value={form.budget || ""} onChange={(e) => setForm(f => ({ ...f, budget: +e.target.value }))} className="h-9" placeholder="0" />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" size="sm" onClick={() => setShowAdd(false)}>Cancel</Button>
              <Button type="submit" size="sm">Create project</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
