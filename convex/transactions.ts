import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { getCurrentUser, requireUser, requireRole } from "./lib/helpers";

export const list = query({
  args: {
    materialId: v.optional(v.id("materials")),
    projectId: v.optional(v.id("projects")),
    type: v.optional(
      v.union(
        v.literal("issue"),
        v.literal("receive"),
        v.literal("adjustment")
      )
    ),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) return [];

    let txns = await ctx.db.query("transactions").collect();

    if (args.materialId)
      txns = txns.filter((t) => t.materialId === args.materialId);
    if (args.projectId)
      txns = txns.filter((t) => t.projectId === args.projectId);
    if (args.type) txns = txns.filter((t) => t.type === args.type);

    txns = txns.sort((a, b) => b._creationTime - a._creationTime);
    if (args.limit) txns = txns.slice(0, args.limit);

    const materials = await ctx.db.query("materials").collect();
    const users = await ctx.db.query("users").collect();
    const projects = await ctx.db.query("projects").collect();

    const matMap = new Map(materials.map((m) => [m._id, m]));
    const userMap = new Map(users.map((u) => [u._id, u]));
    const projMap = new Map(projects.map((p) => [p._id, p]));

    return txns.map((t) => ({
      ...t,
      material: matMap.get(t.materialId),
      performedByUser: userMap.get(t.performedBy),
      project: t.projectId ? projMap.get(t.projectId) : undefined,
    }));
  },
});

export const issue = mutation({
  args: {
    materialId: v.id("materials"),
    quantity: v.number(),
    projectId: v.optional(v.id("projects")),
    reason: v.optional(v.string()),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = await requireRole(ctx, ["admin", "engineer"]);
    const material = await ctx.db.get(args.materialId);
    if (!material) throw new Error("Material not found");
    if (material.currentStock < args.quantity)
      throw new Error("Insufficient stock");

    const newStock = material.currentStock - args.quantity;
    await ctx.db.patch(args.materialId, { currentStock: newStock });

    const txnId = await ctx.db.insert("transactions", {
      type: "issue",
      materialId: args.materialId,
      quantity: args.quantity,
      projectId: args.projectId,
      performedBy: user._id,
      previousStock: material.currentStock,
      newStock,
      reason: args.reason,
      notes: args.notes,
    });

    if (newStock <= material.criticalStockLevel) {
      await ctx.db.insert("alerts", {
        type: "critical_stock",
        title: "Critical Stock Level",
        message: `${material.name} is critically low (${newStock} ${material.unit} remaining)`,
        materialId: args.materialId,
        targetRole: "engineer",
        isRead: false,
        isResolved: false,
      });
    } else if (newStock <= material.minStockLevel) {
      await ctx.db.insert("alerts", {
        type: "low_stock",
        title: "Low Stock Alert",
        message: `${material.name} is below minimum level (${newStock} ${material.unit} remaining)`,
        materialId: args.materialId,
        targetRole: "engineer",
        isRead: false,
        isResolved: false,
      });
    }

    return txnId;
  },
});

export const receive = mutation({
  args: {
    materialId: v.id("materials"),
    quantity: v.number(),
    orderId: v.optional(v.id("orders")),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = await requireRole(ctx, ["admin", "engineer"]);
    const material = await ctx.db.get(args.materialId);
    if (!material) throw new Error("Material not found");

    const newStock = material.currentStock + args.quantity;
    await ctx.db.patch(args.materialId, { currentStock: newStock });

    return await ctx.db.insert("transactions", {
      type: "receive",
      materialId: args.materialId,
      quantity: args.quantity,
      orderId: args.orderId,
      performedBy: user._id,
      previousStock: material.currentStock,
      newStock,
      notes: args.notes,
    });
  },
});

export const adjust = mutation({
  args: {
    materialId: v.id("materials"),
    newStock: v.number(),
    reason: v.string(),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = await requireRole(ctx, ["admin"]);
    const material = await ctx.db.get(args.materialId);
    if (!material) throw new Error("Material not found");

    const quantity = Math.abs(args.newStock - material.currentStock);
    await ctx.db.patch(args.materialId, { currentStock: args.newStock });

    return await ctx.db.insert("transactions", {
      type: "adjustment",
      materialId: args.materialId,
      quantity,
      performedBy: user._id,
      previousStock: material.currentStock,
      newStock: args.newStock,
      reason: args.reason,
      notes: args.notes,
    });
  },
});

export const getStats = query({
  args: { projectId: v.optional(v.id("projects")) },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) return { totalIssued: 0, totalReceived: 0, todayIssued: 0 };

    let txns = await ctx.db.query("transactions").collect();
    if (args.projectId)
      txns = txns.filter((t) => t.projectId === args.projectId);

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return {
      totalIssued: txns
        .filter((t) => t.type === "issue")
        .reduce((a, t) => a + t.quantity, 0),
      totalReceived: txns
        .filter((t) => t.type === "receive")
        .reduce((a, t) => a + t.quantity, 0),
      todayIssued: txns
        .filter(
          (t) => t.type === "issue" && t._creationTime >= today.getTime()
        )
        .reduce((a, t) => a + t.quantity, 0),
    };
  },
});