import { pgTable, serial, integer, text, timestamp, unique } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { employeesTable } from "./employees";
import { lessonsTable } from "./courses";

export const lessonStatusEnum = ["not_started", "in_progress", "completed"] as const;
export type LessonStatus = typeof lessonStatusEnum[number];

export const lessonProgressTable = pgTable(
  "lesson_progress",
  {
    id: serial("id").primaryKey(),
    employeeId: integer("employee_id").references(() => employeesTable.id).notNull(),
    lessonId: integer("lesson_id").references(() => lessonsTable.id).notNull(),
    status: text("status").$type<LessonStatus>().notNull().default("not_started"),
    progressPct: integer("progress_pct").notNull().default(0),
    lastPositionSecs: integer("last_position_secs").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
  },
  (table) => [unique("uq_lesson_progress_employee_lesson").on(table.employeeId, table.lessonId)],
);

export const insertLessonProgressSchema = createInsertSchema(lessonProgressTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertLessonProgress = z.infer<typeof insertLessonProgressSchema>;
export type LessonProgress = typeof lessonProgressTable.$inferSelect;
