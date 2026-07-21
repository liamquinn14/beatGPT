import { Router } from "express";
import { z } from "zod";
import { db } from "../db/index.js";
import { scoreRound, MAX_ROUNDS, WIN_SCORE } from "../scoring.js";
import { optionalAuth, type AuthedRequest } from "../middleware/auth.js";

export const gameRouter = Router();

const roundSchema = z.object({
  questionId: z.number().int(),
  championId: z.number().int(),
  runnerUpIds: z.array(z.number().int()).length(3),
});

gameRouter.post("/round", (req, res) => {
  const parsed = roundSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0].message });
    return;
  }
  const { questionId, championId, runnerUpIds } = parsed.data;

  const answers = db
    .prepare("SELECT id, rank, text, explanation FROM answers WHERE question_id = ?")
    .all(questionId) as { id: number; rank: number; text: string; explanation: string | null }[];

  if (answers.length === 0) {
    res.status(404).json({ error: "Question not found" });
    return;
  }

  try {
    const result = scoreRound(answers, championId, runnerUpIds);
    const revealed = answers
      .map((a) => ({ id: a.id, text: a.text, rank: a.rank, explanation: a.explanation }))
      .sort((a, b) => a.rank - b.rank);
    res.json({ ...result, answers: revealed });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : "Invalid round submission" });
  }
});

const finishSchema = z.object({
  points: z.number().int().min(0),
  roundsPlayed: z.number().int().min(1).max(MAX_ROUNDS),
  guestName: z.string().trim().min(1).max(24).optional(),
  mode: z.string().max(24).optional(),
});

gameRouter.post("/finish", optionalAuth, (req: AuthedRequest, res) => {
  const parsed = finishSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0].message });
    return;
  }
  const { points, roundsPlayed, guestName, mode } = parsed.data;
  const won = points >= WIN_SCORE ? 1 : 0;

  db.prepare(
    "INSERT INTO games (user_id, guest_name, mode, rounds_played, points, won) VALUES (?, ?, ?, ?, ?, ?)"
  ).run(req.userId ?? null, req.userId ? null : guestName ?? "Guest", mode ?? "classic", roundsPlayed, points, won);

  if (req.userId && won) {
    const user = db.prepare("SELECT current_streak, best_streak FROM users WHERE id = ?").get(req.userId) as
      | { current_streak: number; best_streak: number }
      | undefined;
    const nextStreak = (user?.current_streak ?? 0) + 1;
    db.prepare("UPDATE users SET current_streak = ?, best_streak = MAX(best_streak, ?) WHERE id = ?").run(
      nextStreak,
      nextStreak,
      req.userId
    );
  } else if (req.userId && !won) {
    db.prepare("UPDATE users SET current_streak = 0 WHERE id = ?").run(req.userId);
  }

  res.json({ won, points, roundsPlayed });
});
