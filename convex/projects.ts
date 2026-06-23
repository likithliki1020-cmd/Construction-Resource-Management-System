import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { getCurrentUser, requireUser, requireRole } from "./lib/helpers";
import { projectStatusValidator } from "./lib/validators";

export const list = query({
  args: { status: v.optional(projectStatusValidator) },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) return [];

    let projects = await ctx.db.query("projects").collect();
    if (args.status)
      projects = projects.filter((p) => p.status === args.status);

    const users = await ctx.db.query("users").collect();
    const userMap = new Map(users.map((u) => [u._id, u]));

    return projects.map((p) => ({ ...p, manager: userMap.get(p.managerId) }));
  },
});

export const getById = query({
  args: { id: v.id("projects") },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) return null;

    const project = await ctx.db.get(args.id);
    if (!project) return null;

    const [phases, manager] = await Promise.all([
      ctx.db
        .query("projectPhases")
        .withIndex("by_project", (q) => q.eq("projectId", args.id))
        .collect(),
      ctx.db.get(project.managerId),
    ]);

    return { ...project, phases, manager };
  },
});

export const create = mutation({
  args: {
    name: v.string(),
    description: v.optional(v.string()),
    managerId: v.id("users"),
    startDate: v.string(),
    endDate: v.optional(v.string()),
    budget: v.optional(v.number()),
    location: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await requireRole(ctx, ["admin", "project_manager"]);
    return await ctx.db.insert("projects", { ...args, status: "planning" });
  },
});

export const update = mutation({
  args: {
    id: v.id("projects"),
    name: v.optional(v.string()),
    description: v.optional(v.string()),
    status: v.optional(projectStatusValidator),
    endDate: v.optional(v.string()),
    budget: v.optional(v.number()),
    location: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await requireRole(ctx, ["admin", "project_manager"]);
    const { id, ...updates } = args;
    await ctx.db.patch(id, updates);
    return id;
  },
});

export const addPhase = mutation({
  args: {
    projectId: v.id("projects"),
    name: v.string(),
    startDate: v.optional(v.string()),
    endDate: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await requireRole(ctx, ["admin", "project_manager"]);
    return await ctx.db.insert("projectPhases", {
      ...args,
      status: "pending",
    });
  },
});

export const updatePhaseStatus = mutation({
  args: {
    id: v.id("projectPhases"),
    status: v.union(
      v.literal("pending"),
      v.literal("active"),
      v.literal("completed")
    ),
  },
  handler: async (ctx, args) => {
    await requireRole(ctx, ["admin", "project_manager"]);
    await ctx.db.patch(args.id, { status: args.status });
  },
});

export const getStats = query({
  args: {},
  handler: async (ctx) => {
    const user = await getCurrentUser(ctx);
    if (!user)
      return { total: 0, active: 0, delayed: 0, critical: 0, completed: 0 };

    const projects = await ctx.db.query("projects").collect();
    return {
      total: projects.length,
      active: projects.filter(
        (p) => p.status === "active" || p.status === "on_track"
      ).length,
      delayed: projects.filter((p) => p.status === "delayed").length,
      critical: projects.filter((p) => p.status === "critical").length,
      completed: projects.filter((p) => p.status === "completed").length,
    };
  },
});
