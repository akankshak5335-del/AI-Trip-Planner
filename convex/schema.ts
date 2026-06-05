import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export const ADMIN_ID = "user_3BGIKCMKuVqGUfHBquhfWjAycK6";

export default defineSchema({
  UserTable: defineTable({
    name: v.string(),
    imageUrl: v.string(),
    email: v.string(),
    subscription: v.optional(v.string()),
    role: v.optional(v.union(v.literal("admin"), v.literal("user"))),
    suspended: v.optional(v.boolean()),
  }).searchIndex("by_email", { searchField: "email" }),

  TripDetailTable: defineTable({
    tripId: v.string(),
    tripDetail: v.any(),
    uid: v.id("UserTable"),
    shareToken: v.optional(v.string()),
  }).index("by_tripId", ["tripId"]).index("by_uid", ["uid"]).index("by_shareToken", ["shareToken"]),
});