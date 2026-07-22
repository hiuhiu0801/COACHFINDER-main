export interface AiExercise {
  code: string;
  displayName: string;
  description: string;
  primaryMetric: string;
  realtimeAvailable: boolean;
  availabilityMessage: string;
}

export interface AiWorkoutSession {
  id: number;
  exerciseCode: string;
  exerciseName: string;
  modelVersion: string;
  runtime: string;
  durationSeconds: number;
  preparationSeconds: number;
  validHoldSeconds: number;
  feedbackCount: number;
  incorrectProbability: number;
  meanVisibility: number;
  formScore: number;
  correctRatio: number;
  primaryFeedbackCode?: string;
  evaluation: string;
  summary: string;
  coachFeedback?: string;
  coachFocusTip?: string;
  coachSafetyNote?: string;
  feedbackStatus?: string;
  feedbackProvider?: string;
  feedbackModel?: string;
  completedAt: string;
}

export interface CompleteAiWorkoutRequest {
  exerciseCode: string;
  modelVersion: string;
  runtime: string;
  durationSeconds: number;
  preparationSeconds: number;
  validHoldSeconds: number;
  feedbackCount: number;
  incorrectProbability: number;
  meanVisibility: number;
  primaryFeedbackCode?: string;
}

export interface AiWorkoutHistory {
  items: AiWorkoutSession[];
  total: number;
}

export interface PreparedAiWorkoutRun {
  runId: string;
  exerciseCode: string;
  targetHoldSeconds: number;
  preparationSeconds: number;
  completionToken: string;
  completionPath: string;
  expiresAt: string;
}

export interface AiWorkoutRunStatus {
  runId: string;
  status: "READY" | "COMPLETED" | "EXPIRED";
  targetHoldSeconds: number;
  preparationSeconds: number;
  expiresAt: string;
  result?: AiWorkoutSession;
}

export interface PrepareAiWorkoutRunRequest {
  exerciseCode: string;
  modelVersion: string;
  runtime: string;
  targetHoldSeconds: number;
  preparationSeconds: number;
}
