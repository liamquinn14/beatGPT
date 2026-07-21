import { Router } from "express";
import { z } from "zod";
import { db } from "../db/index.js";
import { buildConsensus, generateQuestionViaAi, configuredProviders } from "../ai/consensus.js";

export const adminRouter = Router();

function requireAdminKey(req: import("express").Request, res: import("express").Response): boolean {
  const key = process.env.ADMIN_KEY;
  if (!key) {
    res.status(503).json({ error: "Question generation is disabled: set ADMIN_KEY on the server to enable it" });
    return false;
  }
  if (req.headers["x-admin-key"] !== key) {
    res.status(401).json({ error: "Invalid admin key" });
    return false;
  }
  return true;
}

const generateSchema = z.object({ category: z.string().trim().min(2).max(60) });

// Generates a brand-new question by asking an AI model to invent the prompt
// and 8 candidate answers, then ranks those candidates via multi-model
// consensus and stores the result — this is the app's content-scaling path,
// used instead of hand-authoring more seed questions.
adminRouter.post("/generate-question", async (req, res) => {
  if (!requireAdminKey(req, res)) return;
  const parsed = generateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0].message });
    return;
  }

  if (configuredProviders().length === 0) {
    res.status(503).json({ error: "No AI providers are configured (set ANTHROPIC_API_KEY/OPENAI_API_KEY/GEMINI_API_KEY)" });
    return;
  }

  try {
    const generated = await generateQuestionViaAi(parsed.data.category);
    if (!generated || generated.answers.length !== 8) {
      res.status(502).json({ error: "AI did not return a usable question" });
      return;
    }
    const consensus = await buildConsensus(generated.prompt, generated.answers);

    const { lastInsertRowid: questionId } = db
      .prepare("INSERT INTO questions (category, prompt, source, models_used) VALUES (?, ?, 'ai-consensus', ?)")
      .run(parsed.data.category, generated.prompt, JSON.stringify(consensus.modelsUsed));

    const insertAnswer = db.prepare(
      "INSERT INTO answers (question_id, text, rank, consensus_score, explanation) VALUES (?, ?, ?, ?, ?)"
    );
    for (const a of consensus.answers) {
      insertAnswer.run(questionId, a.text, a.rank, a.score, a.explanation ?? null);
    }

    res.status(201).json({ questionId, prompt: generated.prompt, category: parsed.data.category, modelsUsed: consensus.modelsUsed });
  } catch (err) {
    res.status(502).json({ error: err instanceof Error ? err.message : "Question generation failed" });
  }
});

adminRouter.get("/providers", (req, res) => {
  if (!requireAdminKey(req, res)) return;
  res.json({ configured: configuredProviders().map((p) => p.id) });
});
