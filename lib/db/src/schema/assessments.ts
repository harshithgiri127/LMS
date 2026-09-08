import { pgTable, serial, integer, text, boolean, timestamp, numeric } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { employeesTable } from "./employees";
import { modulesTable } from "./courses";

export const difficultyEnum = ["easy", "medium", "hard"] as const;
export type Difficulty = typeof difficultyEnum[number];

export const assessmentsTable = pgTable("assessments", {
  id: serial("id").primaryKey(),
  moduleId: integer("module_id").references(() => modulesTable.id).notNull(),
  title: text("title").notNull(),
  totalQuestions: integer("total_questions").notNull().default(10),
  passMark: integer("pass_mark").notNull().default(75),
  durationMins: integer("duration_mins").notNull().default(30),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const questionsTable = pgTable("questions", {
  id: serial("id").primaryKey(),
  moduleId: integer("module_id").references(() => modulesTable.id).notNull(),
  assessmentId: integer("assessment_id").references(() => assessmentsTable.id),
  text: text("text").notNull(),
  options: text("options").array().notNull(),
  correctOption: integer("correct_option").notNull(),
  explanation: text("explanation").notNull().default(""),
  difficulty: text("difficulty").$type<Difficulty>().notNull().default("medium"),
  isPkt: boolean("is_pkt").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const pktSessionsTable = pgTable("pkt_sessions", {
  id: serial("id").primaryKey(),
  employeeId: integer("employee_id").references(() => employeesTable.id).notNull(),
  moduleId: integer("module_id").references(() => modulesTable.id).notNull(),
  score: numeric("score", { precision: 5, scale: 2 }),
  totalQuestions: integer("total_questions").notNull(),
  correct: integer("correct").notNull().default(0),
  startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
  completedAt: timestamp("completed_at", { withTimezone: true }),
});

export const pktAnswersTable = pgTable("pkt_answers", {
  id: serial("id").primaryKey(),
  sessionId: integer("session_id").references(() => pktSessionsTable.id).notNull(),
  questionId: integer("question_id").references(() => questionsTable.id).notNull(),
  selectedOption: integer("selected_option").notNull(),
  isCorrect: boolean("is_correct").notNull(),
  answeredAt: timestamp("answered_at", { withTimezone: true }).notNull().defaultNow(),
});

export const assessmentAttemptsTable = pgTable("assessment_attempts", {
  id: serial("id").primaryKey(),
  employeeId: integer("employee_id").references(() => employeesTable.id).notNull(),
  assessmentId: integer("assessment_id").references(() => assessmentsTable.id).notNull(),
  score: integer("score").notNull(),
  passed: boolean("passed").notNull(),
  completedAt: timestamp("completed_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertAssessmentSchema = createInsertSchema(assessmentsTable).omit({ id: true, createdAt: true, updatedAt: true });
export const insertQuestionSchema = createInsertSchema(questionsTable).omit({ id: true, createdAt: true });
export const insertPktSessionSchema = createInsertSchema(pktSessionsTable).omit({ id: true });

export type InsertAssessment = z.infer<typeof insertAssessmentSchema>;
export type InsertQuestion = z.infer<typeof insertQuestionSchema>;
export type InsertPktSession = z.infer<typeof insertPktSessionSchema>;
export type Assessment = typeof assessmentsTable.$inferSelect;
export type Question = typeof questionsTable.$inferSelect;
export type PktSession = typeof pktSessionsTable.$inferSelect;
export type PktAnswer = typeof pktAnswersTable.$inferSelect;
