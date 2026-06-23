import { Role } from "@/types";

export const ROUTE_PERMISSIONS: Record<string, Role[]> = {
  "/inventory": ["admin", "engineer", "project_manager"],
  "/transactions": ["admin", "engineer"],
  "/orders": ["admin", "project_manager", "supplier"],
  "/suppliers": ["admin", "project_manager"],
  "/projects": ["admin", "project_manager", "engineer"],
  "/invoices": ["admin", "supplier"],
  "/reports": ["admin", "project_manager", "engineer"],
  "/alerts": ["admin", "engineer", "project_manager"],
  "/admin/users": ["admin"],
  "/admin/settings": ["admin"],
};

export const ACTION_PERMISSIONS = {
  createMaterial: ["admin", "engineer"] as Role[],
  updateMaterial: ["admin", "engineer"] as Role[],
  issueMaterial: ["admin", "engineer"] as Role[],
  receiveMaterial: ["admin", "engineer"] as Role[],
  createOrder: ["admin", "project_manager"] as Role[],
  updateOrderStatus: ["admin", "project_manager", "supplier"] as Role[],
  verifySupplier: ["admin"] as Role[],
  createInvoice: ["admin", "supplier"] as Role[],
  approveInvoice: ["admin"] as Role[],
  manageUsers: ["admin"] as Role[],
  viewReports: ["admin", "project_manager", "engineer"] as Role[],
};

export function canAccess(route: string, role: Role): boolean {
  const allowed = ROUTE_PERMISSIONS[route];
  if (!allowed) return true;
  return allowed.includes(role);
}

export function canPerform(action: keyof typeof ACTION_PERMISSIONS, role: Role): boolean {
  return ACTION_PERMISSIONS[action].includes(role);
}

export function getDefaultRoute(role: Role): string {
  const routes: Record<Role, string> = {
    admin: "/admin/users",
    project_manager: "/projects",
    engineer: "/inventory",
    supplier: "/orders",
  };
  return routes[role];
}

export function getNavItems(role: Role) {
  const all = [
    { label: "Dashboard", href: "/", icon: "LayoutDashboard", roles: ["admin", "project_manager", "engineer", "supplier"] as Role[] },
    { label: "Inventory", href: "/inventory", icon: "Package", roles: ["admin", "engineer", "project_manager"] as Role[] },
    { label: "Transactions", href: "/transactions", icon: "ArrowLeftRight", roles: ["admin", "engineer"] as Role[] },
    { label: "Orders", href: "/orders", icon: "ShoppingCart", roles: ["admin", "project_manager", "supplier"] as Role[] },
    { label: "Projects", href: "/projects", icon: "FolderKanban", roles: ["admin", "project_manager", "engineer"] as Role[] },
    { label: "Suppliers", href: "/suppliers", icon: "Truck", roles: ["admin", "project_manager"] as Role[] },
    { label: "Invoices", href: "/invoices", icon: "FileText", roles: ["admin", "supplier"] as Role[] },
    { label: "Alerts", href: "/alerts", icon: "Bell", roles: ["admin", "engineer", "project_manager"] as Role[] },
    { label: "Reports", href: "/reports", icon: "BarChart3", roles: ["admin", "project_manager", "engineer"] as Role[] },
    { label: "Users", href: "/admin/users", icon: "Users", roles: ["admin"] as Role[] },
    { label: "Settings", href: "/admin/settings", icon: "Settings", roles: ["admin"] as Role[] },
    { label: "My Profile", href: "/suppliers/setup", icon: "Truck", roles: ["supplier"] as Role[] },
  ];
  return all.filter((item) => item.roles.includes(role));
}
