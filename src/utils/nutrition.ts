import { DEFAULT_GOALS } from "../data/presets";
import type { GoalType, LoggedFoodItem, LogsByDate, MacroGoals } from "../types";

export function getTodayStr(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function shiftDateStr(dateStr: string, days: number): string {
  const parts = dateStr.split("-").map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) {
    return getTodayStr();
  }
  const dt = new Date(parts[0], parts[1] - 1, parts[2]);
  dt.setDate(dt.getDate() + days);
  const yyyy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, "0");
  const dd = String(dt.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

export function formatReadableDate(dateStr: string): string {
  const parts = dateStr.split("-").map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) {
    return dateStr;
  }
  const dt = new Date(parts[0], parts[1] - 1, parts[2]);
  return dt.toLocaleDateString("en-AU", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatShortDate(dateStr: string): string {
  const parts = dateStr.split("-").map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) {
    return dateStr;
  }
  const dt = new Date(parts[0], parts[1] - 1, parts[2]);
  return dt.toLocaleDateString("en-AU", {
    day: "numeric",
    month: "short",
  });
}

export function sanitizeGoals(rawGoals: unknown): MacroGoals {
  const source = rawGoals && typeof rawGoals === "object" ? (rawGoals as Record<string, unknown>) : {};
  const kcalVal = Number(source.kcal);
  const proVal = Number(source.protein);
  const fatVal = Number(source.fat);
  const carbVal = Number(source.carbs);

  return {
    kcal: Number.isFinite(kcalVal) && kcalVal >= 500 && kcalVal <= 10000 ? Math.round(kcalVal) : DEFAULT_GOALS.kcal,
    protein: Number.isFinite(proVal) && proVal >= 0 && proVal <= 1000 ? Math.round(proVal * 10) / 10 : DEFAULT_GOALS.protein,
    fat: Number.isFinite(fatVal) && fatVal >= 0 && fatVal <= 500 ? Math.round(fatVal * 10) / 10 : DEFAULT_GOALS.fat,
    carbs: Number.isFinite(carbVal) && carbVal >= 0 && carbVal <= 1500 ? Math.round(carbVal * 10) / 10 : DEFAULT_GOALS.carbs,
  };
}

export function calculateTotals(items: LoggedFoodItem[] | undefined): MacroGoals {
  if (!Array.isArray(items)) {
    return { kcal: 0, protein: 0, fat: 0, carbs: 0 };
  }
  return items.reduce(
    (acc, item) => {
      if (!item || typeof item !== "object") return acc;
      acc.kcal += Number(item.kcal) || 0;
      acc.protein += Number(item.protein) || 0;
      acc.fat += Number(item.fat) || 0;
      acc.carbs += Number(item.carbs) || 0;
      return acc;
    },
    { kcal: 0, protein: 0, fat: 0, carbs: 0 }
  );
}

export function calculateLoggedAverages(logs: LogsByDate): { daysCount: number; avgKcal: number; avgProtein: number } {
  const activeDates = Object.keys(logs)
    .filter((d) => Array.isArray(logs[d]) && logs[d].length > 0)
    .sort()
    .slice(-7);

  if (activeDates.length === 0) {
    return { daysCount: 0, avgKcal: 0, avgProtein: 0 };
  }

  let totalKcal = 0;
  let totalProtein = 0;
  for (const date of activeDates) {
    const totals = calculateTotals(logs[date]);
    totalKcal += totals.kcal;
    totalProtein += totals.protein;
  }

  return {
    daysCount: activeDates.length,
    avgKcal: Math.round(totalKcal / activeDates.length),
    avgProtein: Math.round((totalProtein / activeDates.length) * 10) / 10,
  };
}

export interface TargetCalculatorInput {
  goal: GoalType;
  currentKcal: string;
  sex: "male" | "female";
  age: string;
  height: string;
  weight: string;
  activity: string;
}

export function computeRecommendedTargets(
  input: TargetCalculatorInput
): { error: string } | { goals: MacroGoals; summary: string } {
  const currentKcalRaw = Number(input.currentKcal);
  const hasCurrentKcal =
    input.currentKcal.trim() !== "" &&
    Number.isFinite(currentKcalRaw) &&
    currentKcalRaw >= 800 &&
    currentKcalRaw <= 10000;

  const age = Number(input.age);
  const height = Number(input.height);
  const weight = Number(input.weight);
  const activity = Number(input.activity) || 1.55;

  const hasStats =
    Number.isFinite(age) && age >= 14 && age <= 100 &&
    Number.isFinite(height) && height >= 120 && height <= 240 &&
    Number.isFinite(weight) && weight >= 35 && weight <= 350;

  if (!hasCurrentKcal && !hasStats) {
    return { error: "Enter current average calories or age, height (cm), and weight (kg)." };
  }

  let baseMaintenance = 0;
  let basisLabel = "";

  if (hasCurrentKcal) {
    baseMaintenance = currentKcalRaw;
    basisLabel = `from ${Math.round(currentKcalRaw).toLocaleString()} kcal current intake`;
  } else {
    const sexOffset = input.sex === "male" ? 5 : -161;
    const bmr = 10 * weight + 6.25 * height - 5 * age + sexOffset;
    baseMaintenance = bmr * activity;
    basisLabel = `est. TDEE ~${Math.round(baseMaintenance).toLocaleString()} kcal`;
  }

  const goalAdjustments: Record<GoalType, { mult: number; proteinPerKg: number; fatRatio: number; label: string }> = {
    loss: { mult: 0.8, proteinPerKg: 2.0, fatRatio: 0.27, label: "Fat loss (-20%)" },
    maintain: { mult: 1.0, proteinPerKg: 1.8, fatRatio: 0.28, label: "Maintain (0%)" },
    muscle: { mult: 1.12, proteinPerKg: 1.9, fatRatio: 0.25, label: "Build muscle (+12%)" },
  };

  const cfg = goalAdjustments[input.goal] || goalAdjustments.loss;
  const targetKcal = Math.max(1100, Math.round((baseMaintenance * cfg.mult) / 10) * 10);

  const refWeight = hasStats ? weight : 80;
  const protein = Math.max(60, Math.round(refWeight * cfg.proteinPerKg));
  const fat = Math.max(35, Math.round((targetKcal * cfg.fatRatio) / 9));
  const carbs = Math.max(20, Math.round((targetKcal - protein * 4 - fat * 9) / 4));

  return {
    goals: sanitizeGoals({ kcal: targetKcal, protein, fat, carbs }),
    summary: `${cfg.label} · ${basisLabel}`,
  };
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsDataURL(file);
  });
}

export async function compressImageFile(
  file: File,
  maxDim = 1024,
  quality = 0.8
): Promise<{ previewUrl: string; mimeType: string; base64: string }> {
  const dataUrl = await fileToDataUrl(file);
  const img = new Image();
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error("Invalid image file"));
    img.src = dataUrl;
  });

  let { width, height } = img;
  if (width > maxDim || height > maxDim) {
    if (width >= height) {
      height = Math.round((height * maxDim) / width);
      width = maxDim;
    } else {
      width = Math.round((width * maxDim) / height);
      height = maxDim;
    }
  }

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Could not initialize image canvas");
  }
  ctx.drawImage(img, 0, 0, width, height);

  const outDataUrl = canvas.toDataURL("image/jpeg", quality);
  return {
    previewUrl: outDataUrl,
    mimeType: "image/jpeg",
    base64: outDataUrl.split(",")[1] ?? "",
  };
}
