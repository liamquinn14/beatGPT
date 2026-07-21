import { Link } from "react-router-dom";

export default function Home() {
  return (
    <div className="home-hero">
      <h1 id="hero-title">BEAT GPT</h1>
      <h2 id="hero-subheading">Do you know humanity better than a consensus of AIs?</h2>
      <div className="hero-buttons-row">
        <Link to="/play" className="hero-button">
          PLAY
        </Link>
        <Link to="/daily" className="hero-button">
          DAILY CHALLENGE
        </Link>
        <Link to="/leaderboard" className="hero-button">
          LEADERBOARD
        </Link>
        <Link to="/how-to-play" className="hero-button">
          HOW TO PLAY
        </Link>
        <Link to="/scoring" className="hero-button">
          SCORING
        </Link>
      </div>
    </div>
  );
}
