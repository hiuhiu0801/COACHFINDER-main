import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Dumbbell,
  FileVideo,
  RefreshCw,
  Sparkles,
  UploadCloud,
} from "lucide-react";

interface ExerciseOption {
  name: string;
  display_name_vi?: string;
  category?: string;
}

interface AnalysisIssue {
  code: string;
  severity: "LOW" | "MEDIUM" | "HIGH";
  message_vi: string;
  recommendation?: string;
}

interface AnalysisReport {
  exercise: string;
  enriched: boolean;
  total_reps: number;
  passed_reps: number;
  avg_score: number;
  session_summary?: string | null;
  ai_feedback?: {
    overall_summary?: string;
    suggestions?: string[];
  } | null;
  reps?: Array<{ issues?: AnalysisIssue[] }>;
  warnings?: Array<{ code: string; message_vi?: string }>;
}

interface VideoAiUploadPanelProps {
  roleLabel: "HLV" | "Học viên";
  tone?: "blue" | "orange";
}

const MAX_VIDEO_BYTES = 100 * 1024 * 1024;
const VIDEO_AI_BASE_URL = String(
  import.meta.env.VITE_VIDEO_AI_URL || "http://127.0.0.1:8000",
).replace(/\/+$/, "");
async function readError(response: Response) {
  const body = await response.text();
  try {
    const parsed = JSON.parse(body) as { detail?: string; error?: string };
    return parsed.detail || parsed.error || body;
  } catch {
    return body;
  }
}

