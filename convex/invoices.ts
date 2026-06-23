import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { getCurrentUser, requireUser, requireRole, generateInvoiceNumber } from "./lib/helpers";
import { invoiceStatusValidator } from "./lib/validators";

export const list = query({
  args: {
    supplierId: v.optional(v.id("suppliers")),
    status: v.optional(invoiceStatusValidator),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) return [];

    let invoices = await ctx.db.query("invoices").collect();

    if (args.supplierId)
      invoices = invoices.filter((i) => i.supplierId === args.supplierId);
    if (args.status)
      invoices = invoices.filter((i) => i.status === args.status);

    invoices = invoices.sort((a, b) => b._creationTime - a._creationTime);

    const [orders, suppliers] = await Promise.all([
      ctx.db.query("orders").collect(),
      ctx.db.query("suppliers").collect(),
    ]);

    const orderMap = new Map(orders.map((o) => [o._id, o]));
    const suppMap = new Map(suppliers.map((s) => [s._id, s]));

    return invoices.map((i) => ({
      ...i,
      order: orderMap.get(i.orderId),
      supplier: suppMap.get(i.supplierId),
    }));
  },
});

export const create = mutation({
  args: {
    orderId: v.id("orders"),
    amount: v.number(),
    taxAmount: v.optional(v.number()),
    dueDate: v.string(),
    fileUrl: v.optional(v.string()),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = await requireRole(ctx, ["supplier", "admin"]);
    const order = await ctx.db.get(args.orderId);
    if (!order) throw new Error("Order not found");

    const supplierProfile = await ctx.db
      .query("suppliers")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .unique();

    const supplierId =
      user.role === "admin" ? order.supplierId : supplierProfile!._id;
    const totalAmount = args.amount + (args.taxAmount ?? 0);

    return await ctx.db.insert("invoices", {
      ...args,
      invoiceNumber: generateInvoiceNumber(),
      supplierId,
      totalAmount,
      status: "submitted",
    });
  },
});

export const updateStatus = mutation({
  args: {
    id: v.id("invoices"),
    status: invoiceStatusValidator,
    paidDate: v.optional(v.string()),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await requireRole(ctx, ["admin"]);
    const { id, ...updates } = args;
    await ctx.db.patch(id, updates);
    return id;
  },
});

export const getStats = query({
  args: {},
  handler: async (ctx) => {
    const user = await getCurrentUser(ctx);
    if (!user)
      return {
        total: 0,
        pending: 0,
        approved: 0,
        paid: 0,
        overdue: 0,
        totalPaid: 0,
        totalPending: 0,
      };

    const invoices = await ctx.db.query("invoices").collect();
    return {
      total: invoices.length,
      pending: invoices.filter((i) =>
        ["submitted", "under_review"].includes(i.status)
      ).length,
      approved: invoices.filter((i) => i.status === "approved").length,
      paid: invoices.filter((i) => i.status === "paid").length,
      overdue: invoices.filter((i) => i.status === "overdue").length,
      totalPaid: invoices
        .filter((i) => i.status === "paid")
        .reduce((a, i) => a + i.totalAmount, 0),
      totalPending: invoices
        .filter((i) => i.status !== "paid")
        .reduce((a, i) => a + i.totalAmount, 0),
    };
  },
});