import React, { useEffect, useRef, useState } from "react";
import { Camera, Loader2, Plus, Utensils, X } from "lucide-react";
import { compressImageFile } from "../utils/nutrition";
import { estimateMealMacros } from "../utils/aiApi";
import { MealBuilder, type BuiltMealOutput } from "./MealBuilder";

interface CustomFoodModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddFood: (meal: {
    name: string;
    kcal: number;
    protein: number;
    fat: number;
    carbs: number;
    saveAsPreset: boolean;
  }) => void;
  onSaveBuiltPreset: (meal: BuiltMealOutput) => void;
  onLogBuiltMeal: (meal: BuiltMealOutput, alsoSavePreset: boolean) => void;
}

export const CustomFoodModal: React.FC<CustomFoodModalProps> = ({
  isOpen,
  onClose,
  onAddFood,
  onSaveBuiltPreset,
  onLogBuiltMeal,
}) => {
  const [mode, setMode] = useState<"single" | "builder">("single");
  const [name, setName] = useState("");
  const [kcal, setKcal] = useState("");
  const [protein, setProtein] = useState("");
  const [fat, setFat] = useState("");
  const [carbs, setCarbs] = useState("");
  const [saveAsPreset, setSaveAsPreset] = useState(false);

  const [grams, setGrams] = useState("");
  const [notes, setNotes] = useState("");
  const [photoBase64, setPhotoBase64] = useState<string | null>(null);
  const [photoMime, setPhotoMime] = useState("image/jpeg");
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [isEstimating, setIsEstimating] = useState(false);
  const [aiStatus, setAiStatus] = useState("");
  const [aiIsError, setAiIsError] = useState(false);

  const nameInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setMode("single");
      setName("");
      setKcal("");
      setProtein("");
      setFat("");
      setCarbs("");
      setSaveAsPreset(false);
      setGrams("");
      setNotes("");
      setPhotoBase64(null);
      setPhotoMime("image/jpeg");
      setPhotoPreview(null);
      setIsEstimating(false);
      setAiStatus("");
      setAiIsError(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
      setTimeout(() => nameInputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setAiIsError(false);
    setAiStatus("Compressing photo...");
    try {
      const compressed = await compressImageFile(file);
      setPhotoBase64(compressed.base64);
      setPhotoMime(compressed.mimeType);
      setPhotoPreview(compressed.previewUrl);
      setAiStatus("Photo ready — tap Estimate Macros.");
    } catch (err) {
      setPhotoBase64(null);
      setPhotoPreview(null);
      setAiIsError(true);
      setAiStatus(`Could not load image: ${err instanceof Error ? err.message : "Invalid file"}`);
    }
  };

  const handleEstimate = async () => {
    if (!photoBase64 && !notes.trim()) {
      setAiIsError(true);
      setAiStatus("Add a meal photo or describe the food in Notes first.");
      return;
    }

    setIsEstimating(true);
    setAiIsError(false);
    setAiStatus("Estimating macros...");

    try {
      const body = await estimateMealMacros({
        imageBase64: photoBase64 ?? undefined,
        mimeType: photoBase64 ? photoMime : undefined,
        grams: grams.trim() ? Number(grams) : undefined,
        notes: notes.trim() || undefined,
      });

      if (body.name) setName(body.name);
      if (body.kcal !== undefined && body.kcal !== null) setKcal(String(body.kcal));
      if (body.protein !== undefined && body.protein !== null) setProtein(String(body.protein));
      if (body.fat !== undefined && body.fat !== null) setFat(String(body.fat));
      if (body.carbs !== undefined && body.carbs !== null) setCarbs(String(body.carbs));

      setAiIsError(false);
      setAiStatus(
        body.notes
          ? `Estimated (${body.notes}) — review values below.`
          : "Filled in below — review and tap Add to Daily Log."
      );
    } catch (err) {
      setAiIsError(true);
      setAiStatus(err instanceof Error ? err.message : "Failed to estimate macros.");
    } finally {
      setIsEstimating(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;

    onAddFood({
      name: trimmed,
      kcal: parseFloat(kcal) || 0,
      protein: parseFloat(protein) || 0,
      fat: parseFloat(fat) || 0,
      carbs: parseFloat(carbs) || 0,
      saveAsPreset,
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
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-lg w-full p-5 sm:p-6 shadow-2xl my-auto">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400">
              {mode === "single" ? <Plus className="w-5 h-5" /> : <Utensils className="w-4 h-4" />}
            </span>
            {mode === "single" ? "Add Custom Food / Meal" : "Build Meal From Ingredients"}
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

        {/* Single vs Meal Builder Switch */}
        <div className="grid grid-cols-2 gap-1 p-1 mb-4 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700/70">
          <button
            type="button"
            onClick={() => setMode("single")}
            className={`py-2 px-3 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 ${
              mode === "single"
                ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
            }`}
          >
            <Plus className="w-3.5 h-3.5" />
            Single Food
          </button>
          <button
            type="button"
            onClick={() => setMode("builder")}
            className={`py-2 px-3 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 ${
              mode === "builder"
                ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
            }`}
          >
            <Utensils className="w-3.5 h-3.5" />
            Meal Builder
          </button>
        </div>

        {mode === "builder" ? (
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
            {/* AI Photo & Meal Estimator */}
            <div className="mb-5 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-dashed border-slate-300 dark:border-slate-700 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                  <Camera className="w-3.5 h-3.5" />
                  AI Photo Macro Estimator
                </span>
                <span className="text-xs text-slate-400">Optional auto-fill</span>
              </div>

              <div>
                <label
                  htmlFor="ai-photo-input"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5"
                >
                  Meal or Nutrition Label Photo
                </label>
                <input
                  ref={fileInputRef}
                  type="file"
                  id="ai-photo-input"
                  accept="image/*"
                  onChange={handlePhotoChange}
                  className="block w-full text-xs text-slate-600 dark:text-slate-300 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-emerald-50 file:text-emerald-700 dark:file:bg-emerald-950 dark:file:text-emerald-300 hover:file:bg-emerald-100 dark:hover:file:bg-emerald-900 cursor-pointer"
                />
              </div>

              {photoPreview && (
                <img
                  src={photoPreview}
                  alt="Meal preview"
                  referrerPolicy="no-referrer"
                  className="w-full max-h-40 object-cover rounded-xl border border-slate-200 dark:border-slate-700"
                />
              )}

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label
                    htmlFor="ai-grams-input"
                    className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
                  >
                    Weight (g)
                  </label>
                  <input
                    type="number"
                    id="ai-grams-input"
                    value={grams}
                    onChange={(e) => setGrams(e.target.value)}
                    min="1"
                    max="5000"
                    step="1"
                    placeholder="e.g. 390"
                    className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500 transition"
                  />
                </div>
                <div>
                  <label
                    htmlFor="ai-notes-input"
                    className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
                  >
                    Notes
                  </label>
                  <input
                    type="text"
                    id="ai-notes-input"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    maxLength={150}
                    placeholder="e.g. lite yogurt"
                    className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500 transition"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={handleEstimate}
                disabled={isEstimating}
                className="w-full min-h-[40px] py-2 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-emerald-700 dark:hover:bg-emerald-600 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold text-xs transition flex items-center justify-center gap-2"
              >
                {isEstimating && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                {isEstimating ? "Estimating Macros..." : "Estimate Macros"}
              </button>

              {aiStatus && (
                <p
                  className={`text-xs leading-relaxed ${
                    aiIsError
                      ? "text-rose-600 dark:text-rose-400 font-medium"
                      : "text-slate-600 dark:text-slate-300"
                  }`}
                >
                  {aiStatus}
                </p>
              )}
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="custom-name"
                  className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1"
                >
                  Food or Meal Name
                </label>
                <input
                  ref={nameInputRef}
                  type="text"
                  id="custom-name"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. 200g Steak & Salad"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500 transition"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="custom-kcal"
                    className="block text-xs font-semibold text-emerald-600 dark:text-emerald-400 mb-1"
                  >
                    Calories (kcal)
                  </label>
                  <input
                    type="number"
                    id="custom-kcal"
                    required
                    min="0"
                    step="1"
                    value={kcal}
                    onChange={(e) => setKcal(e.target.value)}
                    placeholder="0"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500 transition"
                  />
                </div>
                <div>
                  <label
                    htmlFor="custom-protein"
                    className="block text-xs font-semibold text-sky-600 dark:text-sky-400 mb-1"
                  >
                    Protein (g)
                  </label>
                  <input
                    type="number"
                    id="custom-protein"
                    required
                    min="0"
                    step="0.1"
                    value={protein}
                    onChange={(e) => setProtein(e.target.value)}
                    placeholder="0.0"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500 transition"
                  />
                </div>
                <div>
                  <label
                    htmlFor="custom-fat"
                    className="block text-xs font-semibold text-amber-600 dark:text-amber-400 mb-1"
                  >
                    Fat (g)
                  </label>
                  <input
                    type="number"
                    id="custom-fat"
                    required
                    min="0"
                    step="0.1"
                    value={fat}
                    onChange={(e) => setFat(e.target.value)}
                    placeholder="0.0"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500 transition"
                  />
                </div>
                <div>
                  <label
                    htmlFor="custom-carbs"
                    className="block text-xs font-semibold text-violet-600 dark:text-violet-400 mb-1"
                  >
                    Carbs (g)
                  </label>
                  <input
                    type="number"
                    id="custom-carbs"
                    required
                    min="0"
                    step="0.1"
                    value={carbs}
                    onChange={(e) => setCarbs(e.target.value)}
                    placeholder="0.0"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-violet-500 transition"
                  />
                </div>
              </div>

              <label className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={saveAsPreset}
                  onChange={(e) => setSaveAsPreset(e.target.checked)}
                  className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 border-slate-300 dark:border-slate-600"
                />
                <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                  Save as a One-Tap Quick Add button
                </span>
              </label>

              <button
                type="submit"
                className="w-full min-h-[44px] py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] text-white font-semibold text-sm transition"
              >
                Add to Daily Log
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
};
