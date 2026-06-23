import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";
import { roleValidator } from "./lib/validators";

export const me = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;

    const user = await ctx.db.get(userId);
    if (!user) return null;

    return {
      _id: user._id,
      email: user.email ?? "",
      name: user.name ?? "User",
      role: user.role ?? "engineer",
      isActive: user.isActive ?? true,
      companyName: user.companyName,
      avatarUrl: user.avatarUrl,
      phone: user.phone,
    };
  },
});

export const list = query({
  args: {
    role: v.optional(roleValidator),
    isActive: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];

    let users = await ctx.db.query("users").collect();
    if (args.role) users = users.filter((u) => u.role === args.role);
    if (args.isActive !== undefined)
      users = users.filter((u) => (u.isActive ?? true) === args.isActive);
    return users;
  },
});

export const getById = query({
  args: { id: v.id("users") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;
    return await ctx.db.get(args.id);
  },
});

export const upsertFromAuth = mutation({
  args: {
    name: v.string(),
    email: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Unauthenticated");

    const user = await ctx.db.get(userId);
    if (!user) throw new Error("User not found");

    await ctx.db.patch(userId, {
      name: user.name ?? args.name,
      role: user.role ?? "engineer",
      isActive: user.isActive ?? true,
    });

    return userId;
  },
});

export const update = mutation({
  args: {
    id: v.id("users"),
    name: v.optional(v.string()),
    phone: v.optional(v.string()),
    companyName: v.optional(v.string()),
    role: v.optional(roleValidator),
    isActive: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Unauthenticated");

    const currentUser = await ctx.db.get(userId);
    if (!currentUser) throw new Error("User not found");

    const { id, ...updates } = args;

    if (currentUser.role !== "admin" && userId !== id) {
      throw new Error("Unauthorized");
    }

    await ctx.db.patch(id, updates);
    return id;
  },
});

export const remove = mutation({
  args: { id: v.id("users") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Unauthenticated");

    const currentUser = await ctx.db.get(userId);
    if (currentUser?.role !== "admin") throw new Error("Unauthorized");

    await ctx.db.patch(args.id, { isActive: false });
  },
});

export const activate = mutation({
  args: { id: v.id("users") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Unauthenticated");

    const currentUser = await ctx.db.get(userId);
    if (currentUser?.role !== "admin") throw new Error("Unauthorized");

    await ctx.db.patch(args.id, { isActive: true });
  },
});

export const create = mutation({
  args: {
    name: v.string(),
    email: v.string(),
    role: roleValidator,
    phone: v.optional(v.string()),
    companyName: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Unauthenticated");

    const currentUser = await ctx.db.get(userId);
    if (currentUser?.role !== "admin") throw new Error("Unauthorized");

    const existing = await ctx.db
      .query("users")
      .withIndex("email", (q) => q.eq("email", args.email))
      .unique();
    if (existing) throw new Error("User already exists");

    return await ctx.db.insert("users", {
      name: args.name,
      email: args.email,
      role: args.role,
      phone: args.phone,
      companyName: args.companyName,
      isActive: true,
    });
  },
});

