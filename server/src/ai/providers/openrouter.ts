import OpenAI from "openai";
import type { AiProvider, ModelRanking } from "../types.js";
import { buildRankingPrompt, buildGenerationPrompt, parseRankingResponse, parseGenerationResponse } from "../prompts.js";

// A cheap, cross-lab spread by default — genuine multi-model consensus
// without needing separate API keys per vendor. Override with
// OPENROUTER_MODELS (comma-separated OpenRouter model slugs) for a
// different mix.
const DEFAULT_MODELS = [
  "deepseek/deepseek-chat",
  "google/gemini-flash-1.5",
  "meta-llama/llama-3.1-8b-instruct",
];

function configuredModelSlugs(): string[] {
  const raw = process.env.OPENROUTER_MODELS;
  if (!raw) return DEFAULT_MODELS;
  return raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

function client(): OpenAI {
  return new OpenAI({
    apiKey: process.env.OPENROUTER_API_KEY,
    baseURL: "https://openrouter.ai/api/v1",
    defaultHeaders: {
      "HTTP-Referer": "https://github.com/liamquinn14/beatgpt",
      "X-Title": "BeatGPT",
    },
  });
}

function makeOpenRouterProvider(modelSlug: string): AiProvider {
  return {
    id: `openrouter:${modelSlug}`,
    isConfigured: () => Boolean(process.env.OPENROUTER_API_KEY),
    async rankAnswers(question, answers): Promise<ModelRanking> {
      const completion = await client().chat.completions.create({
        model: modelSlug,
        messages: [{ role: "user", content: buildRankingPrompt(question, answers) }],
      });
      const text = completion.choices[0]?.message?.content ?? "";
      return { modelId: `openrouter:${modelSlug}`, ...parseRankingResponse(text, answers) };
    },
    async generateQuestion(category) {
      const completion = await client().chat.completions.create({
        model: modelSlug,
        messages: [{ role: "user", content: buildGenerationPrompt(category) }],
      });
      const text = completion.choices[0]?.message?.content ?? "";
      return parseGenerationResponse(text);
    },
  };
}

// One provider instance per configured model slug — consensus.ts treats
// each as an independent "model" to poll and aggregate, even though they
// all share a single OpenRouter API key/connection.
export function openRouterProviders(): AiProvider[] {
  return configuredModelSlugs().map(makeOpenRouterProvider);
}
