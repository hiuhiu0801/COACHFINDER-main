import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Dumbbell,
  History,
  LoaderCircle,
  MonitorPlay,
  Play,
  RotateCcw,
  X,
} from "lucide-react";
import {
  getAiExercises,
  getAiWorkoutRunStatus,
  getMyAiWorkoutSessions,
  prepareAiWorkoutRun,
} from "../api/aiWorkouts";
import { getApiBaseUrl } from "../api/client";
import type { AiExercise, AiWorkoutSession } from "../types/aiWorkout";

const LOCAL_AI_URL = String(
  import.meta.env.VITE_REALTIME_AI_DEMO_URL ||
    (import.meta.env.DEV ? "http://127.0.0.1:8011" : ""),
).replace(/\/+$/, "");
const LOCAL_AI_WS_URL = String(
  import.meta.env.VITE_REALTIME_AI_WS_URL ||
    (import.meta.env.DEV ? "ws://127.0.0.1:8010/ws/ai/plank" : ""),
);
const MODEL_VERSION = String(
  import.meta.env.VITE_REALTIME_AI_MODEL_VERSION || "plank-basic-legacy-0.2.0",
);
const ACTIVE_RUN_KEY = "coachfinder_active_ai_workout_run";

function dateTime(value?: string) {
  if (!value) return "Chưa có thời gian";
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? value : parsed.toLocaleString("vi-VN");
}

interface AiWorkoutCoachProps {
  userDisplayName: string;
}

