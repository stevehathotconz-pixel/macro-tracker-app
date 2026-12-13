import React, { useMemo, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import type { FoodPreset } from "../types";

interface StapleMealsProps {
  presets: FoodPreset[];
  onAddMeal: (preset: FoodPreset) => void;
  onOpenCustomModal: () => void;
  onEditPreset: (preset: FoodPreset) => void;
  onDeletePreset: (preset: FoodPreset) => void;
}

export const StapleMeals: React.FC<StapleMealsProps> = ({
  presets,
  onAddMeal,
  onOpenCustomModal,
  onEditPreset,
  onDeletePreset,
}) => {
  const [searchQuery, setSearchQuery] = useState("");

  const filtered = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return presets;
    return presets.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        (p.sub && p.sub.toLowerCase().includes(q)) ||
        (p.tag && p.tag.toLowerCase().includes(q))
    );
  }, [presets, searchQuery]);

  return (
    <section
      aria-label="One-Tap Staple Meals"
      className="bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 border border-slate-200/90 dark:border-slate-800 shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            One-Tap Staple Meals
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Tap any item to immediately add to selected day
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenCustomModal}
          className="px-3.5 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white shadow-sm shadow-emerald-600/20 transition flex items-center gap-1.5 whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          Custom Food
        </button>
      </div>

      {/* Filter / Search Staples */}
      <div className="mb-3.5">
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Filter quick-add meals (e.g. Tuna, Chicken, Banana)..."
          aria-label="Filter quick-add meals"
          className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 transition"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
          {searchQuery
            ? <>No staple meals match &ldquo;{searchQuery}&rdquo;.</>
            : "No staple meals saved yet. Tap Custom Food to add one."}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {filtered.map((preset) => {
            const kcal = Number(preset.kcal) || 0;
            const protein = Number(preset.protein) || 0;
            const fat = Number(preset.fat) || 0;
            const carbs = Number(preset.carbs) || 0;

            return (
              <div
                key={preset.id}
                role="button"
                tabIndex={0}
                onClick={() => onAddMeal(preset)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onAddMeal(preset);
                  }
                }}
                className="group relative cursor-pointer text-left p-3.5 rounded-xl bg-slate-50 hover:bg-emerald-50/70 dark:bg-slate-800/70 dark:hover:bg-emerald-950/30 border border-slate-200/80 hover:border-emerald-300 dark:border-slate-700/80 dark:hover:border-emerald-700 active:scale-[0.98] transition-all flex flex-col justify-between"
              >
                <div className="flex items-start justify-between gap-2 w-full mb-1.5">
                  <span className="font-bold text-sm text-slate-800 dark:text-slate-100 group-hover:text-emerald-700 dark:group-hover:text-emerald-300 leading-snug">
                    {preset.name}
                  </span>
                  <span className="shrink-0 tabular-nums text-xs font-extrabold px-2 py-0.5 rounded-lg bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 border border-slate-200/70 dark:border-slate-700">
                    +{kcal}
                  </span>
                </div>

                {preset.sub && (
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1 mb-2">
                    {preset.sub}
                  </p>
                )}

                <div className="flex items-center justify-between w-full mt-auto pt-1 border-t border-slate-200/60 dark:border-slate-700/60 text-[11px] font-semibold">
                  <div className="flex items-center gap-2.5 tabular-nums">
                    <span className="text-sky-600 dark:text-sky-400">{protein}g P</span>
                    <span className="text-amber-600 dark:text-amber-400">{fat}g F</span>
                    <span className="text-violet-600 dark:text-violet-400">{carbs}g C</span>
                  </div>

                  <div className="flex items-center gap-1.5 -mr-1">
                    {preset.tag && (
                      <span className="text-[10px] uppercase tracking-wider text-slate-400 mr-0.5">
                        {preset.tag}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onEditPreset(preset);
                      }}
                      aria-label={`Edit ${preset.name}`}
                      title="Edit meal"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-sky-600 dark:hover:text-sky-400 hover:bg-sky-50 dark:hover:bg-sky-950/50 transition"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeletePreset(preset);
                      }}
                      aria-label={`Delete ${preset.name}`}
                      title="Delete meal"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
