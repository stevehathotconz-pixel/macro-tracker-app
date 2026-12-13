import { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Moon, Settings, Sun } from "lucide-react";
import { BackupModal } from "./components/BackupModal";
import { ConfirmModal } from "./components/ConfirmModal";
import { CustomFoodModal } from "./components/CustomFoodModal";
import { EditFoodModal, type EditTarget } from "./components/EditFoodModal";
import { FoodLog } from "./components/FoodLog";
import { FooterSection } from "./components/FooterSection";
import { MacroRings } from "./components/MacroRings";
import type { BuiltMealOutput } from "./components/MealBuilder";
import { SettingsModal } from "./components/SettingsModal";
import { StapleMeals } from "./components/StapleMeals";
import { ToastContainer } from "./components/ToastContainer";
import type {
  ConfirmDialogState,
  FoodPreset,
  LoggedFoodItem,
  LogsByDate,
  MacroGoals,
  ToastMessage,
  ToastType,
} from "./types";
import {
  formatReadableDate,
  formatShortDate,
  getTodayStr,
  sanitizeGoals,
  shiftDateStr,
} from "./utils/nutrition";
import {
  buildBackupJSONString,
  buildCSVContent,
  buildDailySummaryText,
  copyTextToClipboard,
  extractPresetsFromParsed,
  loadTrackerState,
  persistTrackerState,
  sanitizeLogs,
} from "./utils/storage";