export function VideoAiUploadPanel({ roleLabel, tone = "blue" }: VideoAiUploadPanelProps) {
  const [available, setAvailable] = useState<boolean | null>(null);
  const [exercises, setExercises] = useState<ExerciseOption[]>([]);
  const [exercise, setExercise] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [enrich, setEnrich] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [report, setReport] = useState<AnalysisReport | null>(null);

  const accent = tone === "blue"
    ? { button: "bg-blue-600 hover:bg-blue-700", soft: "bg-blue-50 border-blue-100", text: "text-blue-700" }
    : { button: "bg-orange-500 hover:bg-orange-600", soft: "bg-orange-50 border-orange-100", text: "text-orange-700" };

  const checkService = useCallback(async () => {
    setAvailable(null);
    setNotice("");
    try {
      const [healthResponse, exerciseResponse] = await Promise.all([
        fetch(`${VIDEO_AI_BASE_URL}/health`, { cache: "no-store" }),
        fetch(`${VIDEO_AI_BASE_URL}/exercises`, { cache: "no-store" }),
      ]);
      if (!healthResponse.ok || !exerciseResponse.ok) throw new Error("service_unavailable");
      const payload = await exerciseResponse.json() as { exercises?: ExerciseOption[] };
      const options = Array.isArray(payload.exercises) ? payload.exercises : [];
      setExercises(options);
      setExercise(current => current || options[0]?.name || "");
      setAvailable(true);
    } catch {
      setAvailable(false);
      setNotice("Chưa kết nối được bộ phân tích video trên máy demo. Hãy chạy dịch vụ AI local rồi thử lại.");
    }
  }, []);

  useEffect(() => {
    void checkService();
  }, [checkService]);

  const issues = useMemo(() => {
    const unique = new Map<string, AnalysisIssue>();
    for (const rep of report?.reps || []) {
      for (const issue of rep.issues || []) unique.set(issue.code, issue);
    }
    return Array.from(unique.values()).slice(0, 4);
  }, [report]);

  const chooseFile = (selected: File | null) => {
    setReport(null);
    setNotice("");
    if (!selected) {
      setFile(null);
      return;
    }
    if (!selected.type.startsWith("video/")) {
      setFile(null);
      setNotice("Vui lòng chọn đúng tệp video.");
      return;
    }
    if (selected.size > MAX_VIDEO_BYTES) {
      setFile(null);
      setNotice("Video phân tích AI không được vượt quá 100MB.");
      return;
    }
    setFile(selected);
  };

  const analyzeVideo = async () => {
    if (!file || !exercise || !available) {
      setNotice("Hãy chọn động tác và video trước khi phân tích.");
      return;
    }

    setBusy(true);
    setNotice("");
    setReport(null);
    const body = new FormData();
    body.append("video", file);
    body.append("exercise", exercise);
    body.append("skeleton_output", "none");
    body.append("enrich", String(enrich));

    try {
      const response = await fetch(`${VIDEO_AI_BASE_URL}/analyze`, { method: "POST", body });
      if (!response.ok) throw new Error(await readError(response));
      setReport(await response.json() as AnalysisReport);
    } catch (error) {
      setNotice(error instanceof Error && error.message
        ? `Không thể phân tích video: ${error.message}`
        : "Không thể phân tích video. Vui lòng thử lại.");
    } finally {
      setBusy(false);
    }
  };

  const summary = report?.session_summary
    || report?.ai_feedback?.overall_summary
    || (report ? "Đã hoàn tất đánh giá bằng bộ quy tắc động tác." : "");

  return (
    <div className="space-y-4">
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-100 bg-slate-950 px-5 py-5 text-white sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/10">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold">Phân tích video động tác</h3>
              <p className="mt-0.5 text-xs text-slate-300">{roleLabel} chọn video, hệ thống nhận diện tư thế và trả kết quả dễ đọc.</p>
            </div>
          </div>
          <div className={`inline-flex w-fit items-center gap-2 rounded-full px-3 py-1.5 text-xs font-bold ${available ? "bg-emerald-500/15 text-emerald-300" : available === false ? "bg-amber-500/15 text-amber-200" : "bg-white/10 text-slate-300"}`}>
            <span className={`h-2 w-2 rounded-full ${available ? "bg-emerald-400" : available === false ? "bg-amber-400" : "animate-pulse bg-slate-400"}`} />
            {available ? "Sẵn sàng" : available === false ? "Chưa kết nối" : "Đang kiểm tra"}
          </div>
        </div>

        <div className="grid gap-5 p-5 lg:grid-cols-[1fr_0.9fr]">
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="space-y-1.5 text-xs font-bold text-slate-600">
                Động tác
                <select
                  value={exercise}
                  onChange={event => setExercise(event.target.value)}
                  disabled={!available || busy}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-slate-400 disabled:bg-slate-50"
                >
                  {exercises.map(option => (
                    <option key={option.name} value={option.name}>{option.display_name_vi || option.name}</option>
                  ))}
                </select>
              </label>
              <label className="space-y-1.5 text-xs font-bold text-slate-600">
                Video cần đánh giá
                <input
                  type="file"
                  accept="video/mp4,video/quicktime,video/webm,video/*"
                  disabled={busy}
                  onChange={event => chooseFile(event.target.files?.[0] || null)}
                  className="block w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-600 file:mr-2 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-1.5 file:font-bold file:text-slate-700"
                />
              </label>
            </div>

            {file && (
              <div className={`flex items-center gap-3 rounded-xl border p-3 ${accent.soft}`}>
                <FileVideo className={`h-5 w-5 shrink-0 ${accent.text}`} />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-bold text-slate-800">{file.name}</div>
                  <div className="text-xs text-slate-500">{(file.size / 1024 / 1024).toFixed(1)} MB</div>
                </div>
              </div>
            )}

            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
              <input type="checkbox" checked={enrich} onChange={event => setEnrich(event.target.checked)} disabled={busy} className="mt-0.5 h-4 w-4" />
              <span>
                <span className="block text-sm font-bold text-slate-800">Nhận xét tự nhiên sau phân tích</span>
                <span className="block text-xs leading-5 text-slate-500">Tạo phần tóm tắt dễ hiểu sau khi hệ thống đã chấm động tác; điểm số vẫn do bộ quy tắc kỹ thuật quyết định.</span>
              </span>
            </label>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void analyzeVideo()}
                disabled={!file || !exercise || !available || busy}
                className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-extrabold text-white shadow-sm disabled:cursor-not-allowed disabled:opacity-50 ${accent.button}`}
              >
                {busy ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Dumbbell className="h-4 w-4" />}
                {busy ? "Đang phân tích..." : "Phân tích video"}
              </button>
              {available === false && (
                <button type="button" onClick={() => void checkService()} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50">
                  <RefreshCw className="h-4 w-4" /> Thử kết nối lại
                </button>
              )}
            </div>
            <p className="text-xs leading-5 text-slate-400">Video tối đa 100MB và 60 giây. Video chỉ được gửi tới dịch vụ AI đang chạy trên máy demo.</p>
          </div>

          <div className="min-h-56 rounded-2xl border border-slate-200 bg-slate-50 p-4">
            {!report ? (
              <div className="flex h-full min-h-48 flex-col items-center justify-center px-5 text-center">
                <UploadCloud className="mb-3 h-9 w-9 text-slate-300" />
                <div className="text-sm font-bold text-slate-600">Kết quả sẽ hiển thị tại đây</div>
                <p className="mt-1 text-xs leading-5 text-slate-400">Không hiển thị dữ liệu JSON thô; chỉ giữ lại điểm, số lần tập và góp ý chính.</p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wide text-emerald-600">Đã hoàn tất</div>
                    <div className="mt-1 text-xl font-black text-slate-900">{report.total_reps ? `${Math.round(report.avg_score)}/100` : "Chưa đủ dữ liệu"}</div>
                  </div>
                  <CheckCircle2 className="h-7 w-7 text-emerald-500" />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-xl bg-white p-3 text-center shadow-sm"><div className="text-lg font-black text-slate-900">{report.total_reps}</div><div className="text-[11px] text-slate-500">Số lần nhận diện</div></div>
                  <div className="rounded-xl bg-white p-3 text-center shadow-sm"><div className="text-lg font-black text-emerald-600">{report.passed_reps}</div><div className="text-[11px] text-slate-500">Lần đạt</div></div>
                </div>
                {summary && <p className="rounded-xl bg-white p-3 text-sm leading-6 text-slate-700 shadow-sm">{summary}</p>}
                {issues.length > 0 && (
                  <div className="space-y-2">
                    <div className="text-xs font-extrabold uppercase tracking-wide text-slate-500">Cần điều chỉnh</div>
                    {issues.map(issue => (
                      <div key={issue.code} className="flex gap-2 rounded-xl border border-amber-100 bg-amber-50 p-3">
                        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                        <div className="text-xs leading-5 text-amber-900">{issue.message_vi}{issue.recommendation ? ` ${issue.recommendation}` : ""}</div>
                      </div>
                    ))}
                  </div>
                )}
                {(report.warnings || []).filter(item => item.message_vi).slice(0, 2).map(item => (
                  <div key={item.code} className="text-xs leading-5 text-slate-500">{item.message_vi}</div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {notice && (
        <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}
    </div>
  );
}
