export default function HowToPlay() {
  return (
    <div className="page-narrow info-page">
      <h2>How To Play</h2>
      <p>
        Each round asks a question and gives you 8 possible answers. Behind the scenes, BeatGPT put that same
        question to a <strong>consensus of frontier AI models</strong> (Claude, GPT, Gemini) and combined their
        rankings into one AI consensus opinion, best answer to weakest.
      </p>
      <p>Your job: guess that consensus without seeing it.</p>
      <ul>
        <li>Tap one answer to crown it your <strong>Champion</strong> — your guess for the #1 consensus pick.</li>
        <li>Tap three more answers to fill your <strong>Runners-Up</strong> — your guess for ranks 2-4.</li>
        <li>Tap a placed tile again to send it back to the pool if you change your mind.</li>
        <li>Submit once you've filled all four slots to reveal the real consensus ranking and your score.</li>
      </ul>
      <p>Play up to 7 rounds per game, or stop early the moment you hit 99 points.</p>
    </div>
  );
}
