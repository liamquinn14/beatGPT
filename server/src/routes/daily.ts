import { Router } from "express";
import { z } from "zod";
import { db } from "../db/index.js";
import { optionalAuth, type AuthedRequest } from "../middleware/auth.js";

export const dailyRouter = Router();

function todayUtc(): string {
  return new Date().toISOString().slice(0, 10);
}

function hashString(s: string): number {
  let h = 0;
  for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h;
}

function getOrCreateDailyQuestionId(date: string): number {
  const existing = db.prepare("SELECT question_id FROM daily_challenge WHERE challenge_date = ?").get(date) as
    | { question_id: number }
    | undefined;
  if (existing) return existing.question_id;

  const ids = (db.prepare("SELECT id FROM questions ORDER BY id").all() as { id: number }[]).map((r) => r.id);
  if (ids.length === 0) throw new Error("No questions seeded yet");
  const chosen = ids[hashString(date) % ids.length];
  db.prepare("INSERT INTO daily_challenge (challenge_date, question_id) VALUES (?, ?)").run(date, chosen);
  return chosen;
}

dailyRouter.get("/", (req, res) => {
  const date = typeof req.query.date === "string" ? req.query.date : todayUtc();
  const questionId = getOrCreateDailyQuestionId(date);

  const question = db.prepare("SELECT id, category, prompt FROM questions WHERE id = ?").get(questionId) as
    | { id: number; category: string; prompt: string }
    | undefined;
  if (!question) {
    res.status(404).json({ error: "Daily question missing" });
    return;
  }
  const answers = db.prepare("SELECT id, text FROM answers WHERE question_id = ?").all(questionId) as {
    id: number;
    text: string;
  }[];
  for (let i = answers.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [answers[i], answers[j]] = [answers[j], answers[i]];
  }
  res.json({ date, ...question, answers });
});

const submitSchema = z.object({
  points: z.number().int().min(0).max(33),
  guestName: z.string().trim().min(1).max(24).optional(),
  date: z.string().optional(),
});

dailyRouter.post("/submit", optionalAuth, (req: AuthedRequest, res) => {
  const parsed = submitSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0].message });
    return;
  }
  const { points, guestName, date } = parsed.data;
  const challengeDate = date ?? todayUtc();

  try {
    db.prepare(
      "INSERT INTO daily_results (challenge_date, user_id, guest_name, points) VALUES (?, ?, ?, ?)"
    ).run(challengeDate, req.userId ?? null, req.userId ? null : guestName ?? "Guest", points);
  } catch (err) {
    res.status(409).json({ error: "You've already played today's challenge" });
    return;
  }

  if (req.userId) {
    db.prepare("UPDATE users SET last_daily_played = ? WHERE id = ?").run(challengeDate, req.userId);
  }

  res.json({ ok: true, date: challengeDate, points });
});
