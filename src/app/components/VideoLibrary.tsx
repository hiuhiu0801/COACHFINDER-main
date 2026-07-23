import { useState, useEffect, useCallback } from "react";
import {
  Search, Grid3X3, List, Play, Star, Eye, Clock,
  Heart, Share2, Download, BookmarkPlus,
  Globe, Upload, X, Flame,
  CheckCircle, Sparkles
} from "lucide-react";
import { Video360Player } from "./Video360Player";
import { VideoAiUploadPanel } from "./VideoAiUploadPanel";
import { getMyVideoSubmissions, getSavedVideos, getVideo, getVideos, likeVideo, recordVideoPlaybackEvent, saveVideo, submitVideoForReview, unlikeVideo, unsaveVideo } from "../api/videos";
import type { CoachVideoSubmission, VideoItem as ApiVideoItem } from "../types/video";

// ─── Images ──────────────────────────────────────────────────────────────────
const IMG = {
  gym:      "https://images.unsplash.com/photo-1687350119840-3e2cc5977e92?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=1080",
  badminton:"https://images.unsplash.com/photo-1771909712463-b1c7b542f845?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=1080",
  yoga:     "https://images.unsplash.com/photo-1602827114685-efbb2717da9f?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=1080",
  boxing:   "https://images.unsplash.com/photo-1620123449238-abaeff62d48d?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=1080",
  swimming: "https://images.unsplash.com/photo-1768576544598-7ad9f8a1d9a2?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=1080",
  running:  "https://images.unsplash.com/photo-1765607081625-1df91787f8fa?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=1080",
  lifting:  "https://images.unsplash.com/photo-1558611848-73f7eb4001a1?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=1080",
  football: "https://images.unsplash.com/photo-1652190416150-d501a60291b3?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=1080",
  cycling:  "https://images.unsplash.com/photo-1762014594439-3271cc8a7e3f?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=1080",
  coach1:   "https://images.unsplash.com/photo-1750698545009-679820502908?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=200",
  coach2:   "https://images.unsplash.com/photo-1761034278072-baa90a7d28d5?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=200",
  coach3:   "https://images.unsplash.com/photo-1758875568932-0eefd3e60090?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=200",
  coach4:   "https://images.unsplash.com/photo-1755549476788-efd8bf819561?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=200",
};

// ─── Data ────────────────────────────────────────────────────────────────────
const CATEGORIES = [
  { id: "all",       label: "Tất cả",    emoji: "🎬" },
  { id: "strength",  label: "Thể hình",  emoji: "💪" },
  { id: "cardio",    label: "Cardio",    emoji: "🏃" },
  { id: "martial",   label: "Võ thuật",  emoji: "🥊" },
  { id: "yoga",      label: "Yoga",      emoji: "🧘" },
  { id: "sports",    label: "Thể thao",  emoji: "⚽" },
];

const SORT_OPTIONS = ["Mới nhất", "Xem nhiều nhất", "Đánh giá cao", "Thời lượng ngắn"];

interface VideoItem {
  id: number;
  title: string;
  coachName: string;
  coachAvatar: string;
  coachVerified: boolean;
  sport: string;
  sportEmoji: string;
  category: string;
  thumbnail: string;
  videoUrl: string;
  duration: string;
  views: string;
  viewCount: number;
  likes: number;
  rating: number;
  level: "Cơ bản" | "Trung cấp" | "Nâng cao";
  is360: boolean;
  isFeatured?: boolean;
  isNew?: boolean;
  isHot?: boolean;
  liked?: boolean;
  saved?: boolean;
  tags: string[];
  description: string;
  uploadedAt: string;
}

function formatDuration(seconds: number | null) {
  if (!seconds) return "00:00";
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return `${minutes}:${String(rest).padStart(2, "0")}`;
}

function formatViews(value: number) {
  if (value >= 1000) return `${(value / 1000).toFixed(1)}K`;
  return String(value);
}

function mapApiVideo(video: ApiVideoItem, index: number): VideoItem {
  const rawCategory = (video.category || "").toLowerCase();
  return {
    id: video.id,
    title: video.title,
    coachName: video.coachName || "CoachFinder Coach",
    coachAvatar: IMG.coach1,
    coachVerified: true,
    sport: video.category || "Thể thao",
    sportEmoji: "🎬",
    category: rawCategory.includes("yoga")
      ? "yoga"
      : rawCategory.includes("cardio") || rawCategory.includes("run")
        ? "cardio"
        : rawCategory.includes("boxing") || rawCategory.includes("martial")
          ? "martial"
          : "strength",
    thumbnail: video.thumbnailUrl || IMG.gym,
    videoUrl: video.videoUrl,
    duration: formatDuration(video.duration),
    views: formatViews(video.viewCount),
    viewCount: video.viewCount,
    likes: video.likes,
    rating: 0,
    level: video.difficulty === "ADVANCED" ? "Nâng cao" : video.difficulty === "INTERMEDIATE" ? "Trung cấp" : "Cơ bản",
    is360: video.videoType === "VIDEO_360" || video.videoType === "VR360" || video.format === "360",
    isFeatured: index === 0,
    isNew: index < 3,
    isHot: video.viewCount > 1000,
    liked: video.liked,
    saved: video.saved,
    tags: video.tags,
    description: video.description || "",
    uploadedAt: video.uploadDate ? new Date(video.uploadDate).toLocaleDateString("vi-VN") : "",
  };
}

function LevelBadge({ level }: { level: VideoItem["level"] }) {
  const map = {
    "Cơ bản":   "bg-emerald-100 text-emerald-700",
    "Trung cấp":"bg-blue-100 text-blue-700",
    "Nâng cao": "bg-red-100 text-red-700",
  };
  return (
    <span className={`px-2 py-0.5 rounded-full ${map[level]}`} style={{ fontSize: "0.65rem", fontWeight: 700 }}>
      {level}
    </span>
  );
}

