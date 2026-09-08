import { pgTable, serial, integer, text, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { employeesTable } from "./employees";

export const notificationTypeEnum = ["announcement", "new_video", "assessment_due", "certificate_earned", "sop_update", "general"] as const;
export type NotificationType = typeof notificationTypeEnum[number];

export const notificationsTable = pgTable("notifications", {
  id: serial("id").primaryKey(),
  employeeId: integer("employee_id").references(() => employeesTable.id).notNull(),
  title: text("title").notNull(),
  body: text("body").notNull(),
  type: text("type").$type<NotificationType>().notNull().default("general"),
  isRead: boolean("is_read").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const announcementPriorityEnum = ["low", "medium", "high", "urgent"] as const;
export type AnnouncementPriority = typeof announcementPriorityEnum[number];

export const announcementsTable = pgTable("announcements", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  body: text("body").notNull(),
  priority: text("priority").$type<AnnouncementPriority>().notNull().default("medium"),
  category: text("category"),
  createdBy: integer("created_by").references(() => employeesTable.id),
  expiresAt: timestamp("expires_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertNotificationSchema = createInsertSchema(notificationsTable).omit({ id: true, createdAt: true });
export const insertAnnouncementSchema = createInsertSchema(announcementsTable).omit({ id: true, createdAt: true });

export type InsertNotification = z.infer<typeof insertNotificationSchema>;
export type InsertAnnouncement = z.infer<typeof insertAnnouncementSchema>;
export type Notification = typeof notificationsTable.$inferSelect;
export type Announcement = typeof announcementsTable.$inferSelect;
