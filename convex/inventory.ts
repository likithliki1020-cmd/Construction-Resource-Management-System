import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { getCurrentUser, requireUser, requireRole } from "./lib/helpers";

export const listCategories = query({
  args: {},
  handler: async (ctx) => {
    const user = await getCurrentUser(ctx);
    if (!user) return [];
    return await ctx.db.query("materialCategories").collect();
  },
});

export const createCategory = mutation({
  args: {
    name: v.string(),
    description: v.optional(v.string()),
    unit: v.string(),
  },
  handler: async (ctx, args) => {
    await requireRole(ctx, ["admin"]);
    return await ctx.db.insert("materialCategories", args);
  },
});

export const list = query({
  args: {
    categoryId: v.optional(v.id("materialCategories")),
    stockFilter: v.optional(
      v.union(
        v.literal("all"),
        v.literal("low"),
        v.literal("critical"),
        v.literal("normal")
      )
    ),
    search: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) return [];

    let materials = await ctx.db.query("materials").collect();

    if (args.categoryId) {
      materials = materials.filter((m) => m.categoryId === args.categoryId);
    }

    if (args.search) {
      const q = args.search.toLowerCase();
      materials = materials.filter(
        (m) =>
          m.name.toLowerCase().includes(q) || m.sku.toLowerCase().includes(q)
      );
    }

    if (args.stockFilter && args.stockFilter !== "all") {
      materials = materials.filter((m) => {
        if (args.stockFilter === "critical")
          return m.currentStock <= m.criticalStockLevel;
        if (args.stockFilter === "low")
          return (
            m.currentStock <= m.minStockLevel &&
            m.currentStock > m.criticalStockLevel
          );
        if (args.stockFilter === "normal")
          return m.currentStock > m.minStockLevel;
        return true;
      });
    }

    const categories = await ctx.db.query("materialCategories").collect();
    const categoryMap = new Map(categories.map((c) => [c._id, c]));

    return materials
      .filter((m) => m.isActive)
      .map((m) => ({
        ...m,
        category: categoryMap.get(m.categoryId),
        stockStatus:
          m.currentStock <= m.criticalStockLevel
            ? "critical"
            : m.currentStock <= m.minStockLevel
            ? "low"
            : "normal",
      }));
  },
});

export const getById = query({
  args: { id: v.id("materials") },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) return null;
    const material = await ctx.db.get(args.id);
    if (!material) return null;
    const category = await ctx.db.get(material.categoryId);
    return { ...material, category };
  },
});

export const create = mutation({
  args: {
    name: v.string(),
    categoryId: v.id("materialCategories"),
    sku: v.string(),
    unit: v.string(),
    currentStock: v.number(),
    minStockLevel: v.number(),
    criticalStockLevel: v.number(),
    unitPrice: v.number(),
    location: v.optional(v.string()),
    description: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await requireRole(ctx, ["admin", "engineer"]);

    const existing = await ctx.db
      .query("materials")
      .withIndex("by_sku", (q) => q.eq("sku", args.sku))
      .unique();
    if (existing) throw new Error("SKU already exists");

    return await ctx.db.insert("materials", { ...args, isActive: true });
  },
});

export const update = mutation({
  args: {
    id: v.id("materials"),
    name: v.optional(v.string()),
    categoryId: v.optional(v.id("materialCategories")),
    minStockLevel: v.optional(v.number()),
    criticalStockLevel: v.optional(v.number()),
    unitPrice: v.optional(v.number()),
    location: v.optional(v.string()),
    description: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await requireRole(ctx, ["admin", "engineer"]);
    const { id, ...updates } = args;
    await ctx.db.patch(id, updates);
    return id;
  },
});

export const getLowStockMaterials = query({
  args: {},
  handler: async (ctx) => {
    const user = await getCurrentUser(ctx);
    if (!user) return [];
    const materials = await ctx.db.query("materials").collect();
    return materials.filter(
      (m) => m.isActive && m.currentStock <= m.minStockLevel
    );
  },
});

export const getStats = query({
  args: {},
  handler: async (ctx) => {
    const user = await getCurrentUser(ctx);
    if (!user) return { total: 0, critical: 0, low: 0, normal: 0, totalValue: 0 };

    const materials = await ctx.db.query("materials").collect();
    const active = materials.filter((m) => m.isActive);

    return {
      total: active.length,
      critical: active.filter((m) => m.currentStock <= m.criticalStockLevel).length,
      low: active.filter(
        (m) =>
          m.currentStock <= m.minStockLevel &&
          m.currentStock > m.criticalStockLevel
      ).length,
      normal: active.filter((m) => m.currentStock > m.minStockLevel).length,
      totalValue: active.reduce(
        (acc, m) => acc + m.currentStock * m.unitPrice,
        0
      ),
    };
  },
});