import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { getCurrentUser, requireUser } from "./lib/helpers";

export const save = mutation({
  args: {
    fileName: v.string(),
    fileUrl: v.string(),
    fileKey: v.string(),
    fileSize: v.number(),
    mimeType: v.string(),
    entityType: v.string(),
    entityId: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    return await ctx.db.insert("files", { ...args, uploadedBy: user._id });
  },
});

export const getByEntity = query({
  args: { entityType: v.string(), entityId: v.string() },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) return [];

    return await ctx.db
      .query("files")
      .withIndex("by_entity", (q) =>
        q
          .eq("entityType", args.entityType)
          .eq("entityId", args.entityId)
      )
      .collect();
  },
});

export const remove = mutation({
  args: { id: v.id("files") },
  handler: async (ctx, args) => {
    await requireUser(ctx);
    await ctx.db.delete(args.id);
  },
});