export function AiWorkoutCoach({ userDisplayName }: AiWorkoutCoachProps) {
  const [exercises, setExercises] = useState<AiExercise[]>([]);
  const [history, setHistory] = useState<AiWorkoutSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [setupOpen, setSetupOpen] = useState(false);
  const [starting, setStarting] = useState(false);
  const [targetSeconds, setTargetSeconds] = useState(15);
  const [preparationSeconds, setPreparationSeconds] = useState(3);
  const [activeRunId, setActiveRunId] = useState(
    () => sessionStorage.getItem(ACTIVE_RUN_KEY) || "",
  );
  const [completed, setCompleted] = useState<AiWorkoutSession | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [catalog, sessions] = await Promise.all([
        getAiExercises(),
        getMyAiWorkoutSessions(12),
      ]);
      setExercises(catalog);
      setHistory(sessions.items || []);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Không thể tải dữ liệu luyện tập.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    if (!activeRunId) return;
    let cancelled = false;
    let checking = false;

    const checkRun = async () => {
      if (checking || cancelled) return;
      checking = true;
      try {
        const run = await getAiWorkoutRunStatus(activeRunId);
        if (cancelled) return;
        if (run.status === "COMPLETED" && run.result) {
          setCompleted(run.result);
          setActiveRunId("");
          sessionStorage.removeItem(ACTIVE_RUN_KEY);
          await loadData();
        } else if (run.status === "EXPIRED") {
          setActiveRunId("");
          sessionStorage.removeItem(ACTIVE_RUN_KEY);
          setError("Buổi tập đã hết hạn. Hãy thiết lập một buổi mới.");
        }
      } catch (cause) {
        if (!cancelled) {
          setError(
            cause instanceof Error
              ? cause.message
              : "Không kiểm tra được kết quả realtime.",
          );
        }
      } finally {
        checking = false;
      }
    };

    void checkRun();
    const timer = window.setInterval(() => void checkRun(), 2000);
    const onFocus = () => void checkRun();
    window.addEventListener("focus", onFocus);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
      window.removeEventListener("focus", onFocus);
    };
  }, [activeRunId, loadData]);

  const startWorkout = async () => {
    if (!LOCAL_AI_URL || !LOCAL_AI_WS_URL) {
      setError(
        "Chưa cấu hình VITE_REALTIME_AI_DEMO_URL hoặc VITE_REALTIME_AI_WS_URL.",
      );
      return;
    }
    const cameraWindow = window.open("about:blank", "_blank");
    if (!cameraWindow) {
      setError("Trình duyệt đang chặn cửa sổ camera. Hãy cho phép pop-up cho trang này.");
      return;
    }
    cameraWindow.document.title = "Đang chuẩn bị Plank realtime…";
    cameraWindow.document.body.innerHTML =
      '<p style="font:16px system-ui;padding:24px">Đang chuẩn bị buổi tập…</p>';
    setStarting(true);
    setError("");
    try {
      const prepared = await prepareAiWorkoutRun({
        exerciseCode: "plank",
        modelVersion: MODEL_VERSION,
        runtime: "WEB_LOCAL",
        targetHoldSeconds: targetSeconds,
        preparationSeconds,
      });
      const cameraUrl = new URL(LOCAL_AI_URL);
      cameraUrl.searchParams.set("source", "coachfinder");
      // Transfer the one-time callback token through the newly opened window,
      // not through the address bar. The camera page consumes and clears it.
      cameraWindow.name = JSON.stringify({
        channel: "coachfinder-ai-workout",
        version: 1,
        runId: prepared.runId,
        completionToken: prepared.completionToken,
        backendUrl: getApiBaseUrl(),
        targetSeconds: prepared.targetHoldSeconds,
        preparationSeconds: prepared.preparationSeconds,
        modelVersion: MODEL_VERSION,
        wsUrl: LOCAL_AI_WS_URL,
        userDisplayName,
      });
      sessionStorage.setItem(ACTIVE_RUN_KEY, prepared.runId);
      setActiveRunId(prepared.runId);
      setSetupOpen(false);
      cameraWindow.location.replace(cameraUrl.toString());
    } catch (cause) {
      cameraWindow.close();
      setError(
        cause instanceof Error ? cause.message : "Không thể tạo buổi tập realtime.",
      );
    } finally {
      setStarting(false);
    }
  };

  if (loading && exercises.length === 0) {
    return (
      <div className="flex h-52 items-center justify-center rounded-3xl border bg-white">
        <LoaderCircle className="h-7 w-7 animate-spin text-blue-500" />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <section className="rounded-3xl bg-slate-950 p-6 text-white shadow-lg">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-blue-100">
              <Dumbbell className="h-3.5 w-3.5" /> PLANK REALTIME · BETA
            </div>
            <h2 className="text-2xl font-black">Luyện tập Plank</h2>
            <p className="mt-2 text-sm leading-6 text-slate-300">
              Chọn mục tiêu, tập với camera local và tự lưu kết quả vào đúng tài khoản đang đăng nhập.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            {LOCAL_AI_URL && LOCAL_AI_WS_URL ? (
              <button
                onClick={() => setSetupOpen(true)}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-500 px-5 py-3 text-sm font-bold hover:bg-blue-400"
              >
                <Play className="h-4 w-4" /> Thiết lập buổi tập
              </button>
            ) : (
              <span className="inline-flex items-center gap-2 rounded-xl border border-white/20 px-5 py-3 text-sm text-slate-300">
                <MonitorPlay className="h-4 w-4" /> Runtime chưa được cấu hình
              </span>
            )}
            <button
              onClick={() => void loadData()}
              className="inline-flex items-center gap-2 rounded-xl border border-white/20 px-4 py-3 text-sm font-bold hover:bg-white/10"
            >
              <RotateCcw className="h-4 w-4" /> Đồng bộ
            </button>
          </div>
        </div>
      </section>

      {activeRunId && (
        <div className="flex items-center gap-3 rounded-2xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-700">
          <LoaderCircle className="h-5 w-5 animate-spin" />
          <div>
            <strong>Đang chờ kết quả từ camera local</strong>
            <p className="mt-1 text-xs text-blue-600">
              Khi đủ thời gian mục tiêu, trang này tự đồng bộ theo run của tài khoản hiện tại.
            </p>
          </div>
        </div>
      )}

      {error && (
        <div className="flex items-start gap-2 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-600">
          <AlertCircle className="mt-0.5 h-4 w-4" /> {error}
        </div>
      )}

      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
        <h3 className="font-extrabold text-slate-900">Bài tập khả dụng</h3>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {exercises.length === 0 && (
            <p className="text-sm text-slate-500">Backend chưa trả về bài tập nào.</p>
          )}
          {exercises.map(exercise => (
            <div key={exercise.code} className="rounded-2xl border border-slate-200 p-4">
              <div className="flex items-center justify-between gap-3">
                <strong>{exercise.displayName}</strong>
                <span className="rounded-full bg-slate-100 px-2 py-1 text-[10px] font-bold text-slate-600">
                  {exercise.realtimeAvailable ? "SẴN SÀNG" : "SẮP CÓ"}
                </span>
              </div>
              <p className="mt-2 text-xs leading-5 text-slate-500">
                {exercise.description}
              </p>
              {exercise.realtimeAvailable && (
                <button
                  onClick={() => setSetupOpen(true)}
                  className="mt-3 inline-flex items-center gap-2 rounded-lg bg-slate-900 px-3 py-2 text-xs font-bold text-white hover:bg-slate-700"
                >
                  <Play className="h-3.5 w-3.5" /> Bắt đầu
                </button>
              )}
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center gap-2">
          <History className="h-5 w-5 text-blue-500" />
          <h3 className="font-extrabold text-slate-900">Lịch sử của tài khoản hiện tại</h3>
        </div>
        <div className="mt-4 space-y-3">
          {history.length === 0 && (
            <p className="text-sm text-slate-500">Chưa có kết quả luyện tập.</p>
          )}
          {history.map(session => (
            <article key={session.id} className="rounded-2xl border border-slate-200 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <strong>{session.exerciseName}</strong>
                <span className="text-xs text-slate-500">
                  {dateTime(session.completedAt)}
                </span>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
                <div className="rounded-xl bg-slate-50 p-2">
                  <b>{session.formScore}</b><br />Điểm form
                </div>
                <div className="rounded-xl bg-slate-50 p-2">
                  <b>{session.validHoldSeconds}s</b><br />Giữ đúng
                </div>
                <div className="rounded-xl bg-slate-50 p-2">
                  <b>{session.durationSeconds}s</b><br />Tổng thời gian
                </div>
              </div>
              <p className="mt-3 text-sm leading-6 text-slate-600">
                {session.coachFeedback || session.summary}
              </p>
            </article>
          ))}
        </div>
      </section>

      {setupOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xl font-black text-slate-900">Thiết lập Plank</h3>
                <p className="mt-1 text-xs text-slate-500">
                  Đồng hồ chỉ tăng khi model xác nhận đúng form.
                </p>
              </div>
              <button
                onClick={() => setSetupOpen(false)}
                className="rounded-full p-2 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <label className="mt-6 block text-sm font-bold text-slate-700">
              Mục tiêu giữ đúng
            </label>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {[15, 30, 45, 60, 90, 120].map(value => (
                <button
                  key={value}
                  onClick={() => setTargetSeconds(value)}
                  className={`rounded-xl border px-3 py-2 text-sm font-bold ${
                    targetSeconds === value
                      ? "border-blue-500 bg-blue-50 text-blue-600"
                      : "border-slate-200 text-slate-600"
                  }`}
                >
                  {value} giây
                </button>
              ))}
            </div>
            <label className="mt-5 block text-sm font-bold text-slate-700">
              Xác nhận tư thế trước khi đếm
            </label>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {[3, 4, 5].map(value => (
                <button
                  key={value}
                  onClick={() => setPreparationSeconds(value)}
                  className={`rounded-xl border px-3 py-2 text-sm font-bold ${
                    preparationSeconds === value
                      ? "border-blue-500 bg-blue-50 text-blue-600"
                      : "border-slate-200 text-slate-600"
                  }`}
                >
                  {value} giây
                </button>
              ))}
            </div>
            <button
              disabled={starting}
              onClick={() => void startWorkout()}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-blue-500 px-5 py-3 font-bold text-white hover:bg-blue-400 disabled:opacity-60"
            >
              {starting ? (
                <LoaderCircle className="h-5 w-5 animate-spin" />
              ) : (
                <MonitorPlay className="h-5 w-5" />
              )}
              {starting ? "Đang tạo buổi tập…" : "Mở camera và bắt đầu"}
            </button>
          </div>
        </div>
      )}

      {completed && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-center gap-3">
              <span className="rounded-full bg-emerald-100 p-3 text-emerald-600">
                <CheckCircle2 className="h-6 w-6" />
              </span>
              <div>
                <p className="text-xs font-bold uppercase text-emerald-600">Đã lưu vào tài khoản</p>
                <h3 className="text-2xl font-black text-slate-900">
                  Hoàn thành · {completed.formScore}/100
                </h3>
              </div>
            </div>
            <p className="mt-5 leading-7 text-slate-600">
              {completed.coachFeedback || completed.summary}
            </p>
            {completed.coachFocusTip && (
              <p className="mt-3 rounded-2xl bg-blue-50 p-4 text-sm text-blue-700">
                <strong>Lần sau:</strong> {completed.coachFocusTip}
              </p>
            )}
            <button
              onClick={() => setCompleted(null)}
              className="mt-6 w-full rounded-xl bg-slate-900 px-5 py-3 font-bold text-white hover:bg-slate-700"
            >
              Đóng và xem lịch sử
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
