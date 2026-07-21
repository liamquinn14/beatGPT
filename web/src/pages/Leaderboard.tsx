import { useEffect, useState } from "react";
import { api } from "../api/client";

export default function Leaderboard() {
  const [tab, setTab] = useState<"all-time" | "daily">("all-time");
  const [allTime, setAllTime] = useState<{ name: string; bestPoints: number; bestRounds: number; gamesPlayed: number }[]>([]);
  const [daily, setDaily] = useState<{ name: string; points: number; playedAt: string }[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const load =
      tab === "all-time"
        ? api.leaderboardAllTime().then((r) => setAllTime(r.leaderboard))
        : api.leaderboardDaily().then((r) => setDaily(r.leaderboard));
    load.finally(() => setLoading(false));
  }, [tab]);

  return (
    <div className="page-narrow">
      <h2>Leaderboard</h2>
      <div className="tab-row">
        <button className={tab === "all-time" ? "tab active" : "tab"} onClick={() => setTab("all-time")}>
          All-Time
        </button>
        <button className={tab === "daily" ? "tab active" : "tab"} onClick={() => setTab("daily")}>
          Today
        </button>
      </div>

      {loading && <p className="muted">Loading…</p>}

      {!loading && tab === "all-time" && (
        <table className="leaderboard-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Player</th>
              <th>Best Score</th>
              <th>Rounds</th>
              <th>Games</th>
            </tr>
          </thead>
          <tbody>
            {allTime.length === 0 && (
              <tr>
                <td colSpan={5} className="muted">
                  No games played yet — be the first!
                </td>
              </tr>
            )}
            {allTime.map((row, i) => (
              <tr key={i}>
                <td>{i + 1}</td>
                <td>{row.name}</td>
                <td>{row.bestPoints}</td>
                <td>{row.bestRounds}</td>
                <td>{row.gamesPlayed}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {!loading && tab === "daily" && (
        <table className="leaderboard-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Player</th>
              <th>Points</th>
            </tr>
          </thead>
          <tbody>
            {daily.length === 0 && (
              <tr>
                <td colSpan={3} className="muted">
                  Nobody has played today's challenge yet.
                </td>
              </tr>
            )}
            {daily.map((row, i) => (
              <tr key={i}>
                <td>{i + 1}</td>
                <td>{row.name}</td>
                <td>{row.points}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
