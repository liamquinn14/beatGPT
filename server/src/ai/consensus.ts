import type { AiProvider, ConsensusAnswer, ConsensusResult, ModelRanking } from "./types.js";
import { anthropicProvider } from "./providers/anthropic.js";
import { openaiProvider } from "./providers/openai.js";
import { geminiProvider } from "./providers/gemini.js";
import { deepseekProvider } from "./providers/deepseek.js";
import { openRouterProviders } from "./providers/openrouter.js";

// Built fresh (not module-top-level) so it always reflects the current
// process.env, including the OpenRouter model list which can name several
// "providers" from a single API key.
function allProviders(): AiProvider[] {
  return [anthropicProvider, openaiProvider, geminiProvider, deepseekProvider, ...openRouterProviders()];
}

export function configuredProviders(): AiProvider[] {
  return allProviders().filter((p) => p.isConfigured());
}

/** Deterministic pseudo-consensus used only when no AI provider is configured,
 * so the app stays fully playable in demo mode. Seeded by the question text
 * so results are stable across requests. */
function demoRanking(question: string, answers: string[]): ModelRanking {
  let seed = 0;
  for (const ch of question) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
  const order = [...answers];
  for (let i = order.length - 1; i > 0; i--) {
    seed = (seed * 1103515245 + 12345) >>> 0;
    const j = seed % (i + 1);
    [order[i], order[j]] = [order[j], order[i]];
  }
  return { modelId: "demo:seeded-shuffle", order };
}

/** Aggregates one or more model rankings into a single consensus ranking via
 * Borda count: each model gives (n-1) points to its top pick down to 0 for
 * its last pick; scores are summed across models and answers are re-sorted
 * by total score, descending. */
export function aggregateRankings(answers: string[], rankings: ModelRanking[]): ConsensusResult {
  const n = answers.length;
  const scores = new Map<string, number>(answers.map((a) => [a, 0]));
  let topExplanation: string | undefined;

  for (const ranking of rankings) {
    ranking.order.forEach((answer, i) => {
      scores.set(answer, (scores.get(answer) ?? 0) + (n - 1 - i));
    });
  }
  if (rankings[0]?.topExplanation) topExplanation = rankings[0].topExplanation;

  const sorted = [...answers].sort((a, b) => (scores.get(b)! - scores.get(a)!));
  const consensusAnswers: ConsensusAnswer[] = sorted.map((text, i) => ({
    text,
    rank: i + 1,
    score: scores.get(text) ?? 0,
    explanation: i === 0 ? topExplanation : undefined,
  }));

  return {
    answers: consensusAnswers,
    modelsUsed: rankings.map((r) => r.modelId),
  };
}

export async function buildConsensus(question: string, answers: string[]): Promise<ConsensusResult> {
  const providers = configuredProviders();

  if (providers.length === 0) {
    return aggregateRankings(answers, [demoRanking(question, answers)]);
  }

  const settled = await Promise.allSettled(providers.map((p) => p.rankAnswers(question, answers)));
  const rankings = settled
    .filter((r): r is PromiseFulfilledResult<ModelRanking> => r.status === "fulfilled")
    .map((r) => r.value);

  if (rankings.length === 0) {
    // every configured provider failed at runtime (bad key, rate limit, etc.)
    return aggregateRankings(answers, [demoRanking(question, answers)]);
  }
  return aggregateRankings(answers, rankings);
}

export async function generateQuestionViaAi(category: string): Promise<{ prompt: string; answers: string[] } | null> {
  const providers = configuredProviders();
  if (providers.length === 0) return null;
  // Use the first configured provider to invent the question + candidates.
  return providers[0].generateQuestion(category);
}
