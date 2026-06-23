import { v } from "convex/values";

export const roleValidator = v.union(
  v.literal("admin"),
  v.literal("project_manager"),
  v.literal("engineer"),
  v.literal("supplier")
);

export const orderStatusValidator = v.union(
  v.literal("pending"),
  v.literal("accepted"),
  v.literal("rejected"),
  v.literal("in_transit"),
  v.literal("delivered"),
  v.literal("cancelled")
);

export const invoiceStatusValidator = v.union(
  v.literal("submitted"),
  v.literal("under_review"),
  v.literal("approved"),
  v.literal("paid"),
  v.literal("overdue"),
  v.literal("rejected")
);

export const projectStatusValidator = v.union(
  v.literal("planning"),
  v.literal("active"),
  v.literal("on_track"),
  v.literal("delayed"),
  v.literal("critical"),
  v.literal("completed")
);

export const paginationValidator = {
  limit: v.optional(v.number()),
};