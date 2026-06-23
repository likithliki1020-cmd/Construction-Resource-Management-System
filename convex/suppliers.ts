import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { getCurrentUser, requireUser, requireRole } from "./lib/helpers";

export const list = query({
  args: {
    verificationStatus: v.optional(
      v.union(
        v.literal("pending"),
        v.literal("verified"),
        v.literal("rejected")
      )
    ),
    category: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) return [];

    let suppliers = await ctx.db.query("suppliers").collect();

    if (args.verificationStatus)
      suppliers = suppliers.filter(
        (s) => s.verificationStatus === args.verificationStatus
      );
    if (args.category)
      suppliers = suppliers.filter((s) => s.category === args.category);

    const users = await ctx.db.query("users").collect();
    const userMap = new Map(users.map((u) => [u._id, u]));

    return suppliers.map((s) => ({ ...s, user: userMap.get(s.userId) }));
  },
});

export const getById = query({
  args: { id: v.id("suppliers") },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) return null;

    const supplier = await ctx.db.get(args.id);
    if (!supplier) return null;
    const supplierUser = await ctx.db.get(supplier.userId);
    return { ...supplier, user: supplierUser };
  },
});

export const getMyProfile = query({
  args: {},
  handler: async (ctx) => {
    const user = await getCurrentUser(ctx);
    if (!user) return null;

    return await ctx.db
      .query("suppliers")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .unique();
  },
});

export const create = mutation({
  args: {
    businessName: v.string(),
    category: v.string(),
    address: v.optional(v.string()),
    gstNumber: v.optional(v.string()),
    bankDetails: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = await requireRole(ctx, ["supplier", "admin"]);
    const existing = await ctx.db
      .query("suppliers")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .unique();
    if (existing) throw new Error("Supplier profile already exists");

    return await ctx.db.insert("suppliers", {
      ...args,
      userId: user._id,
      verificationStatus: "pending",
    });
  },
});

export const update = mutation({
  args: {
    id: v.id("suppliers"),
    businessName: v.optional(v.string()),
    category: v.optional(v.string()),
    address: v.optional(v.string()),
    gstNumber: v.optional(v.string()),
    bankDetails: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const supplier = await ctx.db.get(args.id);
    if (!supplier) throw new Error("Supplier not found");

    if (user.role !== "admin" && supplier.userId !== user._id) {
      throw new Error("Unauthorized");
    }

    const { id, ...updates } = args;
    await ctx.db.patch(id, updates);
    return id;
  },
});

export const verify = mutation({
  args: {
    id: v.id("suppliers"),
    status: v.union(v.literal("verified"), v.literal("rejected")),
  },
  handler: async (ctx, args) => {
    await requireRole(ctx, ["admin"]);
    await ctx.db.patch(args.id, { verificationStatus: args.status });
  },
});