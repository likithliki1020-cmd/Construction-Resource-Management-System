import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { StockStatus, OrderStatus, InvoiceStatus, ProjectStatus, Role } from "@/types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number, currency = "INR"): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDate(date: string | number): string {
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(date));
}

export function formatDateTime(timestamp: number): string {
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(timestamp));
}

export function getStockStatusColor(status: StockStatus) {
  return {
    normal: "text-emerald-600 bg-emerald-50 border-emerald-200",
    low: "text-amber-600 bg-amber-50 border-amber-200",
    critical: "text-red-600 bg-red-50 border-red-200",
  }[status];
}

export function getOrderStatusColor(status: OrderStatus) {
  const map: Record<OrderStatus, string> = {
    pending: "text-amber-600 bg-amber-50 border-amber-200",
    accepted: "text-blue-600 bg-blue-50 border-blue-200",
    rejected: "text-red-600 bg-red-50 border-red-200",
    in_transit: "text-purple-600 bg-purple-50 border-purple-200",
    delivered: "text-emerald-600 bg-emerald-50 border-emerald-200",
    cancelled: "text-gray-500 bg-gray-50 border-gray-200",
  };
  return map[status];
}

export function getInvoiceStatusColor(status: InvoiceStatus) {
  const map: Record<InvoiceStatus, string> = {
    submitted: "text-blue-600 bg-blue-50 border-blue-200",
    under_review: "text-amber-600 bg-amber-50 border-amber-200",
    approved: "text-emerald-600 bg-emerald-50 border-emerald-200",
    paid: "text-teal-600 bg-teal-50 border-teal-200",
    overdue: "text-red-600 bg-red-50 border-red-200",
    rejected: "text-gray-500 bg-gray-50 border-gray-200",
  };
  return map[status];
}

export function getProjectStatusColor(status: ProjectStatus) {
  const map: Record<ProjectStatus, string> = {
    planning: "text-blue-600 bg-blue-50 border-blue-200",
    active: "text-emerald-600 bg-emerald-50 border-emerald-200",
    on_track: "text-teal-600 bg-teal-50 border-teal-200",
    delayed: "text-amber-600 bg-amber-50 border-amber-200",
    critical: "text-red-600 bg-red-50 border-red-200",
    completed: "text-gray-600 bg-gray-50 border-gray-200",
  };
  return map[status];
}

export function getRoleLabel(role: Role): string {
  return {
    admin: "Admin",
    project_manager: "Project Manager",
    engineer: "Site Engineer",
    supplier: "Supplier",
  }[role];
}

export function formatLabel(str: string): string {
  return str.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export function truncate(str: string, length = 50): string {
  return str.length > length ? str.slice(0, length) + "…" : str;
}
