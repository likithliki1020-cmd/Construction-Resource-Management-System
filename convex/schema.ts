import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { authTables } from "@convex-dev/auth/server";

export default defineSchema({
  ...authTables,

  users: defineTable({
    name: v.optional(v.string()),
    image: v.optional(v.string()),
    email: v.optional(v.string()),
    emailVerificationTime: v.optional(v.number()),
    phone: v.optional(v.string()),
    phoneVerificationTime: v.optional(v.number()),
    isAnonymous: v.optional(v.boolean()),
    // Our custom fields
    role: v.optional(
      v.union(
        v.literal("admin"),
        v.literal("project_manager"),
        v.literal("engineer"),
        v.literal("supplier")
      )
    ),
    isActive: v.optional(v.boolean()),
    companyName: v.optional(v.string()),
    avatarUrl: v.optional(v.string()),
  })
    .index("email", ["email"])
    .index("phone", ["phone"])
    .index("by_role", ["role"]),

  materialCategories: defineTable({
    name: v.string(),
    description: v.optional(v.string()),
    unit: v.string(),
  }),

  materials: defineTable({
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
    isActive: v.boolean(),
  })
    .index("by_category", ["categoryId"])
    .index("by_sku", ["sku"]),

  projects: defineTable({
    name: v.string(),
    description: v.optional(v.string()),
    managerId: v.id("users"),
    status: v.union(
      v.literal("planning"),
      v.literal("active"),
      v.literal("on_track"),
      v.literal("delayed"),
      v.literal("critical"),
      v.literal("completed")
    ),
    startDate: v.string(),
    endDate: v.optional(v.string()),
    budget: v.optional(v.number()),
    location: v.optional(v.string()),
  }).index("by_manager", ["managerId"]),

  projectPhases: defineTable({
    projectId: v.id("projects"),
    name: v.string(),
    status: v.union(
      v.literal("pending"),
      v.literal("active"),
      v.literal("completed")
    ),
    startDate: v.optional(v.string()),
    endDate: v.optional(v.string()),
  }).index("by_project", ["projectId"]),

  suppliers: defineTable({
    userId: v.id("users"),
    businessName: v.string(),
    category: v.string(),
    address: v.optional(v.string()),
    gstNumber: v.optional(v.string()),
    bankDetails: v.optional(v.string()),
    verificationStatus: v.union(
      v.literal("pending"),
      v.literal("verified"),
      v.literal("rejected")
    ),
    rating: v.optional(v.number()),
  })
    .index("by_user", ["userId"])
    .index("by_status", ["verificationStatus"]),

  orders: defineTable({
    orderNumber: v.string(),
    projectId: v.id("projects"),
    supplierId: v.id("suppliers"),
    createdBy: v.id("users"),
    status: v.union(
      v.literal("pending"),
      v.literal("accepted"),
      v.literal("rejected"),
      v.literal("in_transit"),
      v.literal("delivered"),
      v.literal("cancelled")
    ),
    expectedDelivery: v.optional(v.string()),
    actualDelivery: v.optional(v.string()),
    totalAmount: v.number(),
    notes: v.optional(v.string()),
  })
    .index("by_project", ["projectId"])
    .index("by_supplier", ["supplierId"])
    .index("by_status", ["status"]),

  orderItems: defineTable({
    orderId: v.id("orders"),
    materialId: v.id("materials"),
    quantity: v.number(),
    unitPrice: v.number(),
    totalPrice: v.number(),
  }).index("by_order", ["orderId"]),

  transactions: defineTable({
    type: v.union(
      v.literal("issue"),
      v.literal("receive"),
      v.literal("adjustment")
    ),
    materialId: v.id("materials"),
    quantity: v.number(),
    projectId: v.optional(v.id("projects")),
    orderId: v.optional(v.id("orders")),
    performedBy: v.id("users"),
    previousStock: v.number(),
    newStock: v.number(),
    reason: v.optional(v.string()),
    notes: v.optional(v.string()),
  })
    .index("by_material", ["materialId"])
    .index("by_project", ["projectId"])
    .index("by_type", ["type"]),

  invoices: defineTable({
    invoiceNumber: v.string(),
    orderId: v.id("orders"),
    supplierId: v.id("suppliers"),
    amount: v.number(),
    taxAmount: v.optional(v.number()),
    totalAmount: v.number(),
    status: v.union(
      v.literal("submitted"),
      v.literal("under_review"),
      v.literal("approved"),
      v.literal("paid"),
      v.literal("overdue"),
      v.literal("rejected")
    ),
    dueDate: v.string(),
    paidDate: v.optional(v.string()),
    fileUrl: v.optional(v.string()),
    notes: v.optional(v.string()),
  })
    .index("by_order", ["orderId"])
    .index("by_supplier", ["supplierId"])
    .index("by_status", ["status"]),

  alerts: defineTable({
    type: v.union(
      v.literal("low_stock"),
      v.literal("critical_stock"),
      v.literal("order_update"),
      v.literal("payment_due"),
      v.literal("delivery_update")
    ),
    title: v.string(),
    message: v.string(),
    materialId: v.optional(v.id("materials")),
    orderId: v.optional(v.id("orders")),
    targetRole: v.optional(v.string()),
    isRead: v.boolean(),
    isResolved: v.boolean(),
  })
    .index("by_type", ["type"])
    .index("by_resolved", ["isResolved"]),

  files: defineTable({
    fileName: v.string(),
    fileUrl: v.string(),
    fileKey: v.string(),
    fileSize: v.number(),
    mimeType: v.string(),
    uploadedBy: v.id("users"),
    entityType: v.string(),
    entityId: v.string(),
  }).index("by_entity", ["entityType", "entityId"]),
});