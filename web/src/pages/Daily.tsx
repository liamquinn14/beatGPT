import { useEffect, useState } from "react";
import GameBoard from "../components/GameBoard";
import { api, type Question } from "../api/client";
import { useAuth } from "../state/AuthContext";

export default function Daily() {
  const { user } = useAuth();
  const [question, setQuestion] = useState<(Question & { date: string }) | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [finalPoints, setFinalPoints] = useState<number | null>(null);
  const [leaderboard, setLeaderboard] = useState<{ name: string; points: number }[] | null>(null);

  useEffect(() => {
    api
      .dailyChallenge()
      .then(setQuestion)
      .catch((err) => setError(err instanceof Error ? err.message : "Couldn't load today's challenge."));
  }, []);

  async function handleSubmit(championId: number, runnerUpIds: number[]) {
    if (!question) throw new Error("No active question");
    const result = await api.submitRound(question.id, championId, runnerUpIds);
    setFinalPoints(result.points);
    try {
      await api.submitDaily(result.points);
      const board = await api.leaderboardDaily(question.date);
      setLeaderboard(board.leaderboard);
    } catch {
      // already played today, or submit failed — still show the round result
    }
    return result;
  }

  if (error) return <div className="page-narrow error-text">{error}</div>;
  if (!question) return <div className="page-narrow muted">Loading today's challenge…</div>;

  return (
    <div className="page-narrow">
      <div className="game-hud">
        <span>Daily Challenge — {question.date}</span>
        <span>One question, everyone plays the same one.</span>
      </div>
      <GameBoard question={question} onSubmit={handleSubmit} />
      {finalPoints !== null && (
        <div className="round-summary">
          <p>Today's score: {finalPoints} / 33</p>
          {!user && <p className="muted">Log in to have future daily runs saved under your name.</p>}
          {leaderboard && (
            <div className="mini-leaderboard">
              <h3>Today's Leaderboard</h3>
              <ol>
                {leaderboard.slice(0, 10).map((row, i) => (
                  <li key={i}>
                    {row.name} — {row.points} pts
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
