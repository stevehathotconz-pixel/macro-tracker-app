import React from "react";
import type { LoggedFoodItem, MacroGoals } from "../types";
import { calculateTotals } from "../utils/nutrition";

interface MacroRingsProps {
  items: LoggedFoodItem[];
  goals: MacroGoals;
}

const CIRCUMFERENCE = 207.35;

export const MacroRings: React.FC<MacroRingsProps> = ({ items, goals }) => {
  const totals = calculateTotals(items);

  const kcal = Math.round(totals.kcal || 0);
  const pro = Math.round((totals.protein || 0) * 10) / 10;
  const fat = Math.round((totals.fat || 0) * 10) / 10;
  const carbs = Math.round((totals.carbs || 0) * 10) / 10;

  const calLeft = goals.kcal - kcal;
  const proLeft = Math.round((goals.protein - pro) * 10) / 10;
  const fatLeft = Math.round((goals.fat - fat) * 10) / 10;
  const carbLeft = Math.round((goals.carbs - carbs) * 10) / 10;

  const calPct = goals.kcal > 0 ? Math.min(1, Math.max(0, kcal / goals.kcal)) : 0;
  const proPct = goals.protein > 0 ? Math.min(1, Math.max(0, pro / goals.protein)) : 0;
  const fatPct = goals.fat > 0 ? Math.min(1, Math.max(0, fat / goals.fat)) : 0;
  const carbPct = goals.carbs > 0 ? Math.min(1, Math.max(0, carbs / goals.carbs)) : 0;

  const rings = [
    {
      key: "kcal",
      label: "Kcal",
      current: kcal.toLocaleString(),
      target: `/ ${goals.kcal.toLocaleString()}`,
      status: calLeft >= 0 ? `${calLeft.toLocaleString()} left` : `${Math.abs(calLeft).toLocaleString()} over`,
      statusClass:
        calLeft >= 0
          ? "text-slate-500 dark:text-slate-400 font-semibold"
          : "text-rose-500 font-bold",
      labelClass: "text-emerald-600 dark:text-emerald-400",
      strokeClass: kcal > goals.kcal ? "stroke-rose-500" : "stroke-emerald-500",
      offset: (CIRCUMFERENCE * (1 - calPct)).toFixed(2),
    },
    {
      key: "protein",
      label: "Protein",
      current: `${pro}g`,
      target: `/ ${goals.protein}g`,
      status:
        proLeft > 0
          ? `${proLeft}g left`
          : proLeft === 0
            ? "Target hit!"
            : `+${Math.abs(proLeft)}g over`,
      statusClass:
        proLeft > 0
          ? "text-slate-500 dark:text-slate-400 font-semibold"
          : proLeft === 0
            ? "text-emerald-500 font-bold"
            : "text-sky-500 font-semibold",
      labelClass: "text-sky-600 dark:text-sky-400",
      strokeClass: "stroke-sky-500",
      offset: (CIRCUMFERENCE * (1 - proPct)).toFixed(2),
    },
    {
      key: "fat",
      label: "Fat",
      current: `${fat}g`,
      target: `/ ${goals.fat}g`,
      status: fatLeft >= 0 ? `${fatLeft}g left` : `${Math.abs(fatLeft)}g over`,
      statusClass:
        fatLeft >= 0
          ? "text-slate-500 dark:text-slate-400 font-semibold"
          : "text-rose-500 font-bold",
      labelClass: "text-amber-600 dark:text-amber-400",
      strokeClass: fat > goals.fat ? "stroke-rose-500" : "stroke-amber-500",
      offset: (CIRCUMFERENCE * (1 - fatPct)).toFixed(2),
    },
    {
      key: "carbs",
      label: "Carbs",
      current: `${carbs}g`,
      target: `/ ${goals.carbs}g`,
      status: carbLeft >= 0 ? `${carbLeft}g left` : `${Math.abs(carbLeft)}g over`,
      statusClass:
        carbLeft >= 0
          ? "text-slate-500 dark:text-slate-400 font-semibold"
          : "text-amber-500 font-bold",
      labelClass: "text-violet-600 dark:text-violet-400",
      strokeClass: "stroke-violet-500",
      offset: (CIRCUMFERENCE * (1 - carbPct)).toFixed(2),
    },
  ];

  return (
    <section
      aria-label="Daily Macro Progress"
      className="bg-white dark:bg-slate-900 rounded-2xl p-2.5 sm:p-4 border border-slate-200/90 dark:border-slate-800 shadow-sm"
    >
      <div className="grid grid-cols-4 gap-1.5 sm:gap-3 text-center">
        {rings.map((ring) => (
          <div key={ring.key} className="flex flex-col items-center">
            <div className="relative w-16 h-16 sm:w-20 sm:h-20">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 80 80" aria-hidden="true">
                <circle
                  cx="40"
                  cy="40"
                  r="33"
                  fill="none"
                  strokeWidth="6.5"
                  className="stroke-slate-100 dark:stroke-slate-800"
                />
                <circle
                  cx="40"
                  cy="40"
                  r="33"
                  fill="none"
                  strokeWidth="6.5"
                  strokeLinecap="round"
                  strokeDasharray={CIRCUMFERENCE}
                  strokeDashoffset={ring.offset}
                  className={`${ring.strokeClass} transition-all duration-300`}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center leading-none px-1">
                <span className="tabular-nums text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white tracking-tight">
                  {ring.current}
                </span>
                <span className="tabular-nums text-[9px] sm:text-[10px] font-medium text-slate-400 mt-0.5">
                  {ring.target}
                </span>
              </div>
            </div>
            <span
              className={`mt-1.5 text-[11px] sm:text-xs font-extrabold uppercase tracking-wider ${ring.labelClass}`}
            >
              {ring.label}
            </span>
            <span
              className={`tabular-nums text-[10px] sm:text-[11px] leading-tight truncate max-w-full ${ring.statusClass}`}
            >
              {ring.status}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
};
