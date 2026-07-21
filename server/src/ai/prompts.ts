export function buildRankingPrompt(question: string, answers: string[]): string {
  const list = answers.map((a, i) => `${i + 1}. ${a}`).join("\n");
  return `You are participating in a survey-consensus exercise. Question: "${question}"

Here are ${answers.length} candidate answers:
${list}

Rank ALL ${answers.length} answers from most likely to least likely to be the single
answer that best represents common consensus opinion on this question, as if you were
predicting what a broad cross-section of thoughtful respondents (and other AI models)
would converge on as the top answer. Consider popularity, common sense, and how
"expected" each answer would be.

Respond with ONLY a JSON object, no prose, no markdown fences, in this exact shape:
{"ranking": ["<answer text 1>", "<answer text 2>", ...all ${answers.length} in order best-to-worst],
 "topExplanation": "<one sentence on why the #1 answer wins consensus>"}`;
}

export function buildGenerationPrompt(category: string): string {
  return `Invent one thought-provoking "what/why/best/worst" opinion question in the
category "${category}" suitable for a party game about guessing consensus opinions
(in the spirit of: "What is the best thing about the internet?"). Keep it under 15 words,
broadly applicable, not overly niche, and safe for a general audience.

Then produce exactly 8 short candidate answers (2-6 words each) that a diverse group of
people might realistically give.

Respond with ONLY a JSON object, no prose, no markdown fences:
{"prompt": "<the question>", "answers": ["<answer 1>", ... exactly 8 answers]}`;
}

function extractJson(text: string): any {
  const cleaned = text.trim().replace(/^```(json)?/i, "").replace(/```$/, "").trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start === -1 || end === -1) throw new Error("No JSON object found in model response");
  return JSON.parse(cleaned.slice(start, end + 1));
}

export function parseRankingResponse(
  text: string,
  originalAnswers: string[]
): { order: string[]; topExplanation?: string } {
  const parsed = extractJson(text);
  const order: string[] = Array.isArray(parsed.ranking) ? parsed.ranking : [];

  // Guard against a model paraphrasing instead of copying verbatim: snap each
  // ranked entry to the closest original answer by normalized containment/equality.
  const normalize = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
  const remaining = new Set(originalAnswers);
  const resolved: string[] = [];
  for (const entry of order) {
    const normEntry = normalize(entry);
    let match = [...remaining].find((a) => normalize(a) === normEntry);
    if (!match) match = [...remaining].find((a) => normalize(a).includes(normEntry) || normEntry.includes(normalize(a)));
    if (match) {
      resolved.push(match);
      remaining.delete(match);
    }
  }
  // Append any answers the model missed, preserving original relative order.
  for (const a of originalAnswers) if (remaining.has(a)) resolved.push(a);

  return { order: resolved, topExplanation: parsed.topExplanation };
}

export function parseGenerationResponse(text: string): { prompt: string; answers: string[] } {
  const parsed = extractJson(text);
  if (typeof parsed.prompt !== "string" || !Array.isArray(parsed.answers)) {
    throw new Error("Malformed question-generation response");
  }
  return { prompt: parsed.prompt, answers: parsed.answers.slice(0, 8) };
}
