import OpenAI from "openai";
import type { AiProvider, ModelRanking } from "../types.js";
import { buildRankingPrompt, buildGenerationPrompt, parseRankingResponse, parseGenerationResponse } from "../prompts.js";

const MODEL = process.env.OPENAI_MODEL || "gpt-5";

export const openaiProvider: AiProvider = {
  id: "openai",
  isConfigured: () => Boolean(process.env.OPENAI_API_KEY),
  async rankAnswers(question, answers): Promise<ModelRanking> {
    const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    const completion = await client.chat.completions.create({
      model: MODEL,
      messages: [{ role: "user", content: buildRankingPrompt(question, answers) }],
    });
    const text = completion.choices[0]?.message?.content ?? "";
    return { modelId: `openai:${MODEL}`, ...parseRankingResponse(text, answers) };
  },
  async generateQuestion(category) {
    const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    const completion = await client.chat.completions.create({
      model: MODEL,
      messages: [{ role: "user", content: buildGenerationPrompt(category) }],
    });
    const text = completion.choices[0]?.message?.content ?? "";
    return parseGenerationResponse(text);
  },
};
