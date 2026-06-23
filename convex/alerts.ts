import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { getCurrentUser, requireUser, requireRole } from "./lib/helpers";

export const list = query({
  args: {
    isResolved: v.optional(v.boolean()),
    type: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) return [];

    let alerts = await ctx.db.query("alerts").collect();

    if (args.isResolved !== undefined)
      alerts = alerts.filter((a) => a.isResolved === args.isResolved);
    if (args.type)
      alerts = alerts.filter((a) => a.type === args.type);

    return alerts.sort((a, b) => b._creationTime - a._creationTime);
  },
});

export const getUnreadCount = query({
  args: {},
  handler: async (ctx) => {
    const user = await getCurrentUser(ctx);
    if (!user) return 0;

    const alerts = await ctx.db.query("alerts").collect();
    return alerts.filter((a) => !a.isRead && !a.isResolved).length;
  },
});

export const markRead = mutation({
  args: { id: v.id("alerts") },
  handler: async (ctx, args) => {
    await requireUser(ctx);
    await ctx.db.patch(args.id, { isRead: true });
  },
});

export const resolve = mutation({
  args: { id: v.id("alerts") },
  handler: async (ctx, args) => {
    await requireRole(ctx, ["admin", "engineer"]);
    await ctx.db.patch(args.id, { isRead: true, isResolved: true });
  },
});

export const markAllRead = mutation({
  args: {},
  handler: async (ctx) => {
    await requireUser(ctx);
    const alerts = await ctx.db.query("alerts").collect();
    await Promise.all(
      alerts
        .filter((a) => !a.isRead)
        .map((a) => ctx.db.patch(a._id, { isRead: true }))
    );
  },
});