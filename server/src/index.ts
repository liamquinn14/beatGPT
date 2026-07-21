import "dotenv/config";
import express from "express";
import cors from "cors";
import "./db/index.js";
import { authRouter } from "./routes/auth.js";
import { questionsRouter } from "./routes/questions.js";
import { gameRouter } from "./routes/game.js";
import { leaderboardRouter } from "./routes/leaderboard.js";
import { dailyRouter } from "./routes/daily.js";
import { adminRouter } from "./routes/admin.js";
import { configuredProviders } from "./ai/consensus.js";

const app = express();
app.use(cors({ origin: process.env.CLIENT_ORIGIN || "http://localhost:5173" }));
app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, aiProviders: configuredProviders().map((p) => p.id) });
});

app.use("/api/auth", authRouter);
app.use("/api/questions", questionsRouter);
app.use("/api/game", gameRouter);
app.use("/api/leaderboard", leaderboardRouter);
app.use("/api/daily", dailyRouter);
app.use("/api/admin", adminRouter);

app.use((req, res) => {
  res.status(404).json({ error: `No route for ${req.method} ${req.path}` });
});

const port = Number(process.env.PORT) || 4000;
app.listen(port, () => {
  const providers = configuredProviders();
  console.log(`BeatGPT server listening on http://localhost:${port}`);
  console.log(
    providers.length > 0
      ? `AI consensus providers active: ${providers.map((p) => p.id).join(", ")}`
      : "No AI providers configured — running in demo consensus mode (see server/.env.example)"
  );
});
