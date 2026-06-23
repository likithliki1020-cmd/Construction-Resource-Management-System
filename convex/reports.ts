import { query } from "./_generated/server";
import { v } from "convex/values";
import { getCurrentUser } from "./lib/helpers";

export const inventorySummary = query({
  args: {
    period: v.union(
      v.literal("daily"),
      v.literal("weekly"),
      v.literal("monthly")
    ),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) return { period: args.period, totalIssued: 0, totalReceived: 0, materialUsage: [], transactions: 0 };

    const now = Date.now();
    const ms = args.period === "daily" ? 86400000 : args.period === "weekly" ? 604800000 : 2592000000;
    const since = now - ms;

    const txns = await ctx.db.query("transactions").collect();
    const recent = txns.filter((t) => t._creationTime >= since);
    const materials = await ctx.db.query("materials").collect();
    const matMap = new Map(materials.map((m) => [m._id, m]));

    const issued = recent.filter((t) => t.type === "issue");
    const received = recent.filter((t) => t.type === "receive");

    const usageMap = {} as { [key: string]: { name: string; quantity: number; value: number } };

    for (const t of issued) {
      const mat = matMap.get(t.materialId);
      if (!mat) continue;
      if (!usageMap[t.materialId]) {
        usageMap[t.materialId] = { name: mat.name, quantity: 0, value: 0 };
      }
      usageMap[t.materialId].quantity += t.quantity;
      usageMap[t.materialId].value += t.quantity * mat.unitPrice;
    }

    const materialUsage = Object.values(usageMap).sort((a, b) => b.quantity - a.quantity);

    return {
      period: args.period,
      totalIssued: issued.reduce((a, t) => a + t.quantity, 0),
      totalReceived: received.reduce((a, t) => a + t.quantity, 0),
      materialUsage,
      transactions: recent.length,
    };
  },
});

export const procurementSummary = query({
  args: {
    period: v.union(
      v.literal("daily"),
      v.literal("weekly"),
      v.literal("monthly")
    ),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) return { period: args.period, totalOrders: 0, totalValue: 0, byStatus: { pending: 0, delivered: 0, cancelled: 0 } };

    const now = Date.now();
    const ms = args.period === "daily" ? 86400000 : args.period === "weekly" ? 604800000 : 2592000000;
    const since = now - ms;

    const orders = await ctx.db.query("orders").collect();
    const recent = orders.filter((o) => o._creationTime >= since);

    return {
      period: args.period,
      totalOrders: recent.length,
      totalValue: recent.reduce((a, o) => a + o.totalAmount, 0),
      byStatus: {
        pending: recent.filter((o) => o.status === "pending").length,
        delivered: recent.filter((o) => o.status === "delivered").length,
        cancelled: recent.filter((o) => o.status === "cancelled").length,
      },
    };
  },
});

export const financialSummary = query({
  args: {},
  handler: async (ctx) => {
    const user = await getCurrentUser(ctx);
    if (!user) return { totalInvoiced: 0, totalPaid: 0, totalPending: 0, overdue: 0 };

    const invoices = await ctx.db.query("invoices").collect();

    return {
      totalInvoiced: invoices.reduce((a, i) => a + i.totalAmount, 0),
      totalPaid: invoices.filter((i) => i.status === "paid").reduce((a, i) => a + i.totalAmount, 0),
      totalPending: invoices.filter((i) => !["paid", "rejected"].includes(i.status)).reduce((a, i) => a + i.totalAmount, 0),
      overdue: invoices.filter((i) => i.status === "overdue").reduce((a, i) => a + i.totalAmount, 0),
    };
  },
});