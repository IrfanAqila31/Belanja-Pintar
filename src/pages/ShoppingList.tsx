import { useState, useEffect } from "react";
import { getRecipeIngredients } from "../lib/gemini";
import {
  Plus,
  Trash2,
  WandSparkles,
  CheckCircle2,
  Circle,
  ShoppingBag,
  Loader2,
  ChevronRight,
  ClipboardList,
  History,
  LayoutDashboard,
  CheckCheck,
  Eraser,
  TrendingUp,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

// -- Tipe data buat barang belanjaan kita --
type Item = {
  id: number;
  name: string;
  completed: boolean;
  source: "manual" | "ai";
};

/**
 * Komponen buat nampilin satu baris barang belanjaan.
 * Sengaja ditaruh di luar biar gak kedip-kedip pas ngetik di input hehe.
 */
const RenderItem = ({
  item,
  onToggle,
  onDelete,
}: {
  item: Item;
  onToggle: (id: number) => void;
  onDelete: (id: number) => void;
}) => (
  <motion.article
    layout
    initial={{ opacity: 0, scale: 0.9 }}
    animate={{ opacity: 1, scale: 1 }}
    exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.2 } }}
    /* Pake article biar lebih semantic katanya bagus buat SEO */
    className={`group flex items-center justify-between p-4 rounded-3xl transition-all border-2 ${
      item.completed
        ? "bg-slate-50 border-slate-100 opacity-60"
        : "bg-white border-transparent shadow-sm hover:shadow-md hover:border-indigo-100"
    }`}
  >
    <div className="flex items-center gap-4 flex-1">
      {/* Tombol buat centang barangnya */}
      <button
        onClick={() => onToggle(item.id)}
        className={`transition-colors ${
          item.completed
            ? "text-indigo-500"
            : "text-slate-300 hover:text-indigo-500"
        }`}
      >
        {item.completed ? <CheckCircle2 size={24} /> : <Circle size={24} />}
      </button>

      {/* Nama barangnya, kalo udah dibeli ada garis coretnya */}
      <span
        className={`font-semibold text-slate-700 transition-all ${
          item.completed ? "line-through text-slate-400" : ""
        }`}
      >
        {item.name}
      </span>
    </div>

    {/* Tombol hapus kalo salah ketik atau gak jadi beli */}
    <button
      onClick={() => onDelete(item.id)}
      className="p-2 text-slate-300 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-all"
    >
      <Trash2 size={18} />
    </button>
  </motion.article>
);

