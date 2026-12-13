import React, { useEffect, useRef, useState } from "react";
import { SlidersHorizontal, Utensils, X } from "lucide-react";
import { DEFAULT_GOALS } from "../data/presets";
import type { GoalType, MacroGoals } from "../types";
import { computeRecommendedTargets, sanitizeGoals } from "../utils/nutrition";
import { MealBuilder, type BuiltMealOutput } from "./MealBuilder";

interface SettingsModalProps {
  isOpen: boolean;
  goals: MacroGoals;
  onClose: () => void;
  onSaveGoals: (goals: MacroGoals) => void;
  onSaveBuiltPreset: (meal: BuiltMealOutput) => void;
  onLogBuiltMeal: (meal: BuiltMealOutput, alsoSavePreset: boolean) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  goals,
  onClose,
  onSaveGoals,
  onSaveBuiltPreset,
  onLogBuiltMeal,
}) => {
  const [activeTab, setActiveTab] = useState<"goals" | "builder">("goals");

  const [kcal, setKcal] = useState(String(goals.kcal));
  const [protein, setProtein] = useState(String(goals.protein));
  const [fat, setFat] = useState(String(goals.fat));
  const [carbs, setCarbs] = useState(String(goals.carbs));

  const [calcGoal, setCalcGoal] = useState<GoalType>("loss");
  const [currentKcal, setCurrentKcal] = useState("");
  const [sex, setSex] = useState<"male" | "female">("male");
  const [age, setAge] = useState("");
  const [height, setHeight] = useState("");
  const [weight, setWeight] = useState("");
  const [activity, setActivity] = useState("1.55");
  const [calcSummary, setCalcSummary] = useState("Enter stats or current calories, then apply.");
  const [error, setError] = useState("");

  const kcalRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setActiveTab("goals");
      setKcal(String(goals.kcal));
      setProtein(String(goals.protein));
      setFat(String(goals.fat));
      setCarbs(String(goals.carbs));
      setCalcSummary("Enter stats or current calories, then apply.");
      setError("");
      setTimeout(() => kcalRef.current?.focus(), 50);
    }
  }, [isOpen, goals]);

  if (!isOpen) return null;

  const kcalNum = Number(kcal) || 0;
  const proNum = Number(protein) || 0;
  const fatNum = Number(fat) || 0;
  const carbNum = Number(carbs) || 0;
  const macroKcal = Math.round(proNum * 4 + carbNum * 4 + fatNum * 9);
  const diff = macroKcal - kcalNum;

  let diffText = "Matches your calorie target";
  if (diff > 0) {
    diffText = `${diff.toLocaleString()} kcal above target`;
  } else if (diff < 0) {
    diffText = `${Math.abs(diff).toLocaleString()} kcal below target`;
  }

  const handleCalculate = () => {
    const result = computeRecommendedTargets({
      goal: calcGoal,
      currentKcal,
      sex,
      age,
      height,
      weight,
      activity,
    });

    if ("error" in result) {
      setError(result.error);
      return;
    }

    setError("");
    setKcal(String(result.goals.kcal));
    setProtein(String(result.goals.protein));
    setFat(String(result.goals.fat));
    setCarbs(String(result.goals.carbs));
    setCalcSummary(result.summary);
  };

  const handleReset = () => {
    setKcal(String(DEFAULT_GOALS.kcal));
    setProtein(String(DEFAULT_GOALS.protein));
    setFat(String(DEFAULT_GOALS.fat));
    setCarbs(String(DEFAULT_GOALS.carbs));
    setCalcSummary("Reset to default 2,000 kcal blueprint.");
    setError("");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const k = Number(kcal);
    const p = Number(protein);
    const f = Number(fat);
    const c = Number(carbs);

    if (!Number.isFinite(k) || k < 500 || k > 10000) {
      setError("Calories must be between 500 and 10,000 kcal.");
      return;
    }
    if (
      !Number.isFinite(p) || p < 0 || p > 1000 ||
      !Number.isFinite(f) || f < 0 || f > 500 ||
      !Number.isFinite(c) || c < 0 || c > 1500
    ) {
      setError("Enter valid non-negative macro targets within allowed bounds.");
      return;
    }

    setError("");
    onSaveGoals(sanitizeGoals({ kcal: k, protein: p, fat: f, carbs: c }));
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-lg w-full p-5 sm:p-6 shadow-2xl my-auto">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400">
              {activeTab === "goals" ? (
                <SlidersHorizontal className="w-4 h-4" />
              ) : (
                <Utensils className="w-4 h-4" />
              )}
            </span>
            {activeTab === "goals" ? "Macro Goals & Calculator" : "Meal & Recipe Builder"}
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

        {/* Mode Switch Tabs */}
        <div className="grid grid-cols-2 gap-1 p-1 mb-4 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700/70">
          <button
            type="button"
            onClick={() => setActiveTab("goals")}
            className={`py-2 px-3 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 ${
              activeTab === "goals"
                ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Macro Goals
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("builder")}
            className={`py-2 px-3 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 ${
              activeTab === "builder"
                ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
            }`}
          >
            <Utensils className="w-3.5 h-3.5" />
            Meal Builder
          </button>
        </div>

        {activeTab === "builder" ? (
          <MealBuilder
            onSavePresetOnly={(meal) => {
              onSaveBuiltPreset(meal);
              onClose();
            }}
            onLogMeal={(meal, alsoSavePreset) => {
              onLogBuiltMeal(meal, alsoSavePreset);
              onClose();
            }}
          />
        ) : (
          <>
            {/* Guided Goal & Intake Calculator */}
            <div className="mb-4 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700/80 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                  Guided Target Helper (Optional)
                </span>
                <span className="text-xs text-slate-400">Or enter targets directly below</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label
                    htmlFor="calc-goal"
                    className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
                  >
                    Goal
                  </label>
                  <select
                    id="calc-goal"
                    value={calcGoal}
                    onChange={(e) => setCalcGoal(e.target.value as GoalType)}
                    className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500 transition"
                  >
                    <option value="loss">Weight / Fat Loss (-20%)</option>
                    <option value="maintain">Maintain Weight (0%)</option>
                    <option value="muscle">Build Muscle (+12%)</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="calc-current-kcal"
                    className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
                  >
                    Current Avg Calories (Optional)
                  </label>
                  <input
                    type="number"
                    id="calc-current-kcal"
                    value={currentKcal}
                    onChange={(e) => setCurrentKcal(e.target.value)}
                    min="800"
                    max="10000"
                    step="10"
                    placeholder="e.g. 2400"
                    className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500 transition"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div>
                  <label
                    htmlFor="calc-sex"
                    className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
                  >
                    Sex
                  </label>
                  <select
                    id="calc-sex"
                    value={sex}
                    onChange={(e) => setSex(e.target.value as "male" | "female")}
                    className="w-full px-2.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500 transition"
                  >
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="calc-age"
                    className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
                  >
                    Age
                  </label>
                  <input
                    type="number"
                    id="calc-age"
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    min="14"
                    max="100"
                    step="1"
                    placeholder="e.g. 38"
                    className="w-full px-2.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500 transition"
                  />
                </div>
                <div>
                  <label
                    htmlFor="calc-height"
                    className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
                  >
                    Height (cm)
                  </label>
                  <input
                    type="number"
                    id="calc-height"
                    value={height}
                    onChange={(e) => setHeight(e.target.value)}
                    min="120"
                    max="240"
                    step="1"
                    placeholder="e.g. 178"
                    className="w-full px-2.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500 transition"
                  />
                </div>
                <div>
                  <label
                    htmlFor="calc-weight"
                    className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
                  >
                    Weight (kg)
                  </label>
                  <input
                    type="number"
                    id="calc-weight"
                    value={weight}
                    onChange={(e) => setWeight(e.target.value)}
                    min="35"
                    max="350"
                    step="0.1"
                    placeholder="e.g. 85"
                    className="w-full px-2.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500 transition"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="calc-activity"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
                >
                  Activity Level (if no current calories entered)
                </label>
                <select
                  id="calc-activity"
                  value={activity}
                  onChange={(e) => setActivity(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500 transition"
                >
                  <option value="1.2">Sedentary (desk job, little exercise)</option>
                  <option value="1.375">Lightly Active (1–3 light workouts/wk)</option>
                  <option value="1.55">Moderately Active (3–5 workouts/wk)</option>
                  <option value="1.725">Very Active (hard training 6–7 days/wk)</option>
                </select>
              </div>

              <div className="flex items-center justify-between gap-2 pt-0.5">
                <p className="text-xs text-slate-500 dark:text-slate-400">{calcSummary}</p>
                <button
                  type="button"
                  onClick={handleCalculate}
                  className="shrink-0 px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-900 hover:bg-slate-800 dark:bg-emerald-700 dark:hover:bg-emerald-600 text-white transition whitespace-nowrap"
                >
                  Calculate &amp; Fill
                </button>
              </div>
            </div>

            {/* Direct Target Inputs Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="goal-kcal"
                  className="block text-xs font-semibold text-emerald-600 dark:text-emerald-400 mb-1"
                >
                  Daily Calorie Target (kcal)
                </label>
                <input
                  ref={kcalRef}
                  type="number"
                  id="goal-kcal"
                  required
                  min="500"
                  max="10000"
                  step="10"
                  value={kcal}
                  onChange={(e) => setKcal(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500 transition"
                />
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label
                    htmlFor="goal-protein"
                    className="block text-xs font-semibold text-sky-600 dark:text-sky-400 mb-1"
                  >
                    Protein (g)
                  </label>
                  <input
                    type="number"
                    id="goal-protein"
                    required
                    min="0"
                    max="1000"
                    step="1"
                    value={protein}
                    onChange={(e) => setProtein(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500 transition"
                  />
                </div>
                <div>
                  <label
                    htmlFor="goal-fat"
                    className="block text-xs font-semibold text-amber-600 dark:text-amber-400 mb-1"
                  >
                    Fat (g)
                  </label>
                  <input
                    type="number"
                    id="goal-fat"
                    required
                    min="0"
                    max="500"
                    step="1"
                    value={fat}
                    onChange={(e) => setFat(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500 transition"
                  />
                </div>
                <div>
                  <label
                    htmlFor="goal-carbs"
                    className="block text-xs font-semibold text-violet-600 dark:text-violet-400 mb-1"
                  >
                    Carbs (g)
                  </label>
                  <input
                    type="number"
                    id="goal-carbs"
                    required
                    min="0"
                    max="1500"
                    step="1"
                    value={carbs}
                    onChange={(e) => setCarbs(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-violet-500 transition"
                  />
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80">
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-mono tabular-nums">
                  <strong className="font-sans font-bold text-slate-800 dark:text-slate-100">
                    Macro math:{" "}
                  </strong>
                  {proNum}g×4 + {carbNum}g×4 + {fatNum}g×9 ={" "}
                  <strong className="font-bold text-emerald-600 dark:text-emerald-400">
                    ~{macroKcal.toLocaleString()} kcal
                  </strong>{" "}
                  <span className="font-sans">({diffText})</span>
                </p>
              </div>

              {error && <p className="text-xs font-semibold text-rose-500">{error}</p>}

              <div className="flex items-center justify-between gap-2 pt-2">
                <button
                  type="button"
                  onClick={handleReset}
                  className="px-3.5 min-h-[40px] rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition whitespace-nowrap"
                >
                  Reset Defaults
                </button>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-3.5 min-h-[40px] rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition whitespace-nowrap"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 min-h-[40px] rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] text-white transition whitespace-nowrap"
                  >
                    Save Goals
                  </button>
                </div>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
};
