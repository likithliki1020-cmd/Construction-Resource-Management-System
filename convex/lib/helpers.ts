import { QueryCtx, MutationCtx } from "../_generated/server";
import { getAuthUserId } from "@convex-dev/auth/server";

export async function getCurrentUser(ctx: QueryCtx | MutationCtx) {
  const userId = await getAuthUserId(ctx);
  if (!userId) return null;

  const user = await ctx.db.get(userId);
  if (!user) return null;

  return {
    _id: userId,
    email: user.email ?? "",
    name: user.name ?? "User",
    role: (user.role ?? "engineer") as string,
    isActive: user.isActive ?? true,
  };
}

export async function requireUser(ctx: QueryCtx | MutationCtx) {
  const user = await getCurrentUser(ctx);
  if (!user) throw new Error("Unauthenticated");
  return user;
}

export async function requireRole(
  ctx: QueryCtx | MutationCtx,
  roles: string[]
) {
  const user = await requireUser(ctx);
  if (!roles.includes(user.role)) throw new Error("Unauthorized");
  return user;
}

export function generateOrderNumber(): string {
  const prefix = "PO";
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `${prefix}-${timestamp}-${random}`;
}

export function generateInvoiceNumber(): string {
  const prefix = "INV";
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `${prefix}-${timestamp}-${random}`;
}