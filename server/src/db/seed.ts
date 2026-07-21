import { db } from "./index.js";
import { seedQuestions } from "../data/seedQuestions.js";

const existing = db.prepare("SELECT COUNT(*) as count FROM questions").get() as { count: number };
if (existing.count > 0) {
  console.log(`Database already has ${existing.count} questions — skipping seed. Delete server/data/beatgpt.sqlite to reseed.`);
  process.exit(0);
}

const insertQuestion = db.prepare(
  "INSERT INTO questions (category, prompt, source) VALUES (?, ?, 'seed')"
);
const insertAnswer = db.prepare(
  "INSERT INTO answers (question_id, text, rank, explanation) VALUES (?, ?, ?, ?)"
);

const insertAll = db.transaction(() => {
  for (const q of seedQuestions) {
    const { lastInsertRowid } = insertQuestion.run(q.category, q.prompt);
    for (const a of q.answers) {
      insertAnswer.run(lastInsertRowid, a.text, a.rank, a.explanation ?? null);
    }
  }
});

insertAll();
console.log(`Seeded ${seedQuestions.length} questions across ${new Set(seedQuestions.map((q) => q.category)).size} categories.`);
