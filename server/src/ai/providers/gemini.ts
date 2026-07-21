import type { AiProvider, ModelRanking } from "../types.js";
import { buildRankingPrompt, buildGenerationPrompt, parseRankingResponse, parseGenerationResponse } from "../prompts.js";

const MODEL = process.env.GEMINI_MODEL || "gemini-2.5-pro";

async function callGemini(prompt: string): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${apiKey}`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
  });
  if (!res.ok) throw new Error(`Gemini API error: ${res.status} ${await res.text()}`);
  const data = (await res.json()) as any;
  return data.candidates?.[0]?.content?.parts?.map((p: any) => p.text).join("") ?? "";
}

export const geminiProvider: AiProvider = {
  id: "gemini",
  isConfigured: () => Boolean(process.env.GEMINI_API_KEY),
  async rankAnswers(question, answers): Promise<ModelRanking> {
    const text = await callGemini(buildRankingPrompt(question, answers));
    return { modelId: `gemini:${MODEL}`, ...parseRankingResponse(text, answers) };
  },
  async generateQuestion(category) {
    const text = await callGemini(buildGenerationPrompt(category));
    return parseGenerationResponse(text);
  },
};
