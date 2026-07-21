import { NavLink } from "react-router-dom";
import { useAuth } from "../state/AuthContext";

export default function Header() {
  const { user, logout } = useAuth();

  return (
    <header className="site-header">
      <NavLink to="/" className="brand" end>
        BEAT GPT
      </NavLink>
      <nav className="site-nav">
        <NavLink to="/play">Play</NavLink>
        <NavLink to="/daily">Daily</NavLink>
        <NavLink to="/leaderboard">Leaderboard</NavLink>
        <NavLink to="/how-to-play">How To Play</NavLink>
        <NavLink to="/scoring">Scoring</NavLink>
      </nav>
      <div className="auth-slot">
        {user ? (
          <>
            <span className="username-pill">{user.username}</span>
            <button className="link-button" onClick={logout}>
              Log out
            </button>
          </>
        ) : (
          <NavLink to="/account" className="link-button">
            Log in
          </NavLink>
        )}
      </div>
    </header>
  );
}
