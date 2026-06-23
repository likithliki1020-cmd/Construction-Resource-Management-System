import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { getCurrentUser, requireUser, requireRole, generateOrderNumber } from "./lib/helpers";
import { orderStatusValidator } from "./lib/validators";

export const list = query({
  args: {
    projectId: v.optional(v.id("projects")),
    supplierId: v.optional(v.id("suppliers")),
    status: v.optional(orderStatusValidator),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) return [];

    let orders = await ctx.db.query("orders").collect();

    if (args.projectId)
      orders = orders.filter((o) => o.projectId === args.projectId);
    if (args.supplierId)
      orders = orders.filter((o) => o.supplierId === args.supplierId);
    if (args.status) orders = orders.filter((o) => o.status === args.status);

    orders = orders.sort((a, b) => b._creationTime - a._creationTime);

    const [projects, suppliers, users] = await Promise.all([
      ctx.db.query("projects").collect(),
      ctx.db.query("suppliers").collect(),
      ctx.db.query("users").collect(),
    ]);

    const projMap = new Map(projects.map((p) => [p._id, p]));
    const suppMap = new Map(suppliers.map((s) => [s._id, s]));
    const userMap = new Map(users.map((u) => [u._id, u]));

    return orders.map((o) => ({
      ...o,
      project: projMap.get(o.projectId),
      supplier: suppMap.get(o.supplierId),
      createdByUser: userMap.get(o.createdBy),
    }));
  },
});

export const getById = query({
  args: { id: v.id("orders") },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) return null;

    const order = await ctx.db.get(args.id);
    if (!order) return null;

    const items = await ctx.db
      .query("orderItems")
      .withIndex("by_order", (q) => q.eq("orderId", args.id))
      .collect();

    const materials = await ctx.db.query("materials").collect();
    const matMap = new Map(materials.map((m) => [m._id, m]));

    const [project, supplier] = await Promise.all([
      ctx.db.get(order.projectId),
      ctx.db.get(order.supplierId),
    ]);

    return {
      ...order,
      project,
      supplier,
      items: items.map((i) => ({ ...i, material: matMap.get(i.materialId) })),
    };
  },
});

export const create = mutation({
  args: {
    projectId: v.id("projects"),
    supplierId: v.id("suppliers"),
    expectedDelivery: v.optional(v.string()),
    notes: v.optional(v.string()),
    items: v.array(
      v.object({
        materialId: v.id("materials"),
        quantity: v.number(),
        unitPrice: v.number(),
      })
    ),
  },
  handler: async (ctx, args) => {
    const user = await requireRole(ctx, ["admin", "project_manager"]);
    const { items, ...orderData } = args;

    const totalAmount = items.reduce(
      (acc, i) => acc + i.quantity * i.unitPrice,
      0
    );

    const orderId = await ctx.db.insert("orders", {
      ...orderData,
      orderNumber: generateOrderNumber(),
      createdBy: user._id,
      status: "pending",
      totalAmount,
    });

    await Promise.all(
      items.map((item) =>
        ctx.db.insert("orderItems", {
          orderId,
          materialId: item.materialId,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          totalPrice: item.quantity * item.unitPrice,
        })
      )
    );

    return orderId;
  },
});

export const updateStatus = mutation({
  args: {
    id: v.id("orders"),
    status: orderStatusValidator,
    actualDelivery: v.optional(v.string()),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const order = await ctx.db.get(args.id);
    if (!order) throw new Error("Order not found");

    if (!["admin", "project_manager", "supplier"].includes(user.role)) {
      throw new Error("Unauthorized");
    }

    const { id, ...updates } = args;
    await ctx.db.patch(id, updates);

    await ctx.db.insert("alerts", {
      type: "order_update",
      title: "Order Status Updated",
      message: `Order ${order.orderNumber} is now ${args.status}`,
      orderId: args.id,
      isRead: false,
      isResolved: false,
    });

    return id;
  },
});

export const getStats = query({
  args: {},
  handler: async (ctx) => {
    const user = await getCurrentUser(ctx);
    if (!user) return { total: 0, pending: 0, accepted: 0, delivered: 0, totalValue: 0 };

    const orders = await ctx.db.query("orders").collect();
    return {
      total: orders.length,
      pending: orders.filter((o) => o.status === "pending").length,
      accepted: orders.filter((o) => o.status === "accepted").length,
      delivered: orders.filter((o) => o.status === "delivered").length,
      totalValue: orders.reduce((a, o) => a + o.totalAmount, 0),
    };
  },
});