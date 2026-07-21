import { Router } from "express";
import { db } from "../db/index.js";

export const leaderboardRouter = Router();

leaderboardRouter.get("/all-time", (req, res) => {
  const limit = Math.min(Number(req.query.limit) || 20, 100);
  const rows = db
    .prepare(
      `SELECT COALESCE(u.username, g.guest_name, 'Guest') as name,
              MAX(g.points) as bestPoints,
              MIN(g.rounds_played) as bestRounds,
              COUNT(*) as gamesPlayed,
              u.id IS NOT NULL as isRegistered
       FROM games g
       LEFT JOIN users u ON u.id = g.user_id
       GROUP BY COALESCE(u.id, g.guest_name || '-guest-' || g.id)
       ORDER BY bestPoints DESC, bestRounds ASC
       LIMIT ?`
    )
    .all(limit);
  res.json({ leaderboard: rows });
});

leaderboardRouter.get("/daily", (req, res) => {
  const date = typeof req.query.date === "string" ? req.query.date : new Date().toISOString().slice(0, 10);
  const limit = Math.min(Number(req.query.limit) || 20, 100);
  const rows = db
    .prepare(
      `SELECT COALESCE(u.username, dr.guest_name, 'Guest') as name, dr.points as points, dr.played_at as playedAt
       FROM daily_results dr
       LEFT JOIN users u ON u.id = dr.user_id
       WHERE dr.challenge_date = ?
       ORDER BY dr.points DESC, dr.played_at ASC
       LIMIT ?`
    )
    .all(date, limit);
  res.json({ date, leaderboard: rows });
});
