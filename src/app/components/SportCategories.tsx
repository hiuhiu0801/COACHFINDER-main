import { useEffect, useState } from "react";
import { RefreshCw, Trophy } from "lucide-react";
import { useNavigate } from "react-router";
import { getCategories } from "../api/coaches";
import type { Category } from "../types/coach";

const CATEGORY_IMAGES = [
  "https://images.unsplash.com/photo-1758875569414-120ebc62ada3?auto=format&fit=crop&q=80&w=900",
  "https://images.unsplash.com/photo-1574772135913-d519461c3996?auto=format&fit=crop&q=80&w=900",
  "https://images.unsplash.com/photo-1506833787259-9d3b2eca6cdf?auto=format&fit=crop&q=80&w=900",
  "https://images.unsplash.com/photo-1765872978468-b4c7b28e5622?auto=format&fit=crop&q=80&w=900",
];

export function SportCategories() {
  const navigate = useNavigate();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setError("");
    getCategories()
      .then((items) => {
        if (mounted) setCategories(items);
      })
      .catch((cause) => {
        if (!mounted) return;
        setCategories([]);
        setError(cause instanceof Error ? cause.message : "Không thể tải danh mục môn thể thao.");
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [reloadKey]);

  return (
    <section className="bg-gray-50 py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-14 text-center">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-orange-100 bg-orange-50 px-4 py-1.5"><Trophy className="h-4 w-4 text-orange-500" /><span className="text-sm font-semibold text-orange-500">Danh mục môn thể thao</span></div>
          <h2 className="mb-4 text-gray-900" style={{ fontSize: "clamp(1.8rem, 3vw, 2.5rem)", fontWeight: 800, lineHeight: 1.2 }}>Chọn môn thể thao của bạn</h2>
          <p className="mx-auto max-w-xl text-gray-500">Các môn huấn luyện được lấy trực tiếp từ danh mục đang hoạt động trên CoachFinder.</p>
        </div>

        {loading && <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4" aria-label="Đang tải danh mục">{[0, 1, 2, 3].map((item) => <div key={item} className="aspect-[4/3] animate-pulse rounded-2xl bg-gray-200" />)}</div>}

        {!loading && error && (
          <div className="rounded-2xl border border-red-100 bg-white p-10 text-center"><p className="font-semibold text-gray-800">Không thể tải danh mục</p><p className="mt-1 text-sm text-gray-500">{error}</p><button onClick={() => setReloadKey((value) => value + 1)} className="mx-auto mt-4 flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2 text-sm font-bold text-white"><RefreshCw className="h-4 w-4" /> Thử lại</button></div>
        )}

        {!loading && !error && categories.length === 0 && (
          <div className="rounded-2xl border border-dashed border-gray-200 bg-white p-10 text-center"><Trophy className="mx-auto h-10 w-10 text-gray-300" /><p className="mt-3 font-semibold text-gray-800">Chưa có môn thể thao</p><p className="mt-1 text-sm text-gray-500">Admin chưa tạo danh mục môn thể thao trên hệ thống.</p></div>
        )}

        {!loading && !error && categories.length > 0 && (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {categories.map((category, index) => (
              <button key={category.id} onClick={() => navigate("/auth")} className="group relative aspect-[4/3] cursor-pointer overflow-hidden rounded-2xl text-left">
                <img src={CATEGORY_IMAGES[index % CATEGORY_IMAGES.length]} alt="" className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-110" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
                <div className="absolute bottom-0 left-0 right-0 p-4"><div className="font-bold text-white">{category.name}</div><div className="mt-1 text-xs text-gray-300">Xem huấn luyện viên</div></div>
                <div className="absolute inset-0 rounded-2xl border-2 border-orange-400/0 transition-all group-hover:border-orange-400/60" />
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
