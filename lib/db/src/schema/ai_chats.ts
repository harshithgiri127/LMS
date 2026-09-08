import { pgTable, serial, integer, text, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { employeesTable } from "./employees";

export const aiChatsTable = pgTable("ai_chats", {
  id: serial("id").primaryKey(),
  employeeId: integer("employee_id").references(() => employeesTable.id).notNull(),
  sessionId: text("session_id").notNull(),
  role: text("role").$type<"user" | "assistant">().notNull(),
  message: text("message").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertAiChatSchema = createInsertSchema(aiChatsTable).omit({ id: true, createdAt: true });
export type InsertAiChat = z.infer<typeof insertAiChatSchema>;
export type AiChat = typeof aiChatsTable.$inferSelect;
