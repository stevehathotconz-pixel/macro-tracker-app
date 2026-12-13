import { DEFAULT_GOALS, DEFAULT_PRESETS, INITIAL_LOGS } from "../data/presets";
import type { FoodPreset, LoggedFoodItem, LogsByDate, MacroGoals } from "../types";
import { calculateTotals, formatReadableDate, sanitizeGoals } from "./nutrition";

export const STORAGE_KEY = "steve_macro_tracker_v2";

export interface TrackerPersistedState {
  logs: LogsByDate;
  presets: FoodPreset[];
  goals: MacroGoals;
  storageAvailable: boolean;
}

export function checkStorageAvailability(): boolean {
  try {
    const testKey = "__storage_test__";
    localStorage.setItem(testKey, "1");
    localStorage.removeItem(testKey);
    return true;
  } catch {
    return false;
  }
}

export function sanitizePresetList(rawList: unknown): FoodPreset[] {
  if (!Array.isArray(rawList)) return [];
  return rawList
    .filter((p): p is Record<string, unknown> => Boolean(p && typeof p === "object"))
    .filter((p) => typeof p.name === "string" && p.name.trim().length > 0)
    .map((p, idx): FoodPreset => ({
      id: typeof p.id === "string" && p.id ? p.id : `preset_${Date.now()}_${idx}`,
      name: String(p.name).trim(),
      sub: typeof p.sub === "string" ? p.sub : undefined,
      kcal: Number(p.kcal) || 0,
      protein: Number(p.protein) || 0,
      fat: Number(p.fat) || 0,
      carbs: Number(p.carbs) || 0,
      tag: typeof p.tag === "string" ? p.tag : undefined,
    }));
}

export function extractPresetsFromParsed(parsed: unknown): FoodPreset[] {
  if (!parsed || typeof parsed !== "object") {
    return DEFAULT_PRESETS.map((p) => ({ ...p }));
  }

  const obj = parsed as Record<string, unknown>;

  // Prefer full presets list when present (supports editing/deleting any staple meal)
  if (Array.isArray(obj.presets)) {
    const sanitized = sanitizePresetList(obj.presets);
    // If legacy format stored custom_* presets inside `presets` without defaults, merge defaults first
    const hasOnlyCustom =
      sanitized.length > 0 && sanitized.every((p) => p.id.startsWith("custom_"));
    if (hasOnlyCustom) {
      return [...DEFAULT_PRESETS.map((p) => ({ ...p })), ...sanitized];
    }
    return sanitized;
  }

  // Backward compatibility for v2 backups with customPresets
  if (Array.isArray(obj.customPresets)) {
    const customOnly = sanitizePresetList(obj.customPresets).filter((p) =>
      p.id.startsWith("custom_")
    );
    return [...DEFAULT_PRESETS.map((p) => ({ ...p })), ...customOnly];
  }

  return DEFAULT_PRESETS.map((p) => ({ ...p }));
}

export function sanitizeLogs(rawLogs: unknown): LogsByDate {
  if (!rawLogs || typeof rawLogs !== "object") return {};
  const result: LogsByDate = {};
  for (const [date, entries] of Object.entries(rawLogs as Record<string, unknown>)) {
    if (!Array.isArray(entries)) continue;
    result[date] = entries
      .filter((entry): entry is Record<string, unknown> => Boolean(entry && typeof entry === "object"))
      .map((entry, idx): LoggedFoodItem => ({
        uid: typeof entry.uid === "string" && entry.uid ? entry.uid : `item_${date}_${idx}`,
        name: typeof entry.name === "string" ? entry.name : "Food Item",
        kcal: Number(entry.kcal) || 0,
        protein: Number(entry.protein) || 0,
        fat: Number(entry.fat) || 0,
        carbs: Number(entry.carbs) || 0,
      }));
  }
  return result;
}