export default function App() {
  const [initial] = useState(() => loadTrackerState());
  const [selectedDate, setSelectedDate] = useState<string>(() => getTodayStr());
  const [logs, setLogs] = useState<LogsByDate>(initial.logs);
  const [presets, setPresets] = useState<FoodPreset[]>(initial.presets);
  const [goals, setGoals] = useState<MacroGoals>(initial.goals);
  const [storageAvailable, setStorageAvailable] = useState<boolean>(initial.storageAvailable);

  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof document !== "undefined") {
      return document.documentElement.classList.contains("dark");
    }
    return false;
  });

  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState | null>(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isCustomOpen, setIsCustomOpen] = useState(false);
  const [isBackupOpen, setIsBackupOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<EditTarget | null>(null);

  const showToast = useCallback((message: string, type: ToastType = "success") => {
    const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 2600);
  }, []);

  useEffect(() => {
    if (!storageAvailable) return;
    const ok = persistTrackerState({ logs, presets, goals }, true);
    if (!ok) {
      setStorageAvailable(false);
      showToast("Storage full or restricted. Use Backup JSON to save.", "error");
    }
  }, [logs, presets, goals, storageAvailable, showToast]);

  const toggleTheme = () => {
    const nextDark = !isDark;
    setIsDark(nextDark);
    document.documentElement.classList.toggle("dark", nextDark);
    try {
      localStorage.setItem("macro_tracker_theme", nextDark ? "dark" : "light");
    } catch {
      // Ignore storage error
    }
  };

  const currentDayItems = useMemo(
    () => logs[selectedDate] ?? [],
    [logs, selectedDate]
  );

  const todayStr = getTodayStr();

  // Last 5 days quick-jump pills (Today + previous 4 days)
  const dateShortcuts = useMemo(() => {
    return [0, -1, -2, -3, -4].map((offset) => {
      const date = shiftDateStr(todayStr, offset);
      return {
        date,
        label: offset === 0 ? "Today" : formatShortDate(date),
      };
    });
  }, [todayStr]);

  const handleAddMeal = (meal: {
    name: string;
    kcal: number;
    protein: number;
    fat: number;
    carbs: number;
  }) => {
    const kcal = Number(meal.kcal) || 0;
    const protein = Number(meal.protein) || 0;
    const fat = Number(meal.fat) || 0;
    const carbs = Number(meal.carbs) || 0;

    const newEntry: LoggedFoodItem = {
      uid: `item_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: meal.name,
      kcal,
      protein,
      fat,
      carbs,
    };

    setLogs((prev) => ({
      ...prev,
      [selectedDate]: [...(prev[selectedDate] ?? []), newEntry],
    }));

    showToast(`Added ${meal.name} (+${kcal} kcal)`, "success");
  };

  const handleAddCustomFood = (meal: {
    name: string;
    kcal: number;
    protein: number;
    fat: number;
    carbs: number;
    saveAsPreset: boolean;
  }) => {
    handleAddMeal(meal);

    if (meal.saveAsPreset) {
      const newPreset: FoodPreset = {
        id: `custom_${Date.now()}`,
        name: meal.name,
        sub: "Custom saved meal",
        kcal: meal.kcal,
        protein: meal.protein,
        fat: meal.fat,
        carbs: meal.carbs,
        tag: "Custom",
      };
      setPresets((prev) => [newPreset, ...prev]);
    }
  };

  const handleSaveBuiltPreset = (meal: BuiltMealOutput) => {
    const newPreset: FoodPreset = {
      id: `custom_${Date.now()}`,
      name: meal.name,
      sub: meal.sub || "Built from ingredients",
      kcal: meal.kcal,
      protein: meal.protein,
      fat: meal.fat,
      carbs: meal.carbs,
      tag: meal.tag || "Custom",
    };
    setPresets((prev) => [newPreset, ...prev]);
    showToast(`Saved "${meal.name}" to One-Tap Staple Meals!`, "success");
  };

  const handleLogBuiltMeal = (meal: BuiltMealOutput, alsoSavePreset: boolean) => {
    handleAddMeal(meal);
    if (alsoSavePreset) {
      const newPreset: FoodPreset = {
        id: `custom_${Date.now()}`,
        name: meal.name,
        sub: meal.sub || "Built from ingredients",
        kcal: meal.kcal,
        protein: meal.protein,
        fat: meal.fat,
        carbs: meal.carbs,
        tag: meal.tag || "Custom",
      };
      setPresets((prev) => [newPreset, ...prev]);
    }
  };

  const handleSaveEdit = (updated: EditTarget) => {
    if (updated.type === "log") {
      setLogs((prev) => {
        const dayItems = prev[selectedDate] ?? [];
        return {
          ...prev,
          [selectedDate]: dayItems.map((item) =>
            item.uid === updated.id
              ? {
                  ...item,
                  name: updated.name,
                  kcal: updated.kcal,
                  protein: updated.protein,
                  fat: updated.fat,
                  carbs: updated.carbs,
                }
              : item
          ),
        };
      });
      showToast(`Updated ${updated.name}`, "success");
    } else {
      setPresets((prev) =>
        prev.map((preset) =>
          preset.id === updated.id
            ? {
                ...preset,
                name: updated.name,
                sub: updated.sub,
                tag: updated.tag,
                kcal: updated.kcal,
                protein: updated.protein,
                fat: updated.fat,
                carbs: updated.carbs,
              }
            : preset
        )
      );
      showToast(`Updated staple meal ${updated.name}`, "success");
    }
  };

  const handleDeleteLoggedItem = (uid: string) => {
    const target = currentDayItems.find((i) => i.uid === uid);
    setLogs((prev) => ({
      ...prev,
      [selectedDate]: (prev[selectedDate] ?? []).filter((i) => i.uid !== uid),
    }));
    if (target) {
      showToast(`Removed ${target.name}`, "info");
    }
  };

  const handleClearDay = () => {
    if (currentDayItems.length === 0) {
      showToast("This day is already empty.", "info");
      return;
    }

    setConfirmDialog({
      title: "Clear Day Log?",
      message: `Remove all ${currentDayItems.length} logged items for ${formatReadableDate(selectedDate)}?`,
      confirmLabel: "Clear Day",
      onConfirm: () => {
        setLogs((prev) => ({
          ...prev,
          [selectedDate]: [],
        }));
        showToast("Day log cleared.", "info");
      },
    });
  };

  const handleDeletePreset = (preset: FoodPreset) => {
    setPresets((prev) => prev.filter((p) => p.id !== preset.id));
    showToast(`Removed ${preset.name}`, "info");
  };

  const handleCopySummary = async () => {
    const text = buildDailySummaryText(selectedDate, currentDayItems, goals);
    const copied = await copyTextToClipboard(text);
    showToast(
      copied ? "Daily summary copied to clipboard!" : "Failed to copy summary.",
      copied ? "success" : "error"
    );
  };

  const handleExportCSV = () => {
    const csv = buildCSVContent(logs);
    if (!csv) {
      showToast("No logged data available to export.", "info");
      return;
    }

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `fat-loss-macro-logs-${getTodayStr()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast("Exported all logs to CSV!", "success");
  };

  const backupJSONString = useMemo(
    () => buildBackupJSONString({ logs, presets, goals }),
    [logs, presets, goals]
  );

  const handleDownloadJSON = () => {
    const blob = new Blob([backupJSONString], { type: "application/json;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `macro-tracker-backup-${getTodayStr()}.json`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast("JSON backup file downloaded!", "success");
  };

  const handleCopyJSON = async (text: string) => {
    const copied = await copyTextToClipboard(text);
    showToast(
      copied ? "Backup JSON copied to clipboard!" : "Could not copy JSON text.",
      copied ? "success" : "error"
    );
  };

  const handleRestoreJSON = (rawJSON: string) => {
    const trimmed = rawJSON.trim();
    if (!trimmed) {
      showToast("Please paste a valid JSON backup first.", "error");
      return;
    }

    try {
      const parsed = JSON.parse(trimmed) as Record<string, unknown>;
      if (!parsed || typeof parsed.logs !== "object" || parsed.logs === null) {
        throw new Error("Missing logs object");
      }

      setLogs(sanitizeLogs(parsed.logs));
      setPresets(extractPresetsFromParsed(parsed));
      if (parsed.goals) {
        setGoals(sanitizeGoals(parsed.goals));
      }
      setIsBackupOpen(false);
      showToast("Data restored successfully!", "success");
    } catch {
      showToast("Invalid JSON format. Restore failed.", "error");
    }
  };

  return (
    <div className="min-h-screen pb-16 bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Top Navigation & Date Switcher Header */}
      <header className="sticky top-0 z-30 bg-white/85 dark:bg-slate-900/85 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-3xl mx-auto px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
          {/* Brand / Blueprint Title */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center text-white font-extrabold text-lg shadow-sm shrink-0">
                M
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-base sm:text-lg font-extrabold tracking-tight text-slate-900 dark:text-white leading-tight">
                    Fat Loss Blueprint
                  </h1>
                  <span
                    className={
                      storageAvailable
                        ? "inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/80"
                        : "inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300 border border-amber-200 dark:border-amber-800/80"
                    }
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        storageAvailable ? "bg-emerald-500" : "bg-amber-500"
                      }`}
                    />
                    <span>
                      {storageAvailable ? "Saved Locally" : "Session Only (Download to Save)"}
                    </span>
                  </span>
                </div>
                <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 truncate tabular-nums">
                  {goals.kcal.toLocaleString()} kcal &bull; {goals.protein}g P &bull; {goals.fat}g F &bull; {goals.carbs}g C
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setIsSettingsOpen(true)}
                aria-label="Macro Goals Settings"
                title="Set Macro Goals"
                className="shrink-0 px-2.5 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200/80 dark:border-slate-700/80 transition flex items-center gap-1.5"
              >
                <Settings className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>Goals</span>
              </button>
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
                title={isDark ? "Switch to light mode" : "Switch to dark mode"}
                className="p-2 rounded-xl text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              >
                {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Date Switcher */}
          <div className="flex items-center justify-between sm:justify-end gap-2">
            <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-1 rounded-xl border border-slate-200/70 dark:border-slate-700/70 w-full sm:w-auto justify-between">
              <button
                type="button"
                onClick={() => setSelectedDate((d) => shiftDateStr(d, -1))}
                aria-label="Previous Day"
                className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700 transition"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <div className="flex items-center gap-1.5 px-2">
                <input
                  type="date"
                  aria-label="Select date"
                  value={selectedDate}
                  onChange={(e) => {
                    if (e.target.value) setSelectedDate(e.target.value);
                  }}
                  className="bg-transparent text-sm font-bold text-slate-800 dark:text-slate-100 focus:outline-none cursor-pointer tabular-nums"
                />
                {selectedDate === todayStr && (
                  <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">
                    Today
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={() => setSelectedDate((d) => shiftDateStr(d, 1))}
                aria-label="Next Day"
                className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700 transition"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Quick Date Shortcuts Strip: Last 5 Days */}
        <div className="max-w-3xl mx-auto px-4 pb-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mr-1 shrink-0">
            Logs:
          </span>
          {dateShortcuts.map((shortcut) => {
            const isActive = shortcut.date === selectedDate;
            return (
              <button
                key={shortcut.date}
                type="button"
                onClick={() => setSelectedDate(shortcut.date)}
                className={
                  isActive
                    ? "px-2.5 py-1 rounded-lg text-xs font-bold bg-emerald-600 text-white shadow-sm transition shrink-0"
                    : "px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition shrink-0"
                }
              >
                {shortcut.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* Main Mobile-First Vertical Content */}
      <main className="max-w-3xl mx-auto px-3 sm:px-4 pt-3.5 space-y-4">
        <MacroRings items={currentDayItems} goals={goals} />

        <FoodLog
          selectedDate={selectedDate}
          items={currentDayItems}
          onEditItem={(item) =>
            setEditTarget({
              type: "log",
              id: item.uid,
              name: item.name,
              kcal: Number(item.kcal) || 0,
              protein: Number(item.protein) || 0,
              fat: Number(item.fat) || 0,
              carbs: Number(item.carbs) || 0,
            })
          }
          onDeleteItem={handleDeleteLoggedItem}
          onClearDay={handleClearDay}
        />

        <StapleMeals
          presets={presets}
          onAddMeal={handleAddMeal}
          onOpenCustomModal={() => setIsCustomOpen(true)}
          onEditPreset={(preset) =>
            setEditTarget({
              type: "preset",
              id: preset.id,
              name: preset.name,
              sub: preset.sub,
              tag: preset.tag,
              kcal: Number(preset.kcal) || 0,
              protein: Number(preset.protein) || 0,
              fat: Number(preset.fat) || 0,
              carbs: Number(preset.carbs) || 0,
            })
          }
          onDeletePreset={handleDeletePreset}
        />

        <FooterSection
          onCopySummary={handleCopySummary}
          onExportCSV={handleExportCSV}
          onOpenBackupModal={() => setIsBackupOpen(true)}
        />
      </main>

      {/* Modals & Toasts */}
      <SettingsModal
        isOpen={isSettingsOpen}
        goals={goals}
        onClose={() => setIsSettingsOpen(false)}
        onSaveGoals={(newGoals) => {
          setGoals(newGoals);
          showToast("Macro goals updated!", "success");
        }}
        onSaveBuiltPreset={handleSaveBuiltPreset}
        onLogBuiltMeal={handleLogBuiltMeal}
      />

      <CustomFoodModal
        isOpen={isCustomOpen}
        onClose={() => setIsCustomOpen(false)}
        onAddFood={handleAddCustomFood}
        onSaveBuiltPreset={handleSaveBuiltPreset}
        onLogBuiltMeal={handleLogBuiltMeal}
      />

      <EditFoodModal
        target={editTarget}
        onClose={() => setEditTarget(null)}
        onSave={handleSaveEdit}
      />

      <BackupModal
        isOpen={isBackupOpen}
        initialJSON={backupJSONString}
        onClose={() => setIsBackupOpen(false)}
        onDownloadJSON={handleDownloadJSON}
        onCopyJSON={handleCopyJSON}
        onRestoreJSON={handleRestoreJSON}
      />

      <ConfirmModal
        dialog={confirmDialog}
        onClose={() => setConfirmDialog(null)}
      />

      <ToastContainer toasts={toasts} />
    </div>
  );
}
