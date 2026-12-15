export interface QuizOption {
  id: string;
  label: string;
  reaction: string;
  heartsBonus?: number;
}

export interface QuizQuestion {
  id: string;
  prompt: string;
  memoryHint?: string;
  options: QuizOption[];
}

export interface HeartGaugePrompt {
  id: string;
  question: string;
  lowLabel: string;
  highLabel: string;
}

export interface ConfessionConfig {
  crushName: string;
  senderName: string;
  questTitle: string;
  openingNote: string;
  quizQuestions: QuizQuestion[];
  heartGauges: HeartGaugePrompt[];
  vibeOptions: string[];
  confessionLetter: string;
  finalQuestion: string;
  yesHeadline: string;
  yesSubmessage: string;
  sheetWebhookUrl?: string;
}

export interface QuizAnswerRecord {
  questionId: string;
  questionPrompt: string;
  selectedOptionId: string;
  selectedLabel: string;
}

export interface SurveyResult {
  quizAnswers: QuizAnswerRecord[];
  gaugeRatings: Record<string, number>;
  selectedVibes: string[];
  secretNote: string;
  finalChoice: 'YES' | 'TALK_FIRST';
  teaseCount: number;
  completedAt: string;
}

export interface StoredSurveyResponse extends SurveyResult {
  id: string;
  syncedToSheet?: boolean;
}

export type QuestStage =
  | 'TITLE'
  | 'INTRO_LETTER'
  | 'MEMORY_QUIZ'
  | 'HEART_SURVEY'
  | 'CONFESSION'
  | 'CELEBRATION';