const ShoppingList = () => {
  // -- State utama buat nyimpen semua barang belanjaan --
  // Cobain ambil data dari localStorage dulu pas pertama kali buka
  const [items, setItems] = useState<Item[]>(() => {
    try {
      const savedItems = localStorage.getItem("items");
      if (!savedItems) return [];

      const parsed = JSON.parse(savedItems) as Item[];
      // Migrasi data lama biar ada source-nya (manual/ai)
      return parsed.map((item) => ({
        ...item,
        source: item.source || "manual",
      }));
    } catch (error) {
      console.error("Waduh, gagal ambil data dari storage:", error);
      return [];
    }
  });

  // State buat input manual sama input AI
  const [input, setInput] = useState("");
  const [aiInput, setAiInput] = useState("");
  const [lastAiQuery, setLastAiQuery] = useState<string | null>(() => 
    localStorage.getItem("lastAiQuery")
  );
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Efek buat simpan otomatis ke localStorage tiap kali list-nya berubah
  useEffect(() => {
    localStorage.setItem("items", JSON.stringify(items));
  }, [items]);

  // Simpan query terakhir juga biar gak ilang pas refresh
  useEffect(() => {
    if (lastAiQuery) {
      localStorage.setItem("lastAiQuery", lastAiQuery);
    } else {
      localStorage.removeItem("lastAiQuery");
    }
  }, [lastAiQuery]);

  // Fungsi buat nambah barang manual
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;

    const newItem: Item = {
      id: Date.now(), // pake timestamp biar id-nya unik terus
      name: input.trim(),
      completed: false,
      source: "manual",
    };

    setItems((prev) => [newItem, ...prev]);
    setInput("");
  };

  // Fungsi buat manggil AI Gemini, nunggu responnya agak lama dikit hehe
  const handleAIGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiInput.trim()) return;

    setIsAiLoading(true);
    setError(null);

    try {
      const result = await getRecipeIngredients(aiInput);
      const newItems: Item[] = result.ingredients.map((name, index) => ({
        id: Date.now() + index,
        name,
        completed: false,
        source: "ai",
      }));

      setItems((prev) => [...newItems, ...prev]);
      setLastAiQuery(result.itemName);
      setAiInput("");
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "Duh, AI nya lagi capek kayaknya";
      setError(errorMessage);
    } finally {
      setIsAiLoading(false);
    }
  };

  // Fungsi buat nyalain/matiin status centang barang
  const toggleItem = (id: number) => {
    setItems((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, completed: !item.completed } : item,
      ),
    );
  };

  // Fungsi buat hapus satu barang
  const deleteItem = (id: number) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  // Fungsi buat bersihin barang yang udah dicentang
  const clearCompleted = () => {
    setItems((prev) => prev.filter((item) => !item.completed));
  };

  // Fungsi buat hapus semua list, ati-ati ya!
  const clearAll = () => {
    if (confirm("Serius mau hapus semua daftar belanjanya?")) {
      setItems([]);
      setLastAiQuery(null);
    }
  };

  // Itung-itungan buat statistik di dashboard
  const manualItems = items.filter((item) => item.source === "manual");
  const aiItems = items.filter((item) => item.source === "ai");
  const completedCount = items.filter((i) => i.completed).length;
  const pendingCount = items.length - completedCount;
  const progress = items.length > 0 ? (completedCount / items.length) * 100 : 0;

  return (
    <main className="min-h-screen py-8 lg:py-12 px-4 flex flex-col items-center">
      <div className="w-full max-w-6xl space-y-8">
        {/* Bagian Atas: Logo sama Judul Dashboard */}
        <motion.header
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center space-y-2 mb-10"
        >
          <div className="inline-flex p-3 bg-indigo-600 rounded-2xl shadow-lg shadow-indigo-100 text-white mb-2">
            <ShoppingBag size={32} />
          </div>
          <h1 className="text-4xl font-black tracking-tight text-slate-900 leading-none">
            Shopping <span className="text-indigo-600">Dashboard</span>
          </h1>
          <p className="text-slate-500 font-medium tracking-tight">
            Catatan belanja cerdas buatan saya sendiri.
          </p>
        </motion.header>

        {/* Layout Grid: Kiri buat manual, Kanan buat AI */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* SISI KIRI: DASHBOARD SAMA MANUAL LIST */}
          <aside className="lg:col-span-5 space-y-8">
            {/* Kartu Statistik Dashboard */}
            <section className="bg-white p-6 rounded-4xl shadow-xl shadow-slate-200/50 border border-slate-100 space-y-6">
              <header className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
                    <LayoutDashboard size={20} />
                  </div>
                  <h2 className="font-bold text-slate-800 text-lg leading-none">
                    Status Belanja
                  </h2>
                </div>
                <nav className="flex gap-2">
                  <button
                    onClick={clearCompleted}
                    disabled={completedCount === 0}
                    className="p-2 bg-slate-50 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-all disabled:opacity-30"
                    title="Hapus yang Selesai"
                  >
                    <CheckCheck size={20} />
                  </button>
                  <button
                    onClick={clearAll}
                    disabled={items.length === 0}
                    className="p-2 bg-slate-50 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-all disabled:opacity-30"
                    title="Hapus Semua"
                  >
                    <Eraser size={20} />
                  </button>
                </nav>
              </header>

              {/* Angka-angka statistik biar kelihatan pro hehe */}
              <div className="grid grid-cols-2 gap-4">
                <article className="bg-slate-50 p-4 rounded-3xl border border-slate-100">
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">
                    Masih Ada
                  </p>
                  <p className="text-2xl font-black text-slate-800">
                    {pendingCount}
                  </p>
                </article>
                <article className="bg-indigo-50/50 p-4 rounded-3xl border border-indigo-100 text-right">
                  <div className="flex justify-end items-center gap-1 mb-1">
                    <TrendingUp size={14} className="text-indigo-400" />
                    <p className="text-xs font-bold text-indigo-400 uppercase tracking-widest">
                      Selesai
                    </p>
                  </div>
                  <p className="text-2xl font-black text-indigo-600">
                    {completedCount}
                  </p>
                </article>
              </div>

              {/* Progress bar biar semangat lunasin belanjaannya */}
              <div className="space-y-2">
                <div className="flex justify-between text-[10px] font-black uppercase tracking-tighter text-slate-400">
                  <span>Progres Lunas</span>
                  <span>{Math.round(progress)}%</span>
                </div>
                <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden p-0.5">
                  <motion.div
                    className="h-full bg-indigo-500 rounded-full"
                    initial={{ width: 0 }}
                    animate={{ width: `${progress}%` }}
                    transition={{ duration: 1 }}
                  />
                </div>
              </div>
            </section>

            {/* Form Input Manual */}
            <section className="space-y-6">
              <div className="bg-white p-6 rounded-4xl shadow-xl shadow-slate-200/50 border border-slate-100">
                <header className="flex items-center gap-2 mb-4">
                  <div className="p-2 bg-slate-100 text-slate-600 rounded-xl">
                    <ClipboardList size={20} />
                  </div>
                  <h2 className="font-bold text-slate-800 text-lg leading-none">
                    Catatan Manual
                  </h2>
                </header>
                <form onSubmit={handleSubmit} className="flex gap-2">
                  <input
                    type="text"
                    value={input}
                    placeholder="Beli apa lagi ya..."
                    onChange={(e) => setInput(e.target.value)}
                    className="flex-1 bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 p-4 rounded-2xl outline-none transition-all placeholder:text-slate-400 text-sm font-medium"
                  />
                  <button
                    type="submit"
                    className="bg-slate-900 hover:bg-indigo-600 text-white px-4 rounded-2xl font-bold transition-all shadow-md active:scale-95"
                  >
                    <Plus size={20} />
                  </button>
                </form>
              </div>

              {/* List barang manual dipisahin di sini */}
              <div className="space-y-3 px-2">
                <AnimatePresence mode="popLayout" initial={false}>
                  {manualItems.map((item) => (
                    <RenderItem
                      key={item.id}
                      item={item}
                      onToggle={toggleItem}
                      onDelete={deleteItem}
                    />
                  ))}
                </AnimatePresence>
              </div>
            </section>
          </aside>

          {/* SISI KANAN: BAGIAN AI MASAK-MASAK */}
          <section className="lg:col-span-7 space-y-6">
            <header className="bg-linear-to-br from-emerald-500 to-teal-700 p-6 rounded-4xl shadow-2xl shadow-emerald-200/50 relative overflow-hidden">
              <div className="absolute top-[-20px] right-[-20px] opacity-20 text-white rotate-12">
                <WandSparkles size={160} />
              </div>
              <div className="relative z-10">
                <div className="flex items-center gap-2 mb-4 text-white">
                  <div className="p-2 bg-white/20 backdrop-blur-md rounded-xl shadow-inner">
                    <WandSparkles size={20} />
                  </div>
                  <h2 className="font-bold text-lg font-sans tracking-tight leading-none">
                    Tanya AI Assistant
                  </h2>
                </div>

                <form
                  onSubmit={handleAIGenerate}
                  className="flex flex-col gap-3"
                >
                  <input
                    type="text"
                    value={aiInput}
                    disabled={isAiLoading}
                    placeholder="Masukkan nama menu masakan..."
                    onChange={(e) => setAiInput(e.target.value)}
                    className="w-full bg-white/20 border border-white/30 focus:bg-white focus:text-slate-900 text-white p-4 rounded-3xl outline-none transition-all placeholder:text-white/70 font-medium"
                  />
                  <button
                    type="submit"
                    disabled={isAiLoading || !aiInput.trim()}
                    className={`w-full py-4 rounded-3xl font-black flex items-center justify-center gap-2 transition-all font-sans shadow-lg ${
                      isAiLoading
                        ? "bg-white/20 text-white border border-white/30"
                        : "bg-white text-emerald-600 hover:shadow-xl hover:scale-[1.01] active:scale-100"
                    }`}
                  >
                    {isAiLoading ? (
                      <>
                        <Loader2 size={20} className="animate-spin" /> Lagi
                        nyari resep...
                      </>
                    ) : (
                      <>
                        Dapatkan Daftar Bahan <ChevronRight size={20} />
                      </>
                    )}
                  </button>
                </form>
                {error && (
                  <p className="text-emerald-50 text-xs mt-3 bg-red-500/30 p-3 rounded-xl border border-red-500/20 backdrop-blur-sm">
                    ⚠️ {error}
                  </p>
                )}
              </div>
            </header>

            {/* List hasil rekomen dari AI nampil di sini */}
            <div className="space-y-3 px-2">
              {aiItems.length > 0 && (
                <header className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <History size={16} className="text-slate-400" />
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-widest font-sans">
                      {lastAiQuery ? `Bahan untuk ${lastAiQuery}` : "Saran dari AI"}
                    </span>
                  </div>
                </header>
              )}
              <AnimatePresence mode="popLayout" initial={false}>
                {aiItems.map((item) => (
                  <RenderItem
                    key={item.id}
                    item={item}
                    onToggle={toggleItem}
                    onDelete={deleteItem}
                  />
                ))}
              </AnimatePresence>
            </div>
          </section>
        </div>

        {/* Kalo masih kosong, kita sapa dulu usernya */}
        {items.length === 0 && (
          <footer className="py-16 text-center space-y-4">
            <div className="mx-auto w-24 h-24 bg-white/60 backdrop-blur-sm rounded-4xl flex items-center justify-center text-slate-200 shadow-inner">
              <LayoutDashboard size={48} />
            </div>
            <div className="space-y-1">
              <p className="text-slate-800 text-lg font-black tracking-tight">
                Belum ada barang belanjaan nih.
              </p>
              <p className="text-slate-400 font-medium">
                Yuk tambah manual atau tanya AI!
              </p>
            </div>
          </footer>
        )}
      </div>
    </main>
  );
};

export default ShoppingList;
