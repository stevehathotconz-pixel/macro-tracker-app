import React from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import type { LoggedFoodItem } from "../types";
import { formatReadableDate } from "../utils/nutrition";

interface FoodLogProps {
  selectedDate: string;
  items: LoggedFoodItem[];
  onEditItem: (item: LoggedFoodItem) => void;
  onDeleteItem: (uid: string) => void;
  onClearDay: () => void;
}

export const FoodLog: React.FC<FoodLogProps> = ({
  selectedDate,
  items,
  onEditItem,
  onDeleteItem,
  onClearDay,
}) => {
  return (
    <section
      aria-label="Logged Food"
      className="bg-white dark:bg-slate-900 rounded-2xl p-3.5 sm:p-5 border border-slate-200/90 dark:border-slate-800 shadow-sm"
    >
      <div className="flex items-center justify-between gap-2 mb-3.5">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Food Log &bull; {formatReadableDate(selectedDate)}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {items.length} {items.length === 1 ? "item" : "items"} logged
          </p>
        </div>

        <button
          type="button"
          onClick={onClearDay}
          className="px-3 py-1.5 rounded-xl text-xs font-semibold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/50 hover:bg-rose-100 dark:hover:bg-rose-950 transition"
        >
          Clear Day
        </button>
      </div>

      {items.length === 0 ? (
        <div className="py-8 px-4 text-center border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
          <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400 mx-auto flex items-center justify-center mb-2.5">
            <Plus className="w-5 h-5" />
          </div>
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
            No meals logged for this day yet
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Tap any staple meal below or add a custom food to start tracking.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
          {items.map((item) => {
            const kcal = Number(item.kcal) || 0;
            const protein = Number(item.protein) || 0;
            const fat = Number(item.fat) || 0;
            const carbs = Number(item.carbs) || 0;

            return (
              <div
                key={item.uid}
                className="flex items-center justify-between gap-2 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700/70"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-slate-800 dark:text-slate-100 truncate">
                    {item.name}
                  </p>
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 mt-1 text-xs font-semibold tabular-nums">
                    <span className="text-emerald-600 dark:text-emerald-400">
                      {kcal} kcal
                    </span>
                    <span className="text-slate-300 dark:text-slate-600">&bull;</span>
                    <span className="text-sky-600 dark:text-sky-400">{protein}g P</span>
                    <span className="text-amber-600 dark:text-amber-400">{fat}g F</span>
                    <span className="text-violet-600 dark:text-violet-400">{carbs}g C</span>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => onEditItem(item)}
                    aria-label={`Edit ${item.name}`}
                    title="Edit entry"
                    className="p-2 rounded-xl text-slate-400 hover:text-sky-600 dark:hover:text-sky-400 hover:bg-sky-50 dark:hover:bg-sky-950/50 transition"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteItem(item.uid)}
                    aria-label={`Remove ${item.name}`}
                    title="Remove entry"
                    className="p-2 rounded-xl text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
