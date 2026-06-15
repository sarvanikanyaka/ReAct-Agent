import { pgTable, serial, text, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const agentSessionsTable = pgTable("agent_sessions", {
  id: serial("id").primaryKey(),
  question: text("question").notNull(),
  status: text("status").notNull().default("running"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const agentStepsTable = pgTable("agent_steps", {
  id: serial("id").primaryKey(),
  sessionId: integer("session_id").notNull().references(() => agentSessionsTable.id, { onDelete: "cascade" }),
  type: text("type").notNull(),
  content: text("content").notNull(),
  tool: text("tool"),
  toolInput: text("tool_input"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertAgentSessionSchema = createInsertSchema(agentSessionsTable).omit({ id: true, createdAt: true });
export const insertAgentStepSchema = createInsertSchema(agentStepsTable).omit({ id: true, createdAt: true });

export type InsertAgentSession = z.infer<typeof insertAgentSessionSchema>;
export type AgentSession = typeof agentSessionsTable.$inferSelect;
export type InsertAgentStep = z.infer<typeof insertAgentStepSchema>;
export type AgentStep = typeof agentStepsTable.$inferSelect;
