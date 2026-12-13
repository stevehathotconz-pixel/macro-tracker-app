import React, { useEffect, useRef, useState } from "react";
import { Pencil, X } from "lucide-react";

export interface EditTarget {
  type: "log" | "preset";
  id: string;
  name: string;
  sub?: string;
  tag?: string;
  kcal: number;
  protein: number;
  fat: number;
  carbs: number;
}

interface EditFoodModalProps {
  target: EditTarget | null;
  onClose: () => void;
  onSave: (updated: EditTarget) => void;
}

export const EditFoodModal: React.FC<EditFoodModalProps> = ({
  target,
  onClose,
  onSave,
}) => {
  const [name, setName] = useState("");
  const [sub, setSub] = useState("");
  const [tag, setTag] = useState("");
  const [kcal, setKcal] = useState("0");
  const [protein, setProtein] = useState("0");
  const [fat, setFat] = useState("0");
  const [carbs, setCarbs] = useState("0");
  const nameRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (target) {
      setName(target.name);
      setSub(target.sub || "");
      setTag(target.tag || "");
      setKcal(String(target.kcal));
      setProtein(String(target.protein));
      setFat(String(target.fat));
      setCarbs(String(target.carbs));
      setTimeout(() => nameRef.current?.focus(), 50);
    }
  }, [target]);

  if (!target) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;

    onSave({
      ...target,
      name: trimmed,
      sub: target.type === "preset" ? sub.trim() || undefined : undefined,
      tag: target.type === "preset" ? tag.trim() || undefined : undefined,
      kcal: parseFloat(kcal) || 0,
      protein: parseFloat(protein) || 0,
      fat: parseFloat(fat) || 0,
      carbs: parseFloat(carbs) || 0,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-2xl my-auto">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-sky-100 dark:bg-sky-950 text-sky-600 dark:text-sky-400">
              <Pencil className="w-4 h-4" />
            </span>
            {target.type === "preset" ? "Edit Staple Meal" : "Edit Logged Food"}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="edit-food-name"
              className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1"
            >
              Food or Meal Name
            </label>
            <input
              ref={nameRef}
              id="edit-food-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500 transition"
            />
          </div>

          {target.type === "preset" && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div className="sm:col-span-2">
                <label
                  htmlFor="edit-food-sub"
                  className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1"
                >
                  Description (Optional)
                </label>
                <input
                  id="edit-food-sub"
                  type="text"
                  value={sub}
                  onChange={(e) => setSub(e.target.value)}
                  placeholder="e.g. 250g Chicken + mixed veg"
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500 transition"
                />
              </div>
              <div>
                <label
                  htmlFor="edit-food-tag"
                  className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1"
                >
                  Tag
                </label>
                <input
                  id="edit-food-tag"
                  type="text"
                  value={tag}
                  onChange={(e) => setTag(e.target.value)}
                  placeholder="e.g. Lunch"
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500 transition"
                />
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="edit-food-kcal"
                className="block text-xs font-semibold text-emerald-600 dark:text-emerald-400 mb-1"
              >
                Calories (kcal)
              </label>
              <input
                id="edit-food-kcal"
                type="number"
                required
                min="0"
                step="1"
                value={kcal}
                onChange={(e) => setKcal(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500 transition"
              />
            </div>
            <div>
              <label
                htmlFor="edit-food-protein"
                className="block text-xs font-semibold text-sky-600 dark:text-sky-400 mb-1"
              >
                Protein (g)
              </label>
              <input
                id="edit-food-protein"
                type="number"
                required
                min="0"
                step="0.1"
                value={protein}
                onChange={(e) => setProtein(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500 transition"
              />
            </div>
            <div>
              <label
                htmlFor="edit-food-fat"
                className="block text-xs font-semibold text-amber-600 dark:text-amber-400 mb-1"
              >
                Fat (g)
              </label>
              <input
                id="edit-food-fat"
                type="number"
                required
                min="0"
                step="0.1"
                value={fat}
                onChange={(e) => setFat(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500 transition"
              />
            </div>
            <div>
              <label
                htmlFor="edit-food-carbs"
                className="block text-xs font-semibold text-violet-600 dark:text-violet-400 mb-1"
              >
                Carbs (g)
              </label>
              <input
                id="edit-food-carbs"
                type="number"
                required
                min="0"
                step="0.1"
                value={carbs}
                onChange={(e) => setCarbs(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-violet-500 transition"
              />
            </div>
          </div>

          <div className="pt-2 flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 min-h-[40px] rounded-xl text-sm font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 min-h-[40px] rounded-xl bg-sky-600 hover:bg-sky-700 active:scale-[0.99] text-white font-semibold text-sm transition"
            >
              Save Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
