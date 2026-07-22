import { useEffect, useState } from "react";
import { BadgeCheck, Heart, MapPin, RefreshCw, Star, UserRound } from "lucide-react";
import { useNavigate } from "react-router";
import { getFeaturedCoaches } from "../api/coaches";
import type { Coach } from "../types/coach";

export function FeaturedCoaches() {
  const navigate = useNavigate();
  const [liked, setLiked] = useState<number[]>([]);
  const [coaches, setCoaches] = useState<Coach[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setError("");
    getFeaturedCoaches()
      .then((items) => {
        if (mounted) setCoaches(items.slice(0, 4));
      })
      .catch((cause) => {
        if (!mounted) return;
        setCoaches([]);
        setError(cause instanceof Error ? cause.message : "Không thể tải danh sách huấn luyện viên.");
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [reloadKey]);

  const openCoachSearch = () => navigate("/auth");

  return (
    <section className="bg-gray-50 py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-12 flex flex-col md:flex-row md:items-end md:justify-between">
          <div>
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-green-100 bg-green-50 px-4 py-1.5">
              <span className="text-green-600" style={{ fontSize: "0.85rem", fontWeight: 600 }}>Huấn luyện viên nổi bật</span>
            </div>
            <h2 className="text-gray-900" style={{ fontSize: "clamp(1.8rem, 3vw, 2.5rem)", fontWeight: 800, lineHeight: 1.2 }}>Tìm huấn luyện viên phù hợp</h2>
            <p className="mt-2 text-gray-500">Danh sách được lấy trực tiếp từ hồ sơ huấn luyện viên trên hệ thống.</p>
          </div>
          <button onClick={openCoachSearch} className="mt-4 flex items-center gap-1.5 text-orange-500 transition-colors hover:text-orange-600 md:mt-0" style={{ fontWeight: 600, fontSize: "0.9rem" }}>Xem tất cả HLV →</button>
        </div>

        {loading && (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4" aria-label="Đang tải huấn luyện viên">
            {[0, 1, 2, 3].map((item) => <div key={item} className="h-[420px] animate-pulse rounded-2xl border border-gray-100 bg-white"><div className="h-52 bg-gray-200" /><div className="space-y-3 p-4"><div className="h-5 w-2/3 rounded bg-gray-200" /><div className="h-4 w-1/2 rounded bg-gray-100" /><div className="h-16 rounded bg-gray-100" /></div></div>)}
          </div>
        )}

        {!loading && error && (
          <div className="rounded-2xl border border-red-100 bg-white p-10 text-center">
            <p className="font-semibold text-gray-800">Không thể tải huấn luyện viên</p>
            <p className="mt-1 text-sm text-gray-500">{error}</p>
            <button onClick={() => setReloadKey((value) => value + 1)} className="mx-auto mt-4 flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2 text-sm font-bold text-white"><RefreshCw className="h-4 w-4" /> Thử lại</button>
          </div>
        )}

        {!loading && !error && coaches.length === 0 && (
          <div className="rounded-2xl border border-dashed border-gray-200 bg-white p-10 text-center">
            <UserRound className="mx-auto h-10 w-10 text-gray-300" />
            <p className="mt-3 font-semibold text-gray-800">Chưa có huấn luyện viên nổi bật</p>
            <p className="mt-1 text-sm text-gray-500">Hồ sơ huấn luyện viên sẽ xuất hiện tại đây sau khi được cập nhật trên hệ thống.</p>
          </div>
        )}

        {!loading && !error && coaches.length > 0 && (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {coaches.map((coach) => (
              <article key={coach.id} className="group overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl">
                <div className="relative h-52 overflow-hidden bg-gray-100">
                  {coach.avatar ? <img src={coach.avatar} alt={coach.fullName} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" /> : <div className="flex h-full items-center justify-center"><UserRound className="h-16 w-16 text-gray-300" /></div>}
                  <button aria-label="Lưu huấn luyện viên" onClick={() => setLiked((current) => current.includes(coach.id) ? current.filter((id) => id !== coach.id) : [...current, coach.id])} className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 transition-transform hover:scale-110">
                    <Heart className="h-4 w-4" fill={liked.includes(coach.id) ? "#ef4444" : "none"} stroke={liked.includes(coach.id) ? "#ef4444" : "#6b7280"} />
                  </button>
                  <div className="absolute bottom-3 left-3 flex items-center gap-1 rounded-full bg-white/90 px-2.5 py-1">
                    <Star className="h-3.5 w-3.5 text-amber-400" fill="#fbbf24" />
                    <span className="text-sm font-bold text-gray-800">{coach.rating?.toFixed(1) ?? "Chưa có"}</span>
                    {typeof coach.reviewCount === "number" && <span className="text-xs text-gray-500">({coach.reviewCount})</span>}
                  </div>
                </div>
                <div className="p-4">
                  <div className="flex items-center gap-1.5"><h3 className="font-bold text-gray-900">{coach.fullName}</h3><BadgeCheck className="h-4 w-4 shrink-0 text-blue-500" /></div>
                  <p className="mt-1 text-sm text-gray-500">{coach.category || "Chưa cập nhật môn huấn luyện"}</p>
                  <div className="mt-3 flex items-start gap-1 text-sm text-gray-500"><MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" /><span>{coach.location || "Chưa cập nhật khu vực"}</span></div>
                  {typeof coach.experienceYears === "number" && <p className="mt-2 text-xs text-gray-500">{coach.experienceYears} năm kinh nghiệm</p>}
                  <div className="mt-4 flex items-center justify-between gap-3 border-t border-gray-100 pt-3">
                    <span className="font-bold text-gray-900">{typeof coach.price === "number" ? `${coach.price.toLocaleString("vi-VN")}đ/buổi` : "Liên hệ"}</span>
                    <button onClick={openCoachSearch} className="rounded-xl bg-gradient-to-r from-orange-500 to-red-500 px-4 py-2 text-sm font-semibold text-white">Xem hồ sơ</button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
