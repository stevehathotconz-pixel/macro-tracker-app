import React, { useMemo, useRef, useState } from "react";
import { Camera, Loader2, Plus, Trash2 } from "lucide-react";
import { compressImageFile } from "../utils/nutrition";
import { estimateNutritionLabel } from "../utils/aiApi";

export interface BuiltMealOutput {
  name: string;
  sub: string;
  tag: string;
  kcal: number;
  protein: number;
  fat: number;
  carbs: number;
}

type MacroBasis = "per100g" | "serving" | "exact";

interface IngredientItem {
  id: string;
  name: string;
  grams: number;
  basis: MacroBasis;
  servingGrams: number;
  refKcal: number;
  refProtein: number;
  refFat: number;
  refCarbs: number;
}

interface MealBuilderProps {
  onSavePresetOnly: (meal: BuiltMealOutput) => void;
  onLogMeal: (meal: BuiltMealOutput, alsoSavePreset: boolean) => void;
}

function getScaleFactor(
  grams: number,
  basis: MacroBasis,
  servingGrams: number
): number {
  if (basis === "per100g") return grams / 100;
  if (basis === "serving") return servingGrams > 0 ? grams / servingGrams : 0;
  return 1;
}

function calcIngredientMacros(
  item: Pick<
    IngredientItem,
    "grams" | "basis" | "servingGrams" | "refKcal" | "refProtein" | "refFat" | "refCarbs"
  >
) {
  const factor = getScaleFactor(item.grams, item.basis, item.servingGrams);
  return {
    kcal: Math.round(item.refKcal * factor),
    protein: Math.round(item.refProtein * factor * 10) / 10,
    fat: Math.round(item.refFat * factor * 10) / 10,
    carbs: Math.round(item.refCarbs * factor * 10) / 10,
  };
}

