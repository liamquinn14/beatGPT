import { useEffect, useState } from "react";
import type { Answer, Question, RevealedAnswer, RoundResult } from "../api/client";

interface GameBoardProps {
  question: Question;
  onSubmit: (championId: number, runnerUpIds: number[]) => Promise<RoundResult>;
  onNext?: () => void;
  nextLabel?: string;
  submitLabel?: string;
}

function tileClass(revealed: RevealedAnswer[] | null, id: number): string {
  if (!revealed) return "";
  const rank = revealed.find((r) => r.id === id)?.rank;
  if (rank === undefined) return "";
  if (rank === 1) return "tile-gold";
  if (rank <= 4) return "tile-silver";
  return "tile-weak";
}

export default function GameBoard({
  question,
  onSubmit,
  onNext,
  nextLabel = "Next Question",
  submitLabel = "Submit Answers",
}: GameBoardProps) {
  const [pool, setPool] = useState<Answer[]>(question.answers);
  const [champion, setChampion] = useState<Answer | null>(null);
  const [runnersUp, setRunnersUp] = useState<Answer[]>([]);
  const [result, setResult] = useState<RoundResult | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    setPool(question.answers);
    setChampion(null);
    setRunnersUp([]);
    setResult(null);
    setNotice(null);
  }, [question.id]);

  const revealed = result?.answers ?? null;

  function flash(message: string) {
    setNotice(message);
    window.setTimeout(() => setNotice((cur) => (cur === message ? null : cur)), 1800);
  }

  function pickFromPool(answer: Answer) {
    if (result) return;
    if (!champion) {
      setChampion(answer);
      setPool((p) => p.filter((a) => a.id !== answer.id));
    } else if (runnersUp.length < 3) {
      setRunnersUp((r) => [...r, answer]);
      setPool((p) => p.filter((a) => a.id !== answer.id));
    } else {
      flash("Champion and Runners-Up are both full — remove one first.");
    }
  }

  function returnChampion() {
    if (result || !champion) return;
    setPool((p) => [...p, champion]);
    setChampion(null);
  }

  function returnRunnerUp(answer: Answer) {
    if (result) return;
    setRunnersUp((r) => r.filter((a) => a.id !== answer.id));
    setPool((p) => [...p, answer]);
  }

  async function handleSubmit() {
    if (!champion || runnersUp.length !== 3 || submitting) return;
    setSubmitting(true);
    try {
      const res = await onSubmit(
        champion.id,
        runnersUp.map((a) => a.id)
      );
      setResult(res);
    } catch (err) {
      flash(err instanceof Error ? err.message : "Something went wrong submitting your answers.");
    } finally {
      setSubmitting(false);
    }
  }

  function earnedFor(id: number): number | null {
    return result?.breakdown.find((b) => b.id === id)?.earned ?? null;
  }

  return (
    <div className="game-board">
      <div className="question-card">
        <div className="question-eyebrow">{question.category}</div>
        <p className="question-text">{question.prompt}</p>
      </div>

      <div className="label">What's the AI consensus's #1 answer?</div>
      <div className="drop-zone champion-zone">
        {champion ? (
          <button
            className={`tile champion-tile ${tileClass(revealed, champion.id)}`}
            onClick={() => returnChampion()}
            disabled={!!result}
          >
            {champion.text}
            {earnedFor(champion.id) !== null && <span className="earned">+{earnedFor(champion.id)}</span>}
          </button>
        ) : (
          <div className="zone-placeholder">Tap an answer below to crown it champion</div>
        )}
      </div>

      <div className="label">What are the three runner-up answers?</div>
      <div className="drop-zone runners-zone">
        {runnersUp.map((a) => (
          <button
            key={a.id}
            className={`tile ${tileClass(revealed, a.id)}`}
            onClick={() => returnRunnerUp(a)}
            disabled={!!result}
          >
            {a.text}
            {earnedFor(a.id) !== null && <span className="earned">+{earnedFor(a.id)}</span>}
          </button>
        ))}
        {Array.from({ length: 3 - runnersUp.length }).map((_, i) => (
          <div key={i} className="zone-placeholder small">
            Slot {runnersUp.length + i + 1}
          </div>
        ))}
      </div>

      <div className="label">Answer Choices</div>
      <div className="choices-grid">
        {pool.map((a) => (
          <button key={a.id} className={`tile ${tileClass(revealed, a.id)}`} onClick={() => pickFromPool(a)}>
            {a.text}
          </button>
        ))}
      </div>

      {notice && <div className="notice">{notice}</div>}

      {!result && (
        <button
          className="primary-button"
          disabled={!champion || runnersUp.length !== 3 || submitting}
          onClick={handleSubmit}
        >
          {submitting ? "Consulting the consensus…" : submitLabel}
        </button>
      )}

      {result && (
        <div className="round-summary">
          <div className="round-points">
            +{result.points} points{result.perfectRound && " — PERFECT ROUND! \u{1F389}"}
          </div>
          {onNext && (
            <button className="primary-button" onClick={onNext}>
              {nextLabel}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
