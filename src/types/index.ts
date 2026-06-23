import { Id } from "@/lib/convex-api";

export type Role = "admin" | "project_manager" | "engineer" | "supplier";

export type StockStatus = "normal" | "low" | "critical";

export type OrderStatus =
  | "pending"
  | "accepted"
  | "rejected"
  | "in_transit"
  | "delivered"
  | "cancelled";

export type InvoiceStatus =
  | "submitted"
  | "under_review"
  | "approved"
  | "paid"
  | "overdue"
  | "rejected";

export type ProjectStatus =
  | "planning"
  | "active"
  | "on_track"
  | "delayed"
  | "critical"
  | "completed";

export type AlertType =
  | "low_stock"
  | "critical_stock"
  | "order_update"
  | "payment_due"
  | "delivery_update";

export interface User {
  _id: Id<"users">;
  name: string;
  email: string;
  role: Role;
  phone?: string;
  companyName?: string;
  isActive: boolean;
  avatarUrl?: string;
}

export interface Material {
  _id: Id<"materials">;
  name: string;
  sku: string;
  unit: string;
  currentStock: number;
  minStockLevel: number;
  criticalStockLevel: number;
  unitPrice: number;
  location?: string;
  description?: string;
  isActive: boolean;
  stockStatus?: StockStatus;
  category?: {
    _id: Id<"materialCategories">;
    name: string;
    unit: string;
  };
}

export interface Project {
  _id: Id<"projects">;
  name: string;
  description?: string;
  status: ProjectStatus;
  startDate: string;
  endDate?: string;
  budget?: number;
  location?: string;
  manager?: User;
}

export interface Supplier {
  _id: Id<"suppliers">;
  businessName: string;
  category: string;
  verificationStatus: "pending" | "verified" | "rejected";
  rating?: number;
  user?: User;
}

export interface Order {
  _id: Id<"orders">;
  orderNumber: string;
  status: OrderStatus;
  totalAmount: number;
  expectedDelivery?: string;
  notes?: string;
  project?: Project;
  supplier?: Supplier;
  createdByUser?: User;
}

export interface NavItem {
  label: string;
  href: string;
  icon: string;
  roles: Role[];
  badge?: number;
}
