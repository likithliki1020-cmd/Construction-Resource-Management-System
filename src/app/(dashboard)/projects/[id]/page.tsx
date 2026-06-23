"use client";

import { useQuery, useMutation } from "convex/react";
import { useParams } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import {
  FolderKanban,
  Calendar,
  MapPin,
  DollarSign,
  Plus,
  ArrowLeftRight,
  ShoppingCart,
} from "lucide-react";
import { api } from "@/lib/convex-api";
import { Id } from "@/lib/convex-api";
import { PageHeader } from "@/components/layout/PageHeader";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { StatsCard } from "@/components/shared/StatsCard";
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
import {
  formatDate,
  formatCurrency,
  getProjectStatusColor,
  getOrderStatusColor,
  formatDateTime,
} from "@/lib/utils";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { ProjectStatus } from "@/types";

export default function ProjectDetailPage() {
  const { id } = useParams();
  const { role } = useCurrentUser();
  const [showPhase, setShowPhase] = useState(false);
  const [phaseForm, setPhaseForm] = useState({
    name: "",
    startDate: "",
    endDate: "",
  });

  const project = useQuery(api.projects.getById, {
    id: id as Id<"projects">,
  });
  const orders = useQuery(api.orders.list, {
    projectId: id as Id<"projects">,
  });
  const transactions = useQuery(api.transactions.list, {
    projectId: id as Id<"projects">,
    limit: 10,
  });
  const txnStats = useQuery(api.transactions.getStats, {
    projectId: id as Id<"projects">,
  });
  const updateProject = useMutation(api.projects.update);
  const addPhase = useMutation(api.projects.addPhase);
  const updatePhaseStatus = useMutation(api.projects.updatePhaseStatus);

  const isPMorAdmin = role && ["admin", "project_manager"].includes(role);

  if (!project) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  const handleStatusChange = async (status: ProjectStatus) => {
    try {
      await updateProject({ id: project._id, status });
      toast.success("Status updated");
    } catch (err: any) {
      toast.error(err.message ?? "Failed to update status");
    }
  };

  const handleAddPhase = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await addPhase({
        projectId: project._id,
        name: phaseForm.name,
        startDate: phaseForm.startDate || undefined,
        endDate: phaseForm.endDate || undefined,
      });
      toast.success("Phase added");
      setShowPhase(false);
      setPhaseForm({ name: "", startDate: "", endDate: "" });
    } catch (err: any) {
      toast.error(err.message ?? "Failed to add phase");
    }
  };

  const handlePhaseStatusChange = async (
    phaseId: Id<"projectPhases">,
    status: "pending" | "active" | "completed"
  ) => {
    try {
      await updatePhaseStatus({ id: phaseId, status });
      toast.success("Phase updated");
    } catch (err: any) {
      toast.error(err.message ?? "Failed to update phase");
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={project.name}
        description={project.description}
        actions={
          isPMorAdmin ? (
            <div className="flex items-center gap-2">
              <Select
                value={project.status}
                onValueChange={handleStatusChange}
              >
                <SelectTrigger className="h-9 w-44 text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(
                    [
                      "planning",
                      "active",
                      "on_track",
                      "delayed",
                      "critical",
                      "completed",
                    ] as ProjectStatus[]
                  ).map((s) => (
                    <SelectItem key={s} value={s} className="capitalize">
                      {s.replace("_", " ")}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : (
            <StatusBadge
              status={project.status}
              colorClass={getProjectStatusColor(project.status)}
            />
          )
        }
      />

      {/* Meta strip */}
      <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
        <div className="flex items-center gap-1.5">
          <FolderKanban className="h-3.5 w-3.5" />
          <StatusBadge
            status={project.status}
            colorClass={getProjectStatusColor(project.status)}
          />
        </div>
        <div className="flex items-center gap-1.5">
          <Calendar className="h-3.5 w-3.5" />
          {formatDate(project.startDate)}{" "}
          {project.endDate && `→ ${formatDate(project.endDate)}`}
        </div>
        {project.location && (
          <div className="flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5" />
            {project.location}
          </div>
        )}
        {project.manager && (
          <div className="flex items-center gap-1.5">
            Manager:{" "}
            <span className="text-foreground font-medium">
              {project.manager.name}
            </span>
          </div>
        )}
        {project.budget && (
          <div className="flex items-center gap-1.5">
            <DollarSign className="h-3.5 w-3.5" />
            Budget: {formatCurrency(project.budget)}
          </div>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatsCard
          label="Total issued"
          value={txnStats?.totalIssued ?? 0}
          icon={ArrowLeftRight}
        />
        <StatsCard
          label="Total received"
          value={txnStats?.totalReceived ?? 0}
          icon={ArrowLeftRight}
          accent="success"
        />
        <StatsCard
          label="Orders"
          value={orders?.length ?? 0}
          icon={ShoppingCart}
        />
        <StatsCard
          label="Phases"
          value={project.phases?.length ?? 0}
          icon={FolderKanban}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Phases */}
        <div className="rounded-xl border border-border bg-card p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-semibold">Phases</h2>
            {isPMorAdmin && (
              <Button
                size="sm"
                variant="outline"
                className="h-7 gap-1.5 text-xs"
                onClick={() => setShowPhase(true)}
              >
                <Plus className="h-3 w-3" />
                Add phase
              </Button>
            )}
          </div>

          {project.phases && project.phases.length > 0 ? (
            <div className="space-y-2">
              {project.phases.map((phase) => (
                <div
                  key={phase._id}
                  className="flex items-center justify-between rounded-lg border border-border p-3"
                >
                  <div>
                    <p className="text-sm font-medium">{phase.name}</p>
                    {phase.startDate && (
                      <p className="text-xs text-muted-foreground">
                        {formatDate(phase.startDate)}
                      </p>
                    )}
                  </div>
                  <Select
                    value={phase.status}
                    onValueChange={(v) =>
                      handlePhaseStatusChange(
                        phase._id,
                        v as "pending" | "active" | "completed"
                      )
                    }
                  >
                    <SelectTrigger
                      className={`h-7 w-32 text-xs ${phase.status === "completed"
                          ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                          : phase.status === "active"
                            ? "border-blue-200 bg-blue-50 text-blue-700"
                            : "border-gray-200 bg-gray-50 text-gray-600"
                        }`}
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pending">Pending</SelectItem>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="completed">Completed</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              ))}
            </div>
          ) : (
            <p className="py-6 text-center text-sm text-muted-foreground">
              No phases added yet
            </p>
          )}
        </div>

        {/* Recent orders */}
        <div className="rounded-xl border border-border bg-card p-5">
          <h2 className="mb-4 text-sm font-semibold">Recent orders</h2>
          {orders && orders.length > 0 ? (
            <div className="space-y-2">
              {orders.slice(0, 5).map((order) => (
                <div
                  key={order._id}
                  className="flex items-center justify-between rounded-lg border border-border p-3"
                >
                  <div>
                    <p className="font-mono text-xs font-medium text-primary">
                      {order.orderNumber}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {order.supplier?.businessName}
                    </p>
                  </div>
                  <div className="text-right">
                    <StatusBadge
                      status={order.status}
                      colorClass={getOrderStatusColor(order.status)}
                    />
                    <p className="mt-1 text-xs text-muted-foreground">
                      {formatCurrency(order.totalAmount)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="py-6 text-center text-sm text-muted-foreground">
              No orders for this project
            </p>
          )}
        </div>
      </div>

      {/* Material transactions */}
      <div className="rounded-xl border border-border bg-card p-5">
        <h2 className="mb-4 text-sm font-semibold">Material transactions</h2>
        {transactions && transactions.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="pb-2 text-left text-xs font-medium text-muted-foreground">
                    Type
                  </th>
                  <th className="pb-2 text-left text-xs font-medium text-muted-foreground">
                    Material
                  </th>
                  <th className="pb-2 text-left text-xs font-medium text-muted-foreground">
                    Qty
                  </th>
                  <th className="pb-2 text-left text-xs font-medium text-muted-foreground">
                    Stock after
                  </th>
                  <th className="pb-2 text-left text-xs font-medium text-muted-foreground">
                    Time
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {transactions.map((t) => (
                  <tr key={t._id} className="hover:bg-muted/30">
                    <td className="py-2.5">
                      <StatusBadge
                        status={t.type}
                        colorClass={
                          t.type === "issue"
                            ? "text-amber-600 bg-amber-50 border-amber-200"
                            : "text-emerald-600 bg-emerald-50 border-emerald-200"
                        }
                      />
                    </td>
                    <td className="py-2.5 font-medium">
                      {t.material?.name ?? "—"}
                    </td>
                    <td className="py-2.5">
                      {t.quantity} {t.material?.unit}
                    </td>
                    <td className="py-2.5 text-muted-foreground">
                      {t.newStock}
                    </td>
                    <td className="py-2.5 text-xs text-muted-foreground">
                      {formatDateTime(t._creationTime)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="py-6 text-center text-sm text-muted-foreground">
            No transactions for this project
          </p>
        )}
      </div>

      {/* Add phase dialog — PM/Admin only */}
      {isPMorAdmin && (
        <Dialog open={showPhase} onOpenChange={setShowPhase}>
          <DialogContent className="max-w-sm">
            <DialogHeader>
              <DialogTitle>Add phase</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleAddPhase} className="space-y-4">
              <div className="space-y-1.5">
                <Label className="text-xs">Phase name</Label>
                <Input
                  value={phaseForm.name}
                  onChange={(e) =>
                    setPhaseForm((f) => ({ ...f, name: e.target.value }))
                  }
                  required
                  className="h-9"
                  placeholder="Foundation, Framing, Roofing…"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs">Start date</Label>
                  <Input
                    type="date"
                    value={phaseForm.startDate}
                    onChange={(e) =>
                      setPhaseForm((f) => ({ ...f, startDate: e.target.value }))
                    }
                    className="h-9"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">End date</Label>
                  <Input
                    type="date"
                    value={phaseForm.endDate}
                    onChange={(e) =>
                      setPhaseForm((f) => ({ ...f, endDate: e.target.value }))
                    }
                    className="h-9"
                  />
                </div>
              </div>
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setShowPhase(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" size="sm">
                  Add phase
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}