export function loadTrackerState(): TrackerPersistedState {
  const storageAvailable = checkStorageAvailability();

  if (storageAvailable) {
    try {
      const existingRaw = localStorage.getItem(STORAGE_KEY);
      if (existingRaw !== null) {
        const parsed = JSON.parse(existingRaw) as Record<string, unknown>;
        const logs = sanitizeLogs(parsed?.logs);
        const presets = extractPresetsFromParsed(parsed);
        const goals = sanitizeGoals(parsed?.goals);

        return { logs, presets, goals, storageAvailable: true };
      }
    } catch (err) {
      console.error("Error parsing saved data:", err);
    }
  }

  const seededLogs: LogsByDate = JSON.parse(JSON.stringify(INITIAL_LOGS)) as LogsByDate;
  const seededPresets: FoodPreset[] = DEFAULT_PRESETS.map((p) => ({ ...p }));
  const seededGoals: MacroGoals = { ...DEFAULT_GOALS };
  if (storageAvailable) {
    persistTrackerState({ logs: seededLogs, presets: seededPresets, goals: seededGoals }, true);
  }

  return {
    logs: seededLogs,
    presets: seededPresets,
    goals: seededGoals,
    storageAvailable,
  };
}

export function persistTrackerState(
  data: { logs: LogsByDate; presets: FoodPreset[]; goals: MacroGoals },
  storageAvailable: boolean
): boolean {
  if (!storageAvailable) return false;
  try {
    const payload = {
      logs: data.logs,
      presets: data.presets,
      goals: data.goals,
      updatedAt: new Date().toISOString(),
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    return true;
  } catch (err) {
    console.error("Failed to write to localStorage:", err);
    return false;
  }
}

export function buildBackupJSONString(data: {
  logs: LogsByDate;
  presets: FoodPreset[];
  goals: MacroGoals;
}): string {
  return JSON.stringify(
    {
      version: 3,
      exportedAt: new Date().toISOString(),
      logs: data.logs,
      presets: data.presets,
      goals: data.goals,
    },
    null,
    2
  );
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below
    }
  }

  const helper = document.createElement("textarea");
  helper.value = text;
  helper.setAttribute("readonly", "");
  helper.style.position = "fixed";
  helper.style.top = "-9999px";
  helper.style.left = "-9999px";
  document.body.appendChild(helper);
  helper.select();
  helper.setSelectionRange(0, text.length);

  try {
    const ok = document.execCommand("copy");
    return ok;
  } catch {
    return false;
  } finally {
    document.body.removeChild(helper);
  }
}

export function buildDailySummaryText(
  dateStr: string,
  items: LoggedFoodItem[],
  goals: MacroGoals
): string {
  const totals = calculateTotals(items);
  const dateLabel = formatReadableDate(dateStr);

  const lines = [
    `FOOD LOG SUMMARY (${dateLabel})`,
    `Total: ${Math.round(totals.kcal)} kcal | ${Math.round(totals.protein * 10) / 10}g P | ${Math.round(totals.fat * 10) / 10}g F | ${Math.round(totals.carbs * 10) / 10}g C`,
    `Target: ${goals.kcal.toLocaleString()} kcal | ${goals.protein}g P | ${goals.fat}g F | ${goals.carbs}g C`,
    "",
  ];

  if (items.length === 0) {
    lines.push("No meals logged yet.");
  } else {
    items.forEach((item, idx) => {
      lines.push(
        `${idx + 1}. ${item.name} (${Number(item.kcal) || 0} kcal | ${Number(item.protein) || 0}g P | ${Number(item.fat) || 0}g F | ${Number(item.carbs) || 0}g C)`
      );
    });
  }

  return lines.join("\n");
}

export function buildCSVContent(logs: LogsByDate): string | null {
  const dates = Object.keys(logs).sort();
  const csvRows = ["Date,Meal Name,Calories (kcal),Protein (g),Fat (g),Carbs (g)"];

  for (const date of dates) {
    const items = logs[date] || [];
    for (const item of items) {
      const safeName = `"${String(item.name).replace(/"/g, '""')}"`;
      csvRows.push(
        `${date},${safeName},${Number(item.kcal) || 0},${Number(item.protein) || 0},${Number(item.fat) || 0},${Number(item.carbs) || 0}`
      );
    }
  }

  return csvRows.length > 1 ? csvRows.join("\n") : null;
}