export const MealBuilder: React.FC<MealBuilderProps> = ({
  onSavePresetOnly,
  onLogMeal,
}) => {
  const [ingredients, setIngredients] = useState<IngredientItem[]>([]);

  // Draft ingredient state
  const [ingName, setIngName] = useState("");
  const [ingGrams, setIngGrams] = useState("100");
  const [basis, setBasis] = useState<MacroBasis>("per100g");
  const [servingGrams, setServingGrams] = useState("50");
  const [refKcal, setRefKcal] = useState("");
  const [refProtein, setRefProtein] = useState("");
  const [refFat, setRefFat] = useState("");
  const [refCarbs, setRefCarbs] = useState("");

  // Nutrition panel scan state
  const [scanPreview, setScanPreview] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [scanStatus, setScanStatus] = useState("");
  const [scanIsError, setScanIsError] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Final meal metadata
  const [mealName, setMealName] = useState("");
  const [mealTag, setMealTag] = useState("Custom");
  const [alsoSavePreset, setAlsoSavePreset] = useState(true);
  const [formError, setFormError] = useState("");

  const usedGramsNum = Math.max(0, Number(ingGrams) || 0);
  const servingGramsNum = Math.max(0, Number(servingGrams) || 0);

  const draftMacros = useMemo(() => {
    return calcIngredientMacros({
      grams: usedGramsNum,
      basis,
      servingGrams: servingGramsNum,
      refKcal: Number(refKcal) || 0,
      refProtein: Number(refProtein) || 0,
      refFat: Number(refFat) || 0,
      refCarbs: Number(refCarbs) || 0,
    });
  }, [usedGramsNum, basis, servingGramsNum, refKcal, refProtein, refFat, refCarbs]);

  const mealTotals = useMemo(() => {
    return ingredients.reduce(
      (acc, ing) => {
        const m = calcIngredientMacros(ing);
        acc.kcal += m.kcal;
        acc.protein += m.protein;
        acc.fat += m.fat;
        acc.carbs += m.carbs;
        return acc;
      },
      { kcal: 0, protein: 0, fat: 0, carbs: 0 }
    );
  }, [ingredients]);

  const autoSummary = useMemo(() => {
    return ingredients.map((i) => `${i.grams}g ${i.name}`).join(", ");
  }, [ingredients]);

  // Convert existing macro numbers proportionally when switching basis so values stay accurate
  const handleBasisChange = (nextBasis: MacroBasis) => {
    if (nextBasis === basis) return;

    const hasAnyValue =
      refKcal !== "" || refProtein !== "" || refFat !== "" || refCarbs !== "";

    if (hasAnyValue) {
      const oldBaseGrams =
        basis === "per100g" ? 100 : basis === "serving" ? servingGramsNum : usedGramsNum;
      const newBaseGrams =
        nextBasis === "per100g"
          ? 100
          : nextBasis === "serving"
            ? servingGramsNum
            : usedGramsNum;

      if (oldBaseGrams > 0 && newBaseGrams > 0) {
        const ratio = newBaseGrams / oldBaseGrams;
        const convertVal = (raw: string, decimals: number) => {
          if (raw === "") return "";
          const num = Number(raw);
          if (!Number.isFinite(num)) return raw;
          const factor = Math.pow(10, decimals);
          return String(Math.round(num * ratio * factor) / factor);
        };
        setRefKcal((v) => convertVal(v, 1));
        setRefProtein((v) => convertVal(v, 1));
        setRefFat((v) => convertVal(v, 1));
        setRefCarbs((v) => convertVal(v, 1));
      }
    }

    setBasis(nextBasis);
  };

  const handlePanelUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsScanning(true);
    setScanIsError(false);
    setScanStatus("Reading nutrition panel...");

    try {
      const compressed = await compressImageFile(file);
      setScanPreview(compressed.previewUrl);

      const data = await estimateNutritionLabel({
        imageBase64: compressed.base64,
        mimeType: compressed.mimeType,
        notes: ingName.trim() || undefined,
      });

      setBasis("per100g");
      if (data.name && !ingName.trim()) setIngName(data.name);
      if (data.kcalPer100g !== undefined) setRefKcal(String(data.kcalPer100g));
      if (data.proteinPer100g !== undefined) setRefProtein(String(data.proteinPer100g));
      if (data.fatPer100g !== undefined) setRefFat(String(data.fatPer100g));
      if (data.carbsPer100g !== undefined) setRefCarbs(String(data.carbsPer100g));

      setScanIsError(false);
      setScanStatus(
        data.notes
          ? `Panel read (${data.notes}) — enter Used (g) and tap Add Ingredient.`
          : "Per 100g macros filled — enter Used (g) and tap Add Ingredient."
      );
    } catch (err) {
      setScanIsError(true);
      setScanStatus(err instanceof Error ? err.message : "Could not read nutrition panel.");
    } finally {
      setIsScanning(false);
    }
  };

  const handleAddIngredient = () => {
    const trimmedName = ingName.trim();
    const grams = Number(ingGrams);

    if (!trimmedName) {
      setFormError("Enter an ingredient name before adding.");
      return;
    }
    if (!Number.isFinite(grams) || grams <= 0) {
      setFormError("Enter a valid weight in grams (> 0).");
      return;
    }
    if (basis === "serving" && (!Number.isFinite(servingGramsNum) || servingGramsNum <= 0)) {
      setFormError("Enter a valid panel serving size in grams (> 0).");
      return;
    }
    if (
      refKcal === "" &&
      refProtein === "" &&
      refFat === "" &&
      refCarbs === ""
    ) {
      setFormError("Enter the ingredient macros or upload a nutrition panel photo.");
      return;
    }

    setFormError("");
    setIngredients((prev) => [
      ...prev,
      {
        id: `ing_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        name: trimmedName,
        grams: Math.round(grams * 10) / 10,
        basis,
        servingGrams: servingGramsNum || 100,
        refKcal: Math.max(0, Number(refKcal) || 0),
        refProtein: Math.max(0, Number(refProtein) || 0),
        refFat: Math.max(0, Number(refFat) || 0),
        refCarbs: Math.max(0, Number(refCarbs) || 0),
      },
    ]);

    // Reset draft ingredient
    setIngName("");
    setIngGrams("100");
    setRefKcal("");
    setRefProtein("");
    setRefFat("");
    setRefCarbs("");
    setScanPreview(null);
    setScanStatus("");
    setScanIsError(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleUpdateIngredientGrams = (id: string, nextGramsStr: string) => {
    const val = Math.max(0, Number(nextGramsStr) || 0);
    setIngredients((prev) =>
      prev.map((item) => (item.id === id ? { ...item, grams: val } : item))
    );
  };

  const handleRemoveIngredient = (id: string) => {
    setIngredients((prev) => prev.filter((item) => item.id !== id));
  };

  const buildMealPayload = (): BuiltMealOutput | null => {
    if (ingredients.length === 0) {
      setFormError("Add at least one ingredient to build a meal.");
      return null;
    }

    const finalName =
      mealName.trim() ||
      (ingredients.length <= 2
        ? ingredients.map((i) => `${i.grams}g ${i.name}`).join(" + ")
        : `${ingredients[0].name} Bowl (${ingredients.length} items)`);

    setFormError("");
    return {
      name: finalName,
      sub: autoSummary,
      tag: mealTag.trim() || "Custom",
      kcal: Math.round(mealTotals.kcal),
      protein: Math.round(mealTotals.protein * 10) / 10,
      fat: Math.round(mealTotals.fat * 10) / 10,
      carbs: Math.round(mealTotals.carbs * 10) / 10,
    };
  };

  const basisLabel =
    basis === "per100g"
      ? "per 100g"
      : basis === "serving"
        ? `per ${servingGrams || 0}g serving`
        : `for ${ingGrams || 0}g`;

  return (
    <div className="space-y-4">
      {/* Add Ingredient Box */}
      <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700/80 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
            1. Add Ingredient
          </span>
          <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-emerald-400 cursor-pointer transition">
            {isScanning ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-600" />
            ) : (
              <Camera className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            )}
            <span>{isScanning ? "Scanning..." : "Scan Nutrition Panel"}</span>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handlePanelUpload}
              disabled={isScanning}
              className="hidden"
            />
          </label>
        </div>

        {scanPreview && (
          <img
            src={scanPreview}
            alt="Nutrition panel preview"
            referrerPolicy="no-referrer"
            className="w-full max-h-28 object-cover rounded-lg border border-slate-200 dark:border-slate-700"
          />
        )}

        {scanStatus && (
          <p
            className={`text-xs ${
              scanIsError
                ? "text-rose-600 dark:text-rose-400 font-medium"
                : "text-slate-600 dark:text-slate-300"
            }`}
          >
            {scanStatus}
          </p>
        )}

        <div className="grid grid-cols-3 gap-2">
          <div className="col-span-2">
            <label
              htmlFor="ing-name"
              className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1"
            >
              Ingredient Name
            </label>
            <input
              id="ing-name"
              type="text"
              value={ingName}
              onChange={(e) => setIngName(e.target.value)}
              placeholder="e.g. Rolled Oats"
              className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500 transition"
            />
          </div>
          <div>
            <label
              htmlFor="ing-grams"
              className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1"
            >
              Used (g / ml)
            </label>
            <input
              id="ing-grams"
              type="number"
              min="0.1"
              step="any"
              value={ingGrams}
              onChange={(e) => setIngGrams(e.target.value)}
              placeholder="30"
              className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500 transition"
            />
          </div>
        </div>

        {/* Basis Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            Panel / input values are:
          </span>
          <div className="flex items-center p-0.5 rounded-lg bg-slate-200/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
            <button
              type="button"
              onClick={() => handleBasisChange("per100g")}
              className={`px-2 py-1 rounded-md text-[11px] font-semibold transition ${
                basis === "per100g"
                  ? "bg-white dark:bg-slate-800 text-emerald-700 dark:text-emerald-300 shadow-sm"
                  : "text-slate-600 dark:text-slate-400"
              }`}
            >
              Per 100g
            </button>
            <button
              type="button"
              onClick={() => handleBasisChange("serving")}
              className={`px-2 py-1 rounded-md text-[11px] font-semibold transition ${
                basis === "serving"
                  ? "bg-white dark:bg-slate-800 text-emerald-700 dark:text-emerald-300 shadow-sm"
                  : "text-slate-600 dark:text-slate-400"
              }`}
            >
              Per Serving
            </button>
            <button
              type="button"
              onClick={() => handleBasisChange("exact")}
              className={`px-2 py-1 rounded-md text-[11px] font-semibold transition ${
                basis === "exact"
                  ? "bg-white dark:bg-slate-800 text-emerald-700 dark:text-emerald-300 shadow-sm"
                  : "text-slate-600 dark:text-slate-400"
              }`}
            >
              Total for {ingGrams || 0}g
            </button>
          </div>
        </div>

        {basis === "serving" && (
          <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
            <label
              htmlFor="ing-serving-grams"
              className="text-[11px] font-semibold text-slate-600 dark:text-slate-300"
            >
              Panel serving size (g / ml):
            </label>
            <input
              id="ing-serving-grams"
              type="number"
              min="0.1"
              step="any"
              value={servingGrams}
              onChange={(e) => setServingGrams(e.target.value)}
              placeholder="50"
              className="w-24 px-2.5 py-1 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-mono tabular-nums text-right text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
        )}

        <div>
          <p className="text-[11px] text-slate-400 mb-1.5">
            Values below are <strong className="text-slate-600 dark:text-slate-300">{basisLabel}</strong>:
          </p>
          <div className="grid grid-cols-4 gap-2">
            <div>
              <label
                htmlFor="ing-kcal"
                className="block text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 mb-1"
              >
                Kcal
              </label>
              <input
                id="ing-kcal"
                type="number"
                min="0"
                step="any"
                value={refKcal}
                onChange={(e) => setRefKcal(e.target.value)}
                placeholder="0"
                className="w-full px-2.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500 transition"
              />
            </div>
            <div>
              <label
                htmlFor="ing-pro"
                className="block text-[11px] font-semibold text-sky-600 dark:text-sky-400 mb-1"
              >
                Protein (g)
              </label>
              <input
                id="ing-pro"
                type="number"
                min="0"
                step="any"
                value={refProtein}
                onChange={(e) => setRefProtein(e.target.value)}
                placeholder="0"
                className="w-full px-2.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500 transition"
              />
            </div>
            <div>
              <label
                htmlFor="ing-fat"
                className="block text-[11px] font-semibold text-amber-600 dark:text-amber-400 mb-1"
              >
                Fat (g)
              </label>
              <input
                id="ing-fat"
                type="number"
                min="0"
                step="any"
                value={refFat}
                onChange={(e) => setRefFat(e.target.value)}
                placeholder="0"
                className="w-full px-2.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500 transition"
              />
            </div>
            <div>
              <label
                htmlFor="ing-carbs"
                className="block text-[11px] font-semibold text-violet-600 dark:text-violet-400 mb-1"
              >
                Carbs (g)
              </label>
              <input
                id="ing-carbs"
                type="number"
                min="0"
                step="any"
                value={refCarbs}
                onChange={(e) => setRefCarbs(e.target.value)}
                placeholder="0"
                className="w-full px-2.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-violet-500 transition"
              />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 pt-0.5">
          <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            Portion ({ingGrams || 0}g):{" "}
            <strong className="text-slate-800 dark:text-slate-200">
              {draftMacros.kcal} kcal
            </strong>{" "}
            · {draftMacros.protein}P · {draftMacros.fat}F · {draftMacros.carbs}C
          </p>
          <button
            type="button"
            onClick={handleAddIngredient}
            className="shrink-0 px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-900 hover:bg-slate-800 dark:bg-emerald-700 dark:hover:bg-emerald-600 text-white transition flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Ingredient
          </button>
        </div>
      </div>

      {/* Ingredients List */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
            2. Meal Ingredients ({ingredients.length})
          </span>
          {ingredients.length > 0 && (
            <button
              type="button"
              onClick={() => setIngredients([])}
              className="text-xs font-semibold text-rose-500 hover:text-rose-600 transition"
            >
              Clear list
            </button>
          )}
        </div>

        {ingredients.length === 0 ? (
          <p className="text-xs text-slate-400 py-4 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
            No ingredients added yet. Add ingredients above to sum their macros.
          </p>
        ) : (
          <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
            {ingredients.map((item) => {
              const m = calcIngredientMacros(item);
              return (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/80"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                        {item.name}
                      </span>
                    </div>
                    <div className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400 mt-0.5">
                      <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                        {m.kcal} kcal
                      </span>{" "}
                      · <span className="text-sky-600 dark:text-sky-400">{m.protein}g P</span> ·{" "}
                      <span className="text-amber-600 dark:text-amber-400">{m.fat}g F</span> ·{" "}
                      <span className="text-violet-600 dark:text-violet-400">{m.carbs}g C</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        aria-label={`Grams for ${item.name}`}
                        min="0"
                        step="any"
                        value={item.grams}
                        onChange={(e) => handleUpdateIngredientGrams(item.id, e.target.value)}
                        className="w-16 px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-mono tabular-nums text-right text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                      <span className="text-[11px] text-slate-400">g</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveIngredient(item.id)}
                      aria-label={`Remove ${item.name}`}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Meal Total & Save */}
      <div className="p-3.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-800/60 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
            Meal Total
          </span>
          <div className="flex items-center gap-2.5 text-xs font-mono tabular-nums font-bold">
            <span className="text-emerald-700 dark:text-emerald-300">
              {Math.round(mealTotals.kcal)} kcal
            </span>
            <span className="text-sky-600 dark:text-sky-400">
              {Math.round(mealTotals.protein * 10) / 10}g P
            </span>
            <span className="text-amber-600 dark:text-amber-400">
              {Math.round(mealTotals.fat * 10) / 10}g F
            </span>
            <span className="text-violet-600 dark:text-violet-400">
              {Math.round(mealTotals.carbs * 10) / 10}g C
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <div className="sm:col-span-2">
            <label
              htmlFor="built-meal-name"
              className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1"
            >
              Meal Name
            </label>
            <input
              id="built-meal-name"
              type="text"
              value={mealName}
              onChange={(e) => setMealName(e.target.value)}
              placeholder="e.g. Protein Oats Bowl"
              className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500 transition"
            />
          </div>
          <div>
            <label
              htmlFor="built-meal-tag"
              className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1"
            >
              Category Tag
            </label>
            <input
              id="built-meal-tag"
              type="text"
              value={mealTag}
              onChange={(e) => setMealTag(e.target.value)}
              placeholder="Breakfast"
              className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500 transition"
            />
          </div>
        </div>

        <label className="flex items-center gap-2.5 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
          <input
            type="checkbox"
            checked={alsoSavePreset}
            onChange={(e) => setAlsoSavePreset(e.target.checked)}
            className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 border-slate-300 dark:border-slate-600"
          />
          <span>Also save as a One-Tap Staple Meal button</span>
        </label>
      </div>

      {formError && (
        <p className="text-xs font-semibold text-rose-500">{formError}</p>
      )}

      <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
        <button
          type="button"
          onClick={() => {
            const payload = buildMealPayload();
            if (payload) onSavePresetOnly(payload);
          }}
          className="px-3.5 min-h-[40px] rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition whitespace-nowrap"
        >
          Save 1-Tap Meal Only
        </button>
        <button
          type="button"
          onClick={() => {
            const payload = buildMealPayload();
            if (payload) onLogMeal(payload, alsoSavePreset);
          }}
          className="px-4 min-h-[40px] rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm shadow-emerald-600/20 transition whitespace-nowrap"
        >
          Add to Daily Log
        </button>
      </div>
    </div>
  );
};
