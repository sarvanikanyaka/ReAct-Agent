import { Router, type IRouter } from "express";
import { db, agentSessionsTable, agentStepsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import {
  RunAgentBody,
  GetAgentSessionParams,
  DeleteAgentSessionParams,
} from "@workspace/api-zod";
import { runReActAgent } from "../lib/react-agent";
import { logger } from "../lib/logger";

const router: IRouter = Router();

// POST /agent/run — SSE stream
router.post("/agent/run", async (req, res): Promise<void> => {
  const parsed = RunAgentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { question } = parsed.data;

  // Create session
  const [session] = await db
    .insert(agentSessionsTable)
    .values({ question, status: "running" })
    .returning();

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();

  const send = (data: unknown) => {
    res.write(`data: ${JSON.stringify(data)}\n\n`);
  };

  try {
    for await (const step of runReActAgent(question)) {
      // Persist step to DB
      const [dbStep] = await db
        .insert(agentStepsTable)
        .values({
          sessionId: session.id,
          type: step.type,
          content: step.content,
          tool: step.tool ?? null,
          toolInput: step.toolInput ?? null,
        })
        .returning();

      send({ type: "step", step: dbStep });
    }

    // Mark session complete
    await db
      .update(agentSessionsTable)
      .set({ status: "completed" })
      .where(eq(agentSessionsTable.id, session.id));

    send({ type: "done", sessionId: session.id });
  } catch (err) {
    logger.error({ err, sessionId: session.id }, "Agent run failed");

    await db
      .update(agentSessionsTable)
      .set({ status: "failed" })
      .where(eq(agentSessionsTable.id, session.id));

    send({ type: "error", error: "Agent encountered an error. Please try again." });
  }

  res.end();
});

// GET /agent/sessions
router.get("/agent/sessions", async (_req, res): Promise<void> => {
  const sessions = await db
    .select()
    .from(agentSessionsTable)
    .orderBy(agentSessionsTable.createdAt);
  res.json(sessions.reverse());
});

// GET /agent/sessions/:id
router.get("/agent/sessions/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = GetAgentSessionParams.safeParse({ id: parseInt(raw, 10) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [session] = await db
    .select()
    .from(agentSessionsTable)
    .where(eq(agentSessionsTable.id, params.data.id));

  if (!session) {
    res.status(404).json({ error: "Session not found" });
    return;
  }

  const steps = await db
    .select()
    .from(agentStepsTable)
    .where(eq(agentStepsTable.sessionId, session.id))
    .orderBy(agentStepsTable.createdAt);

  res.json({ ...session, steps });
});

// DELETE /agent/sessions/:id
router.delete("/agent/sessions/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = DeleteAgentSessionParams.safeParse({ id: parseInt(raw, 10) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [deleted] = await db
    .delete(agentSessionsTable)
    .where(eq(agentSessionsTable.id, params.data.id))
    .returning();

  if (!deleted) {
    res.status(404).json({ error: "Session not found" });
    return;
  }

  res.sendStatus(204);
});

export default router;
