import { Route, Routes } from "react-router-dom";
import Header from "./components/Header";
import Home from "./pages/Home";
import Play from "./pages/Play";
import Daily from "./pages/Daily";
import Leaderboard from "./pages/Leaderboard";
import HowToPlay from "./pages/HowToPlay";
import Scoring from "./pages/Scoring";
import Auth from "./pages/Auth";

export default function App() {
  return (
    <div className="app-shell">
      <Header />
      <main className="app-main">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/play" element={<Play />} />
          <Route path="/daily" element={<Daily />} />
          <Route path="/leaderboard" element={<Leaderboard />} />
          <Route path="/how-to-play" element={<HowToPlay />} />
          <Route path="/scoring" element={<Scoring />} />
          <Route path="/account" element={<Auth />} />
        </Routes>
      </main>
    </div>
  );
}
