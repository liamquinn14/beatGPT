import Anthropic from "@anthropic-ai/sdk";
import type { AiProvider, ModelRanking } from "../types.js";
import { buildRankingPrompt, buildGenerationPrompt, parseRankingResponse, parseGenerationResponse } from "../prompts.js";

const MODEL = process.env.ANTHROPIC_MODEL || "claude-sonnet-5";

export const anthropicProvider: AiProvider = {
  id: "anthropic",
  isConfigured: () => Boolean(process.env.ANTHROPIC_API_KEY),
  async rankAnswers(question, answers): Promise<ModelRanking> {
    const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
    const msg = await client.messages.create({
      model: MODEL,
      max_tokens: 1024,
      messages: [{ role: "user", content: buildRankingPrompt(question, answers) }],
    });
    const text = msg.content.map((b) => (b.type === "text" ? b.text : "")).join("");
    return { modelId: `anthropic:${MODEL}`, ...parseRankingResponse(text, answers) };
  },
  async generateQuestion(category) {
    const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
    const msg = await client.messages.create({
      model: MODEL,
      max_tokens: 1024,
      messages: [{ role: "user", content: buildGenerationPrompt(category) }],
    });
    const text = msg.content.map((b) => (b.type === "text" ? b.text : "")).join("");
    return parseGenerationResponse(text);
  },
};
