import { Router } from "express";
import { db } from "../db/index.js";

export const questionsRouter = Router();

interface QuestionRow {
  id: number;
  category: string;
  prompt: string;
}
interface AnswerRow {
  id: number;
  text: string;
}

function serializeQuestion(question: QuestionRow) {
  const answers = db
    .prepare("SELECT id, text FROM answers WHERE question_id = ?")
    .all(question.id) as AnswerRow[];
  // shuffle so the client never learns anything from array order
  for (let i = answers.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [answers[i], answers[j]] = [answers[j], answers[i]];
  }
  return { id: question.id, category: question.category, prompt: question.prompt, answers };
}

questionsRouter.get("/categories", (_req, res) => {
  const rows = db.prepare("SELECT DISTINCT category FROM questions ORDER BY category").all() as { category: string }[];
  res.json({ categories: rows.map((r) => r.category) });
});

questionsRouter.get("/random", (req, res) => {
  const category = typeof req.query.category === "string" ? req.query.category : undefined;
  const exclude = typeof req.query.exclude === "string"
    ? req.query.exclude.split(",").map(Number).filter((n) => !Number.isNaN(n))
    : [];

  let query = "SELECT id, category, prompt FROM questions";
  const params: unknown[] = [];
  const clauses: string[] = [];
  if (category) {
    clauses.push("category = ?");
    params.push(category);
  }
  if (exclude.length > 0) {
    clauses.push(`id NOT IN (${exclude.map(() => "?").join(",")})`);
    params.push(...exclude);
  }
  if (clauses.length) query += " WHERE " + clauses.join(" AND ");
  query += " ORDER BY RANDOM() LIMIT 1";

  const question = db.prepare(query).get(...params) as QuestionRow | undefined;
  if (!question) {
    res.status(404).json({ error: "No questions available for that filter" });
    return;
  }
  res.json(serializeQuestion(question));
});