// ─── Video Card ───────────────────────────────────────────────────────────────
function VideoCard({ video, onClick, isLarge = false }: {
  video: VideoItem; onClick: () => void; isLarge?: boolean;
}) {
  const [liked, setLiked] = useState(!!video.liked);
  const [saved, setSaved] = useState(!!video.saved);
  const [likes, setLikes] = useState(video.likes);

  useEffect(() => {
    setLiked(!!video.liked);
    setSaved(!!video.saved);
    setLikes(video.likes);
  }, [video.id, video.liked, video.saved, video.likes]);

  const toggleSaved = async () => {
    const next = !saved;
    setSaved(next);
    try {
      await (next ? saveVideo(video.id) : unsaveVideo(video.id));
      if (next) {
        void recordVideoPlaybackEvent(video.id, {
          eventType: "BOOKMARK",
          positionSeconds: 0,
          metadata: { source: "save-video" },
        }).catch(() => undefined);
      }
    } catch {
      setSaved(!next);
    }
  };

  const toggleLiked = async () => {
    const next = !liked;
    setLiked(next);
    setLikes(current => Math.max(0, current + (next ? 1 : -1)));
    try {
      const updated = await (next ? likeVideo(video.id) : unlikeVideo(video.id));
      setLiked(updated.liked);
      setLikes(updated.likes);
    } catch {
      setLiked(!next);
      setLikes(current => Math.max(0, current + (next ? -1 : 1)));
    }
  };

  return (
    <div
      className={`group bg-white rounded-2xl overflow-hidden border border-gray-100 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 cursor-pointer ${isLarge ? "" : ""}`}
      onClick={onClick}
    >
      {/* Thumbnail */}
      <div className="relative overflow-hidden" style={{ aspectRatio: "16/9" }}>
        <img src={video.thumbnail} alt={video.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />

        {/* Dark overlay on hover */}
        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors duration-300" />

        {/* Play button */}
        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
          <div className="w-14 h-14 rounded-full bg-white/20 backdrop-blur-sm border border-white/40 flex items-center justify-center">
            <Play className="w-6 h-6 text-white ml-0.5" />
          </div>
        </div>

        {/* 360 badge */}
        {video.is360 && (
          <div className="absolute top-2 left-2 flex items-center gap-1 bg-violet-600/90 backdrop-blur-sm px-2 py-1 rounded-lg">
            <Globe className="w-3 h-3 text-white" />
            <span className="text-white" style={{ fontSize: "0.62rem", fontWeight: 700 }}>360°</span>
          </div>
        )}

        {/* Tags */}
        <div className="absolute top-2 right-2 flex flex-col gap-1 items-end">
          {video.isHot && (
            <span className="flex items-center gap-0.5 bg-orange-500/90 text-white px-2 py-0.5 rounded-lg" style={{ fontSize: "0.62rem", fontWeight: 700 }}>
              <Flame className="w-2.5 h-2.5" /> HOT
            </span>
          )}
          {video.isNew && (
            <span className="bg-emerald-500/90 text-white px-2 py-0.5 rounded-lg" style={{ fontSize: "0.62rem", fontWeight: 700 }}>
              MỚI
            </span>
          )}
        </div>

        {/* Duration */}
        <div className="absolute bottom-2 right-2 bg-black/70 text-white px-2 py-0.5 rounded-lg" style={{ fontSize: "0.7rem", fontWeight: 600 }}>
          {video.duration}
        </div>
      </div>

      {/* Info */}
      <div className="p-3.5">
        <div className="flex items-start gap-2.5">
          <img src={video.coachAvatar} alt={video.coachName}
            className="w-8 h-8 rounded-xl object-cover shrink-0 mt-0.5" />
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-1">
              <h3 className="text-gray-900 leading-snug line-clamp-2" style={{ fontWeight: 700, fontSize: isLarge ? "1rem" : "0.88rem" }}>
                {video.title}
              </h3>
              <button
                onClick={e => { e.stopPropagation(); void toggleSaved(); }}
                className="shrink-0 p-1 rounded-lg hover:bg-gray-100 transition-colors mt-0.5"
              >
                <BookmarkPlus className={`w-4 h-4 ${saved ? "text-violet-500 fill-violet-100" : "text-gray-400"}`} />
              </button>
            </div>

            <div className="flex items-center gap-1.5 mt-1">
              <span style={{ fontSize: "0.75rem", fontWeight: 600 }} className="text-gray-600">{video.coachName}</span>
              {video.coachVerified && (
                <CheckCircle className="w-3.5 h-3.5 text-blue-500 fill-blue-50 shrink-0" />
              )}
              <span className="text-gray-300">·</span>
              <span style={{ fontSize: "0.72rem" }} className="text-gray-400">{video.sportEmoji} {video.sport}</span>
            </div>

            <div className="flex items-center justify-between mt-2">
              <div className="flex items-center gap-2.5">
                <div className="flex items-center gap-1">
                  <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
                  <span style={{ fontSize: "0.72rem", fontWeight: 700 }} className="text-gray-700">{video.rating}</span>
                </div>
                <div className="flex items-center gap-1 text-gray-400">
                  <Eye className="w-3 h-3" />
                  <span style={{ fontSize: "0.7rem" }}>{video.views}</span>
                </div>
                <LevelBadge level={video.level} />
              </div>
              <button
                onClick={e => { e.stopPropagation(); void toggleLiked(); }}
                className={`flex items-center gap-1 px-2 py-1 rounded-lg transition-colors ${liked ? "bg-red-50 text-red-500" : "text-gray-400 hover:bg-gray-50"}`}
              >
                <Heart className={`w-3.5 h-3.5 ${liked ? "fill-red-500" : ""}`} />
                <span style={{ fontSize: "0.7rem", fontWeight: 600 }}>{likes}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Video Detail Modal ────────────────────────────────────────────────────────
function VideoDetail({ video, allVideos, onClose, onVideoSelect }: {
  video: VideoItem;
  allVideos: VideoItem[];
  onClose: () => void;
  onVideoSelect: (v: VideoItem) => void;
}) {
  const related = allVideos.filter(v => v.id !== video.id && (v.category === video.category || v.coachName === video.coachName)).slice(0, 4);
  const [liked, setLiked] = useState(!!video.liked);
  const [saved, setSaved] = useState(!!video.saved);
  const [likes, setLikes] = useState(video.likes);
  const [submissionFile, setSubmissionFile] = useState<File | null>(null);
  const [submissionNote, setSubmissionNote] = useState("");
  const [submissionStatus, setSubmissionStatus] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setLiked(!!video.liked);
    setSaved(!!video.saved);
    setLikes(video.likes);
    setSubmissionFile(null);
    setSubmissionNote("");
    setSubmissionStatus(null);
  }, [video.id, video.liked, video.saved, video.likes]);

  useEffect(() => {
    void recordVideoPlaybackEvent(video.id, {
      eventType: "START",
      positionSeconds: 0,
      metadata: { source: "learner-video-detail" },
    }).catch(() => undefined);

    return () => {
      void recordVideoPlaybackEvent(video.id, {
        eventType: "PAUSE",
        positionSeconds: 0,
        metadata: { source: "learner-video-detail-unmount" },
      }).catch(() => undefined);
    };
  }, [video.id]);

  const toggleSaved = async () => {
    const next = !saved;
    setSaved(next);
    try {
      await (next ? saveVideo(video.id) : unsaveVideo(video.id));
      if (next) {
        void recordVideoPlaybackEvent(video.id, {
          eventType: "BOOKMARK",
          positionSeconds: 0,
          metadata: { source: "save-video" },
        }).catch(() => undefined);
      }
    } catch {
      setSaved(!next);
    }
  };

  const toggleLiked = async () => {
    const next = !liked;
    setLiked(next);
    setLikes(current => Math.max(0, current + (next ? 1 : -1)));
    try {
      const updated = await (next ? likeVideo(video.id) : unlikeVideo(video.id));
      setLiked(updated.liked);
      setLikes(updated.likes);
    } catch {
      setLiked(!next);
      setLikes(current => Math.max(0, current + (next ? -1 : 1)));
    }
  };

  const submitPracticeVideo = async () => {
    if (!submissionFile) {
      setSubmissionStatus("Vui lòng chọn video bài tập của bạn.");
      return;
    }
    if (!submissionFile.type.startsWith("video/")) {
      setSubmissionStatus("Tệp đã chọn không phải video hợp lệ.");
      return;
    }
    if (submissionFile.size > 500 * 1024 * 1024) {
      setSubmissionStatus("Video nộp cho HLV không được vượt quá 500MB.");
      return;
    }
    setSubmitting(true);
    setSubmissionStatus(null);
    try {
      await submitVideoForReview(video.id, {
        file: submissionFile,
        note: submissionNote.trim() || undefined,
      });
      setSubmissionFile(null);
      setSubmissionNote("");
      setSubmissionStatus("Đã nộp video. HLV sẽ xem và nhận xét trong trang Coach Video Studio.");
    } catch (error) {
      setSubmissionStatus(error instanceof Error ? error.message : "Không nộp được video. Vui lòng thử lại.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/70 backdrop-blur-sm p-4 pt-6">
      <div className="w-full max-w-5xl bg-white rounded-3xl overflow-hidden shadow-2xl my-auto">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-gray-100">
          <div className="flex items-center gap-2 text-gray-500">
            <Globe className="w-4 h-4 text-violet-500" />
            <span style={{ fontSize: "0.82rem", fontWeight: 600 }} className="text-violet-600">Video 360°</span>
            <span className="text-gray-300">/</span>
            <span style={{ fontSize: "0.82rem" }} className="truncate max-w-[200px]">{video.title}</span>
          </div>
          <button onClick={onClose} className="p-2 rounded-xl hover:bg-gray-100 transition-colors">
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <div className="flex flex-col xl:flex-row">
          {/* Left: Player + Info */}
          <div className="flex-1 min-w-0 p-5 space-y-4">
            {/* Player */}
            {video.is360 ? (
              video.videoUrl ? (
                <Video360Player sourceUrl={video.videoUrl} sourceName={video.title} />
              ) : (
                <div className="relative w-full overflow-hidden rounded-2xl bg-black" style={{ aspectRatio: "16/9" }}>
                  <img src={video.thumbnail} alt={video.title} className="w-full h-full object-cover opacity-60" />
                  <div className="absolute inset-0 flex items-center justify-center px-6 text-center text-white" style={{ fontSize: "0.9rem", fontWeight: 700 }}>
                    Video này chưa có videoUrl từ API.
                  </div>
                </div>
              )
            ) : (
              <div className="relative w-full overflow-hidden rounded-2xl bg-black" style={{ aspectRatio: "16/9" }}>
                {video.videoUrl ? (
                  <video
                    src={video.videoUrl}
                    poster={video.thumbnail || undefined}
                    controls
                    playsInline
                    className="w-full h-full object-contain bg-black"
                    onPlay={() => void recordVideoPlaybackEvent(video.id, {
                      eventType: "START",
                      positionSeconds: 0,
                      metadata: { source: "learner-video-player" },
                    }).catch(() => undefined)}
                    onPause={(event) => void recordVideoPlaybackEvent(video.id, {
                      eventType: "PAUSE",
                      positionSeconds: Math.floor(event.currentTarget.currentTime || 0),
                      metadata: { source: "learner-video-player" },
                    }).catch(() => undefined)}
                  />
                ) : (
                  <>
                    <img src={video.thumbnail} alt={video.title} className="w-full h-full object-cover opacity-60" />
                    <div className="absolute inset-0 flex items-center justify-center px-6 text-center text-white" style={{ fontSize: "0.9rem", fontWeight: 700 }}>
                      Video này chưa có videoUrl từ API.
                    </div>
                    <div className="absolute bottom-3 right-3 bg-black/70 text-white px-2.5 py-1 rounded-lg" style={{ fontSize: "0.75rem", fontWeight: 600 }}>
                      {video.duration}
                    </div>
                  </>
                )}
              </div>
            )}

            {/* Title & Actions */}
            <div>
              <div className="flex items-start justify-between gap-3">
                <h2 className="text-gray-900 flex-1" style={{ fontWeight: 800, fontSize: "1.15rem", lineHeight: 1.3 }}>
                  {video.title}
                </h2>
                {video.is360 && (
                  <div className="shrink-0 flex items-center gap-1.5 bg-violet-50 border border-violet-200 px-2.5 py-1.5 rounded-xl">
                    <Globe className="w-3.5 h-3.5 text-violet-500" />
                    <span style={{ fontSize: "0.72rem", fontWeight: 700 }} className="text-violet-600">360° Interactive</span>
                  </div>
                )}
              </div>

              {/* Stats row */}
              <div className="flex items-center gap-3 mt-2 flex-wrap">
                <div className="flex items-center gap-1">
                  <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
                  <span style={{ fontWeight: 700, fontSize: "0.88rem" }} className="text-gray-800">{video.rating}</span>
                </div>
                <div className="flex items-center gap-1 text-gray-500">
                  <Eye className="w-3.5 h-3.5" />
                  <span style={{ fontSize: "0.82rem" }}>{video.views} lượt xem</span>
                </div>
                <div className="flex items-center gap-1 text-gray-500">
                  <Clock className="w-3.5 h-3.5" />
                  <span style={{ fontSize: "0.82rem" }}>{video.duration}</span>
                </div>
                <LevelBadge level={video.level} />
                <span style={{ fontSize: "0.75rem" }} className="text-gray-400">{video.uploadedAt}</span>
              </div>

              {/* Action buttons */}
              <div className="flex items-center gap-2 mt-3 flex-wrap">
                <button
                  onClick={() => void toggleLiked()}
                  className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl border transition-all ${liked ? "bg-red-50 border-red-200 text-red-500" : "border-gray-200 text-gray-600 hover:bg-gray-50"}`}
                  style={{ fontSize: "0.8rem", fontWeight: 600 }}
                >
                  <Heart className={`w-4 h-4 ${liked ? "fill-red-500" : ""}`} />
                  {likes}
                </button>
                <button
                  onClick={() => void toggleSaved()}
                  className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl border transition-all ${saved ? "bg-violet-50 border-violet-200 text-violet-600" : "border-gray-200 text-gray-600 hover:bg-gray-50"}`}
                  style={{ fontSize: "0.8rem", fontWeight: 600 }}
                >
                  <BookmarkPlus className="w-4 h-4" />
                  {saved ? "Đã lưu" : "Lưu lại"}
                </button>
                <button className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-gray-200 text-gray-600 hover:bg-gray-50 transition-colors" style={{ fontSize: "0.8rem", fontWeight: 600 }}>
                  <Share2 className="w-4 h-4" />
                  Chia sẻ
                </button>
                <button className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-gray-200 text-gray-600 hover:bg-gray-50 transition-colors" style={{ fontSize: "0.8rem", fontWeight: 600 }}>
                  <Download className="w-4 h-4" />
                  Tải về
                </button>
              </div>
            </div>

            {/* Coach info */}
            <div className="flex items-center gap-3 p-4 rounded-2xl bg-gray-50 border border-gray-100">
              <img src={video.coachAvatar} alt={video.coachName}
                className="w-12 h-12 rounded-2xl object-cover shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <span style={{ fontWeight: 700, fontSize: "0.95rem" }} className="text-gray-900">{video.coachName}</span>
                  {video.coachVerified && <CheckCircle className="w-4 h-4 text-blue-500 fill-blue-50" />}
                </div>
                <div style={{ fontSize: "0.75rem" }} className="text-gray-500">
                  HLV chuyên nghiệp · {video.sportEmoji} {video.sport}
                </div>
              </div>
              <button className="shrink-0 px-4 py-2 bg-orange-500 text-white rounded-xl hover:bg-orange-600 transition-colors" style={{ fontSize: "0.82rem", fontWeight: 700 }}>
                Đặt lịch
              </button>
            </div>

            {/* Description */}
            <div>
              <div style={{ fontWeight: 700, fontSize: "0.9rem" }} className="text-gray-900 mb-2">Mô tả</div>
              <p style={{ fontSize: "0.82rem", lineHeight: 1.7 }} className="text-gray-600">{video.description}</p>
              <div className="flex flex-wrap gap-1.5 mt-3">
                {video.tags.map(tag => (
                  <span key={tag} className="px-2.5 py-1 bg-gray-100 text-gray-600 rounded-lg" style={{ fontSize: "0.72rem", fontWeight: 500 }}>
                    #{tag}
                  </span>
                ))}
              </div>
            </div>
            <div className="rounded-2xl border-2 border-dashed border-violet-200 bg-violet-50/50 p-4">
              <div className="flex flex-col gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-violet-100 flex items-center justify-center shrink-0">
                    <Upload className="w-5 h-5 text-violet-500" />
                  </div>
                  <div className="flex-1">
                    <div style={{ fontWeight: 700, fontSize: "0.88rem" }} className="text-gray-900">Nộp video bài tập của bạn</div>
                    <div style={{ fontSize: "0.75rem" }} className="text-gray-500">HLV sẽ dùng video này để so sánh với bài mẫu và gửi nhận xét. Tối đa 500MB.</div>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-2">
                  <input type="file" accept="video/*" onChange={event => setSubmissionFile(event.target.files?.[0] ?? null)} className="rounded-xl border border-violet-100 bg-white px-3 py-2 text-gray-600" style={{ fontSize: "0.78rem", fontWeight: 600 }} />
                  <button onClick={() => void submitPracticeVideo()} disabled={submitting} className="px-4 py-2 bg-violet-500 text-white rounded-xl hover:bg-violet-600 disabled:opacity-60 transition-colors" style={{ fontSize: "0.78rem", fontWeight: 700 }}>
                    {submitting ? "Đang nộp..." : "Nộp video"}
                  </button>
                </div>
                <textarea value={submissionNote} onChange={event => setSubmissionNote(event.target.value)} placeholder="Ghi chú cho HLV nếu cần..." className="min-h-20 rounded-xl border border-violet-100 bg-white px-3 py-2 outline-none focus:border-violet-300" style={{ fontSize: "0.78rem" }} />
                {submissionStatus && <div className="rounded-xl border border-violet-100 bg-white px-3 py-2 text-violet-700" style={{ fontSize: "0.78rem", fontWeight: 600 }}>{submissionStatus}</div>}
              </div>
            </div>

          </div>

          {/* Right: Related Videos */}
          <div className="xl:w-80 shrink-0 border-t xl:border-t-0 xl:border-l border-gray-100 p-5 space-y-4">
            <div style={{ fontWeight: 700, fontSize: "0.95rem" }} className="text-gray-900">Video liên quan</div>
            <div className="space-y-3">
              {related.map(v => (
                <div
                  key={v.id}
                  className="flex gap-3 cursor-pointer group"
                  onClick={() => onVideoSelect(v)}
                >
                  <div className="relative w-28 rounded-xl overflow-hidden shrink-0" style={{ aspectRatio: "16/9" }}>
                    <img src={v.thumbnail} alt={v.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                    {v.is360 && (
                      <div className="absolute bottom-1 left-1 bg-violet-600/90 px-1.5 py-0.5 rounded-md">
                        <span className="text-white" style={{ fontSize: "0.55rem", fontWeight: 700 }}>360°</span>
                      </div>
                    )}
                    <div className="absolute bottom-1 right-1 bg-black/70 text-white px-1.5 py-0.5 rounded-md" style={{ fontSize: "0.6rem", fontWeight: 600 }}>
                      {v.duration}
                    </div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-gray-900 line-clamp-2 group-hover:text-violet-600 transition-colors" style={{ fontSize: "0.8rem", fontWeight: 600, lineHeight: 1.4 }}>
                      {v.title}
                    </div>
                    <div className="flex items-center gap-1.5 mt-1">
                      <span style={{ fontSize: "0.7rem" }} className="text-gray-500">{v.coachName}</span>
                    </div>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <Eye className="w-3 h-3 text-gray-400" />
                      <span style={{ fontSize: "0.68rem" }} className="text-gray-400">{v.views}</span>
                      <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
                      <span style={{ fontSize: "0.68rem", fontWeight: 600 }} className="text-gray-600">{v.rating}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

          </div>
        </div>
      </div>

    </div>
  );
}

// ─── Main VideoLibrary Component ──────────────────────────────────────────────
interface VideoLibraryProps {
  onNavigate?: (view: string) => void;
}

export function VideoLibrary({ onNavigate }: VideoLibraryProps) {
  const [activeCategory, setActiveCategory] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("Mới nhất");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [selectedVideo, setSelectedVideo] = useState<VideoItem | null>(null);
  const [show360Only, setShow360Only] = useState(false);
  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [loadingVideos, setLoadingVideos] = useState(true);
  const [showSavedOnly, setShowSavedOnly] = useState(false);
  const [loadingSaved, setLoadingSaved] = useState(false);
  const [videoNotice, setVideoNotice] = useState<string | null>(null);
  const [showAiAnalyzer, setShowAiAnalyzer] = useState(false);
  const [mySubmissions, setMySubmissions] = useState<CoachVideoSubmission[]>([]);

  const loadVideos = useCallback(() => {
    setVideoNotice(null);
    getVideos()
      .then((items) => {
        setVideos(items.map(mapApiVideo));
      })
      .catch(() => {
        setVideos([]);
        setVideoNotice("Không tải được API danh sách video.");
      })
      .finally(() => setLoadingVideos(false));
  }, []);

  useEffect(() => {
    loadVideos();
  }, [loadVideos]);

  useEffect(() => {
    getMyVideoSubmissions().then(setMySubmissions).catch(() => setMySubmissions([]));
  }, []);

  const loadSavedVideos = async () => {
    const next = !showSavedOnly;
    setShowSavedOnly(next);
    if (!next) {
      loadVideos();
      return;
    }

    setLoadingSaved(true);
    setVideoNotice(null);
    try {
      const savedItems = await getSavedVideos();
      setVideos(savedItems.map(mapApiVideo));
    } catch (err) {
      setVideoNotice(err instanceof Error ? err.message : "Không tải được video đã lưu.");
    } finally {
      setLoadingSaved(false);
    }
  };

  const openVideoDetail = async (video: VideoItem) => {
    setSelectedVideo(video);
    const numericId = Number(video.id);
    if (!Number.isFinite(numericId)) return;

    try {
      const detail = await getVideo(numericId);
      const mapped = mapApiVideo(detail, 0);
      setSelectedVideo(mapped);
      setVideos(prev => prev.map(item => item.id === mapped.id ? mapped : item));
    } catch {
      // Keep the selected list item open if the detail endpoint fails.
    }
  };

  const filtered = videos.filter(v => {
    const matchCat = activeCategory === "all" || v.category === activeCategory;
    const matchSearch = !searchQuery || v.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      v.coachName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      v.sport.toLowerCase().includes(searchQuery.toLowerCase());
    const match360 = !show360Only || v.is360;
    return matchCat && matchSearch && match360;
  });
  const categoryCounts = CATEGORIES.reduce<Record<string, number>>((acc, cat) => {
    acc[cat.id] = cat.id === "all" ? videos.length : videos.filter(video => video.category === cat.id).length;
    return acc;
  }, {});
  const totalViews = videos.reduce((sum, video) => sum + video.viewCount, 0);
  const totalLikes = videos.reduce((sum, video) => sum + video.likes, 0);

  const featured = videos.find(v => v.isFeatured) || videos[0] || null;
  const submissionHistory = mySubmissions.length > 0 ? (
    <section className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm">
      <div className="mb-3 flex items-center justify-between">
        <div>
          <div className="text-sm font-extrabold text-gray-900">Video đã nộp cho HLV</div>
          <div className="mt-0.5 text-xs text-gray-500">Theo dõi trạng thái và nhận xét ngay trong tài khoản.</div>
        </div>
        <span className="rounded-full bg-violet-50 px-2.5 py-1 text-xs font-bold text-violet-600">{mySubmissions.length} bài</span>
      </div>
      <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">
        {mySubmissions.slice(0, 6).map(submission => {
          const reviewed = submission.status === "PASSED" || submission.status === "FAILED" || submission.status === "REVIEWED";
          return (
            <div key={submission.id} className="rounded-xl border border-gray-100 bg-gray-50 p-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 truncate text-sm font-bold text-gray-800">{submission.videoTitle || "Bài tập video"}</div>
                <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-extrabold ${reviewed ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`}>{reviewed ? "Đã nhận xét" : "Chờ HLV"}</span>
              </div>
              {submission.totalScore != null && <div className="mt-2 text-xs font-bold text-violet-700">Điểm: {submission.totalScore.toFixed(1)}/10</div>}
              {submission.feedback && <p className="mt-1 line-clamp-2 text-xs leading-5 text-gray-500">{submission.feedback}</p>}
            </div>
          );
        })}
      </div>
    </section>
  ) : null;

  if (loadingVideos) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <div className="animate-spin w-8 h-8 border-4 border-violet-500 border-t-transparent rounded-full mb-4"></div>
        <div className="text-gray-500 font-medium">Đang tải dữ liệu video...</div>
      </div>
    );
  }

  if (!featured) {
    return (
      <div className="space-y-4">
        <div className="flex flex-col gap-3 rounded-2xl bg-gradient-to-r from-slate-950 to-slate-900 p-5 text-white sm:flex-row sm:items-center sm:justify-between">
          <div><div className="font-extrabold">Bạn đã có video bài tập?</div><div className="mt-1 text-xs text-slate-300">Tải video lên để nhận điểm và góp ý trước khi gửi HLV.</div></div>
          <button type="button" onClick={() => setShowAiAnalyzer(value => !value)} className="inline-flex items-center justify-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-extrabold hover:bg-orange-600"><Sparkles className="h-4 w-4" />{showAiAnalyzer ? "Đóng phân tích" : "Phân tích video"}</button>
        </div>
        {showAiAnalyzer && <VideoAiUploadPanel roleLabel="Học viên" tone="orange" />}
        {submissionHistory}
        <div className="flex flex-col items-center justify-center py-16 bg-white rounded-2xl border border-gray-100">
          <div style={{ fontSize: "3rem" }} className="mb-3">🎬</div>
          <div className="text-gray-700 font-bold">Chưa có video hướng dẫn từ HLV</div>
          {videoNotice && <div className="mt-2 text-amber-600" style={{ fontSize: "0.82rem", fontWeight: 600 }}>{videoNotice}</div>}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 rounded-2xl bg-gradient-to-r from-slate-950 to-slate-900 p-5 text-white sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="font-extrabold">Phân tích video bài tập trước khi nộp</div>
          <div className="mt-1 text-xs text-slate-300">Kết quả AI để tham khảo; video nộp cho HLV vẫn được lưu riêng theo tài khoản.</div>
        </div>
        <button type="button" onClick={() => setShowAiAnalyzer(value => !value)} className="inline-flex items-center justify-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-extrabold hover:bg-orange-600">
          <Sparkles className="h-4 w-4" /> {showAiAnalyzer ? "Đóng phân tích" : "Phân tích video"}
        </button>
      </div>
      {showAiAnalyzer && <VideoAiUploadPanel roleLabel="Học viên" tone="orange" />}
      {submissionHistory}

      {videoNotice && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2 text-amber-700" style={{ fontSize: "0.78rem", fontWeight: 600 }}>
          {videoNotice}
        </div>
      )}

      {/* ── Stats bar ── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { icon: "🎬", label: "Tổng video",    value: String(videos.length),  sub: "từ HLV chuyên nghiệp" },
          { icon: "🌐", label: "Video 360°",    value: String(videos.filter(video => video.is360).length),   sub: "xem được trực tiếp"  },
          { icon: "👁️", label: "Lượt xem", value: formatViews(totalViews), sub: "từ API video" },
          { icon: "⭐", label: "Lượt thích", value: String(totalLikes), sub: "từ API video" },
        ].map(s => (
          <div key={s.label} className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm">
            <div className="flex items-center gap-2 mb-1.5">
              <span style={{ fontSize: "1.2rem" }}>{s.icon}</span>
              <span style={{ fontSize: "0.75rem", fontWeight: 600 }} className="text-gray-500">{s.label}</span>
            </div>
            <div style={{ fontWeight: 800, fontSize: "1.5rem", lineHeight: 1 }} className="text-gray-900">{s.value}</div>
            <div style={{ fontSize: "0.68rem" }} className="text-gray-400 mt-0.5">{s.sub}</div>
          </div>
        ))}
      </div>

      {/* ── Featured Video ── */}
      <div className="relative bg-gradient-to-br from-gray-900 to-violet-950 rounded-3xl overflow-hidden border border-white/5 shadow-xl">
        {/* BG image */}
        <img src={featured.thumbnail} alt="" className="absolute inset-0 w-full h-full object-cover opacity-25" />
        <div className="absolute inset-0 bg-gradient-to-r from-gray-950/90 via-gray-900/60 to-transparent" />

        <div className="relative flex flex-col lg:flex-row items-center gap-6 p-6 lg:p-8">
          {/* Left content */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-3">
              <span className="flex items-center gap-1 bg-orange-500/20 border border-orange-500/30 text-orange-400 px-2.5 py-1 rounded-xl" style={{ fontSize: "0.72rem", fontWeight: 700 }}>
                <Flame className="w-3 h-3" /> Video nổi bật
              </span>
              <span className="flex items-center gap-1 bg-violet-500/20 border border-violet-400/30 text-violet-300 px-2.5 py-1 rounded-xl" style={{ fontSize: "0.72rem", fontWeight: 700 }}>
                <Globe className="w-3 h-3" /> 360° Interactive
              </span>
            </div>

            <h2 className="text-white mb-2" style={{ fontWeight: 800, fontSize: "1.4rem", lineHeight: 1.3 }}>
              {featured.title}
            </h2>

            <div className="flex items-center gap-2 mb-3">
              <img src={featured.coachAvatar} alt="" className="w-8 h-8 rounded-xl object-cover" />
              <span style={{ fontSize: "0.85rem", fontWeight: 600 }} className="text-gray-200">{featured.coachName}</span>
              <CheckCircle className="w-4 h-4 text-blue-400" />
            </div>

            <p style={{ fontSize: "0.85rem", lineHeight: 1.7 }} className="text-gray-400 mb-4 line-clamp-2">
              {featured.description}
            </p>

            <div className="flex items-center gap-4 mb-5 flex-wrap">
              <div className="flex items-center gap-1.5">
                <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
                <span style={{ fontWeight: 700, fontSize: "0.88rem" }} className="text-white">{featured.rating}</span>
              </div>
              <div className="flex items-center gap-1.5 text-gray-400">
                <Eye className="w-4 h-4" />
                <span style={{ fontSize: "0.82rem" }}>{featured.views} lượt xem</span>
              </div>
              <div className="flex items-center gap-1.5 text-gray-400">
                <Clock className="w-4 h-4" />
                <span style={{ fontSize: "0.82rem" }}>{featured.duration}</span>
              </div>
            </div>

            <div className="flex items-center gap-3 flex-wrap">
              <button
                onClick={() => void openVideoDetail(featured)}
                className="flex items-center gap-2 px-5 py-2.5 bg-white text-gray-900 rounded-xl hover:bg-gray-100 transition-colors"
                style={{ fontWeight: 700, fontSize: "0.88rem" }}
              >
                <Play className="w-4 h-4" /> Xem ngay
              </button>
              <button
                onClick={() => void openVideoDetail(featured)}
                className="flex items-center gap-2 px-5 py-2.5 bg-violet-500/20 border border-violet-400/40 text-violet-300 rounded-xl hover:bg-violet-500/30 transition-colors"
                style={{ fontWeight: 600, fontSize: "0.88rem" }}
              >
                <Globe className="w-4 h-4" /> Thử 360°
              </button>
            </div>
          </div>

          {/* Right: mini preview */}
          <div className="lg:w-80 xl:w-96 w-full shrink-0">
            <div className="relative rounded-2xl overflow-hidden shadow-2xl cursor-pointer group" style={{ aspectRatio: "16/9" }}
              onClick={() => void openVideoDetail(featured)}>
              <img src={featured.thumbnail} alt={featured.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
              <div className="absolute inset-0 bg-black/30 group-hover:bg-black/10 transition-colors flex items-center justify-center">
                <div className="w-16 h-16 rounded-full bg-white/20 backdrop-blur-sm border-2 border-white/40 flex items-center justify-center">
                  <Play className="w-7 h-7 text-white ml-1" />
                </div>
              </div>
              {/* 360 badge */}
              <div className="absolute top-3 right-3 flex items-center gap-1.5 bg-violet-600/90 px-2.5 py-1.5 rounded-xl">
                <Globe className="w-3.5 h-3.5 text-white" />
                <span className="text-white" style={{ fontSize: "0.72rem", fontWeight: 700 }}>360°</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Search + Filter bar ── */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        {/* Search */}
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Tìm kiếm video, HLV, môn thể thao..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl focus:outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-100 transition-all"
            style={{ fontSize: "0.85rem" }}
          />
        </div>

        {/* Sort */}
        <select
          value={sortBy}
          onChange={e => setSortBy(e.target.value)}
          className="px-3 py-2.5 bg-white border border-gray-200 rounded-xl focus:outline-none focus:border-violet-400 text-gray-600"
          style={{ fontSize: "0.82rem" }}
        >
          {SORT_OPTIONS.map(o => <option key={o}>{o}</option>)}
        </select>

        {/* 360 filter toggle */}
        <button
          onClick={() => setShow360Only(f => !f)}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border transition-all ${show360Only ? "bg-violet-500 border-violet-500 text-white" : "bg-white border-gray-200 text-gray-600 hover:border-violet-300"}`}
          style={{ fontSize: "0.82rem", fontWeight: 600 }}
        >
          <Globe className="w-4 h-4" />
          <span className="hidden sm:inline">Chỉ 360°</span>
        </button>

        <button
          onClick={() => void loadSavedVideos()}
          disabled={loadingSaved}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border transition-all disabled:opacity-70 ${showSavedOnly ? "bg-emerald-500 border-emerald-500 text-white" : "bg-white border-gray-200 text-gray-600 hover:border-emerald-300"}`}
          style={{ fontSize: "0.82rem", fontWeight: 600 }}
        >
          <BookmarkPlus className="w-4 h-4" />
          <span className="hidden sm:inline">{loadingSaved ? "Đang tải..." : "Đã lưu"}</span>
        </button>

        {/* View toggle */}
        <div className="flex gap-1 bg-gray-100 p-1 rounded-xl">
          <button
            onClick={() => setViewMode("grid")}
            className={`p-2 rounded-lg transition-all ${viewMode === "grid" ? "bg-white shadow-sm text-gray-900" : "text-gray-400 hover:text-gray-600"}`}
          >
            <Grid3X3 className="w-4 h-4" />
          </button>
          <button
            onClick={() => setViewMode("list")}
            className={`p-2 rounded-lg transition-all ${viewMode === "list" ? "bg-white shadow-sm text-gray-900" : "text-gray-400 hover:text-gray-600"}`}
          >
            <List className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* ── Categories ── */}
      <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
        {CATEGORIES.map(cat => (
          <button
            key={cat.id}
            onClick={() => setActiveCategory(cat.id)}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-xl border whitespace-nowrap transition-all shrink-0 ${
              activeCategory === cat.id
                ? "bg-violet-500 border-violet-500 text-white shadow-md shadow-violet-200"
                : "bg-white border-gray-200 text-gray-600 hover:border-violet-300 hover:text-violet-600"
            }`}
            style={{ fontSize: "0.82rem", fontWeight: activeCategory === cat.id ? 700 : 500 }}
          >
            <span>{cat.emoji}</span>
            <span>{cat.label}</span>
            <span className={`px-1.5 py-0.5 rounded-full ${activeCategory === cat.id ? "bg-white/20 text-white" : "bg-gray-100 text-gray-500"}`}
              style={{ fontSize: "0.65rem", fontWeight: 700 }}>
              {categoryCounts[cat.id] ?? 0}
            </span>
          </button>
        ))}
      </div>

      {/* ── Results count ── */}
      <div className="flex items-center justify-between">
        <div style={{ fontSize: "0.85rem" }} className="text-gray-500">
          Hiển thị <span style={{ fontWeight: 700 }} className="text-gray-900">{filtered.length}</span> video
          {show360Only && <span className="ml-1 text-violet-500">· chỉ 360°</span>}
          {showSavedOnly && <span className="ml-1 text-emerald-500">· video đã lưu</span>}
          {searchQuery && <span className="ml-1">cho "<span className="text-gray-900 font-semibold">{searchQuery}</span>"</span>}
        </div>
      </div>

      {/* ── Video Grid ── */}
      {viewMode === "grid" ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map(v => (
            <VideoCard key={v.id} video={v} onClick={() => void openVideoDetail(v)} />
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(v => (
            <div
              key={v.id}
              className="flex gap-4 bg-white rounded-2xl p-4 border border-gray-100 shadow-sm hover:shadow-md hover:border-violet-200 transition-all cursor-pointer group"
              onClick={() => void openVideoDetail(v)}
            >
              <div className="relative w-40 sm:w-48 shrink-0 rounded-xl overflow-hidden" style={{ aspectRatio: "16/9" }}>
                <img src={v.thumbnail} alt={v.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                {v.is360 && (
                  <div className="absolute top-1.5 left-1.5 flex items-center gap-1 bg-violet-600/90 px-1.5 py-0.5 rounded-lg">
                    <Globe className="w-2.5 h-2.5 text-white" />
                    <span className="text-white" style={{ fontSize: "0.6rem", fontWeight: 700 }}>360°</span>
                  </div>
                )}
                <div className="absolute bottom-1.5 right-1.5 bg-black/70 text-white px-1.5 py-0.5 rounded-md" style={{ fontSize: "0.65rem", fontWeight: 600 }}>
                  {v.duration}
                </div>
              </div>
              <div className="flex-1 min-w-0 flex flex-col justify-between py-0.5">
                <div>
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <h3 className="text-gray-900 line-clamp-2 group-hover:text-violet-600 transition-colors" style={{ fontWeight: 700, fontSize: "0.92rem" }}>
                      {v.title}
                    </h3>
                    {v.isHot && <span className="shrink-0 flex items-center gap-0.5 bg-orange-100 text-orange-600 px-2 py-0.5 rounded-lg" style={{ fontSize: "0.65rem", fontWeight: 700 }}>
                      <Flame className="w-2.5 h-2.5" /> HOT
                    </span>}
                  </div>
                  <div className="flex items-center gap-1.5 mb-2">
                    <img src={v.coachAvatar} alt="" className="w-5 h-5 rounded-md object-cover" />
                    <span style={{ fontSize: "0.75rem", fontWeight: 600 }} className="text-gray-600">{v.coachName}</span>
                    {v.coachVerified && <CheckCircle className="w-3 h-3 text-blue-500" />}
                    <span className="text-gray-300">·</span>
                    <span style={{ fontSize: "0.72rem" }} className="text-gray-400">{v.sportEmoji} {v.sport}</span>
                  </div>
                  <p style={{ fontSize: "0.78rem", lineHeight: 1.6 }} className="text-gray-500 line-clamp-2 hidden sm:block">
                    {v.description}
                  </p>
                </div>
                <div className="flex items-center gap-3 mt-2 flex-wrap">
                  <div className="flex items-center gap-1">
                    <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                    <span style={{ fontSize: "0.75rem", fontWeight: 700 }} className="text-gray-700">{v.rating}</span>
                  </div>
                  <div className="flex items-center gap-1 text-gray-400">
                    <Eye className="w-3 h-3" />
                    <span style={{ fontSize: "0.72rem" }}>{v.views}</span>
                  </div>
                  <LevelBadge level={v.level} />
                  <span style={{ fontSize: "0.7rem" }} className="text-gray-400">{v.uploadedAt}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── Empty state ── */}
      {filtered.length === 0 && (
        <div className="flex flex-col items-center justify-center py-16 bg-white rounded-2xl border border-gray-100">
          <div style={{ fontSize: "3rem" }} className="mb-3">🎬</div>
          <div style={{ fontWeight: 700, fontSize: "1rem" }} className="text-gray-700 mb-1">Không tìm thấy video</div>
          <p style={{ fontSize: "0.82rem" }} className="text-gray-400">Thử thay đổi bộ lọc hoặc từ khóa tìm kiếm</p>
          <button onClick={() => { setSearchQuery(""); setActiveCategory("all"); setShow360Only(false); }}
            className="mt-4 px-4 py-2 bg-violet-500 text-white rounded-xl hover:bg-violet-600 transition-colors"
            style={{ fontSize: "0.82rem", fontWeight: 600 }}>
            Xóa bộ lọc
          </button>
        </div>
      )}

      {/* ── Video Detail Modal ── */}
      {selectedVideo && (
        <VideoDetail
          video={selectedVideo}
          allVideos={videos}
          onClose={() => setSelectedVideo(null)}
          onVideoSelect={v => void openVideoDetail(v)}
        />
      )}
    </div>
  );
}
