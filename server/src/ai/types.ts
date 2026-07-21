export interface ModelRanking {
  modelId: string;
  /** answer texts ordered best (most likely consensus pick) to worst */
  order: string[];
  topExplanation?: string;
}

export interface ConsensusAnswer {
  text: string;
  rank: number; // 1 = strongest consensus pick
  score: number; // aggregated Borda score, higher = stronger consensus
  explanation?: string;
}

export interface ConsensusResult {
  answers: ConsensusAnswer[];
  modelsUsed: string[];
}

export interface AiProvider {
  id: string;
  isConfigured(): boolean;
  rankAnswers(question: string, answers: string[]): Promise<ModelRanking>;
  generateQuestion(category: string): Promise<{ prompt: string; answers: string[] }>;
}
