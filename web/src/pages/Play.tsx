import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import GameBoard from "../components/GameBoard";
import { api, type Question } from "../api/client";
import { useAuth } from "../state/AuthContext";

const MAX_ROUNDS = 7;
const WIN_SCORE = 99;

export default function Play() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [question, setQuestion] = useState<Question | null>(null);
  const [seenIds, setSeenIds] = useState<number[]>([]);
  const [points, setPoints] = useState(0);
  const [round, setRound] = useState(1);
  const [phase, setPhase] = useState<"loading" | "playing" | "finished">("loading");
  const [finishSummary, setFinishSummary] = useState<{ won: boolean } | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function loadQuestion(exclude: number[]) {
    setPhase("loading");
    try {
      const q = await api.randomQuestion({ exclude });
      setQuestion(q);
      setSeenIds((prev) => [...prev, q.id]);
      setPhase("playing");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't load a question.");
    }
  }

  useEffect(() => {
    loadQuestion([]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleSubmit(championId: number, runnerUpIds: number[]) {
    if (!question) throw new Error("No active question");
    const result = await api.submitRound(question.id, championId, runnerUpIds);
    setPoints((p) => p + result.points);
    return result;
  }

  async function handleNext() {
    const nextPoints = points; // already updated via handleSubmit
    const isOver = round >= MAX_ROUNDS || nextPoints >= WIN_SCORE;
    if (isOver) {
      const finish = await api.finishGame(nextPoints, round);
      setFinishSummary({ won: Boolean(finish.won) });
      setPhase("finished");
      return;
    }
    setRound((r) => r + 1);
    await loadQuestion(seenIds);
  }

  if (error) {
    return (
      <div className="page-narrow">
        <p className="error-text">{error}</p>
      </div>
    );
  }

  if (phase === "finished" && finishSummary) {
    return (
      <div className="page-narrow finish-card">
        <h2>{finishSummary.won ? "You beat the consensus! \u{1F3C6}" : "Game Over"}</h2>
        <p className="finish-score">{points} / 99 points in {round} round{round === 1 ? "" : "s"}</p>
        <p>{finishSummary.won ? "The world record is 3 rounds — can you match it?" : "Refresh your resolve and try again."}</p>
        {!user && <p className="muted">Log in next time to save your run to the leaderboard.</p>}
        <div className="finish-actions">
          <button
            className="primary-button"
            onClick={() => {
              setPoints(0);
              setRound(1);
              setSeenIds([]);
              setFinishSummary(null);
              loadQuestion([]);
            }}
          >
            Play Again
          </button>
          <button className="secondary-button" onClick={() => navigate("/leaderboard")}>
            View Leaderboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="page-narrow">
      <div className="game-hud">
        <span>Round {round} / {MAX_ROUNDS}</span>
        <span>Points: {points} / 99</span>
      </div>
      {phase === "loading" || !question ? (
        <p className="muted">Consulting the AI consensus…</p>
      ) : (
        <GameBoard question={question} onSubmit={handleSubmit} onNext={handleNext} nextLabel={round >= MAX_ROUNDS || points >= WIN_SCORE ? "See Results" : "Next Question"} />
      )}
    </div>
  );
}
