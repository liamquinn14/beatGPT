export default function Scoring() {
  return (
    <div className="page-narrow info-page">
      <h2>Scoring System</h2>
      <p>
        After you submit, every answer is revealed and colored by the AI consensus ranking: the{" "}
        <span className="gold">#1 pick is gold</span>, <span className="silver">ranks 2-4 are silver</span>, and
        the remaining four stay uncolored.
      </p>
      <ul>
        <li>
          A <span className="gold">gold</span> answer placed as your <strong>Champion</strong>: 12 points.
        </li>
        <li>
          A <span className="silver">silver</span> answer placed as your Champion: 5 points.
        </li>
        <li>
          A <span className="silver">silver</span> answer placed as a <strong>Runner-Up</strong>: 5 points each
          (up to 15 across all three).
        </li>
        <li>Weak answers, or leaving gold/silver answers in the pool, score 0.</li>
      </ul>
      <p>
        Nail the <strong>perfect round</strong> — the gold answer as Champion and all three silver answers as
        Runners-Up — and you get a flat <strong>33 points</strong> instead of the usual 27 (a 6-point bonus for a
        clean sweep).
      </p>
      <p>
        That means <strong>3 perfect rounds is exactly enough to hit 99 points</strong> — the fastest possible way
        to truly beat the consensus.
      </p>
    </div>
  );
}
