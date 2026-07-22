import type {
  AiExercise,
  AiWorkoutHistory,
  AiWorkoutRunStatus,
  AiWorkoutSession,
  CompleteAiWorkoutRequest,
  PreparedAiWorkoutRun,
  PrepareAiWorkoutRunRequest,
} from "../types/aiWorkout";
import { apiRequest } from "./client";

export function getAiExercises() {
  return apiRequest<AiExercise[]>("/api/v1/ai-workouts/exercises");
}

export function getMyAiWorkoutSessions(limit = 20) {
  return apiRequest<AiWorkoutHistory>(`/api/v1/ai-workouts/sessions/me?limit=${limit}`, {
    noCache: true,
  });
}

export function prepareAiWorkoutRun(request: PrepareAiWorkoutRunRequest) {
  return apiRequest<PreparedAiWorkoutRun>("/api/v1/ai-workouts/runs", {
    method: "POST",
    body: JSON.stringify(request),
  });
}

export function getAiWorkoutRunStatus(runId: string) {
  return apiRequest<AiWorkoutRunStatus>(`/api/v1/ai-workouts/runs/${encodeURIComponent(runId)}`, {
    noCache: true,
  });
}

export function completeAiWorkout(request: CompleteAiWorkoutRequest) {
  return apiRequest<AiWorkoutSession>("/api/v1/ai-workouts/sessions", {
    method: "POST",
    body: JSON.stringify(request),
  });
}
