import OpenAI from "openai";
import type { AiProvider, ModelRanking } from "../types.js";
import { buildRankingPrompt, buildGenerationPrompt, parseRankingResponse, parseGenerationResponse } from "../prompts.js";

const MODEL = process.env.DEEPSEEK_MODEL || "deepseek-chat";

function client() {
  return new OpenAI({ apiKey: process.env.DEEPSEEK_API_KEY, baseURL: "https://api.deepseek.com" });
}

export const deepseekProvider: AiProvider = {
  id: "deepseek",
  isConfigured: () => Boolean(process.env.DEEPSEEK_API_KEY),
  async rankAnswers(question, answers): Promise<ModelRanking> {
    const completion = await client().chat.completions.create({
      model: MODEL,
      messages: [{ role: "user", content: buildRankingPrompt(question, answers) }],
    });
    const text = completion.choices[0]?.message?.content ?? "";
    return { modelId: `deepseek:${MODEL}`, ...parseRankingResponse(text, answers) };
  },
  async generateQuestion(category) {
    const completion = await client().chat.completions.create({
      model: MODEL,
      messages: [{ role: "user", content: buildGenerationPrompt(category) }],
    });
    const text = completion.choices[0]?.message?.content ?? "";
    return parseGenerationResponse(text);
  },
};
