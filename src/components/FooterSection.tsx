import React from "react";
import { CheckCircle2, Copy, Download, Save } from "lucide-react";

interface FooterSectionProps {
  onCopySummary: () => void;
  onExportCSV: () => void;
  onOpenBackupModal: () => void;
}

export const FooterSection: React.FC<FooterSectionProps> = ({
  onCopySummary,
  onExportCSV,
  onOpenBackupModal,
}) => {
  return (
    <section className="bg-slate-100/80 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800/80 rounded-2xl p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200/80 dark:border-slate-800">
        <div>
          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
            Export &amp; Data Backup
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Copy today&apos;s log, download CSV, or backup/restore your full JSON history.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onCopySummary}
            className="px-3.5 py-2.5 rounded-xl text-xs font-semibold bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 transition flex items-center gap-1.5 shadow-sm whitespace-nowrap"
          >
            <Copy className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            Copy Daily Summary
          </button>

          <button
            type="button"
            onClick={onExportCSV}
            className="px-3.5 py-2.5 rounded-xl text-xs font-semibold bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 transition flex items-center gap-1.5 shadow-sm whitespace-nowrap"
          >
            <Download className="w-4 h-4 text-sky-600 dark:text-sky-400" />
            Export CSV
          </button>

          <button
            type="button"
            onClick={onOpenBackupModal}
            className="px-3.5 py-2.5 rounded-xl text-xs font-bold bg-slate-800 dark:bg-slate-700 hover:bg-slate-900 dark:hover:bg-slate-600 text-white transition flex items-center gap-1.5 shadow-sm whitespace-nowrap"
          >
            <Save className="w-4 h-4 text-amber-400" />
            Backup / Restore JSON
          </button>
        </div>
      </div>

      <div>
        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2.5 flex items-center gap-1.5">
          <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          Blueprint Reminders &bull; 85kg &bull; Gym 3x/wk
        </h4>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-slate-600 dark:text-slate-400">
          <div className="bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200/60 dark:border-slate-800">
            <strong className="text-slate-800 dark:text-slate-200 block mb-0.5">
              1. Weigh Calorie-Dense Foods
            </strong>
            Always weigh peanut butter, muesli, honey, and oats on a digital scale in grams.
          </div>
          <div className="bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200/60 dark:border-slate-800">
            <strong className="text-slate-800 dark:text-slate-200 block mb-0.5">
              2. Watch Cooking Oils
            </strong>
            1 tbsp of cooking oil adds ~120 kcal and 14g fat; use light spray or track oil directly.
          </div>
          <div className="bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200/60 dark:border-slate-800">
            <strong className="text-slate-800 dark:text-slate-200 block mb-0.5">
              3. 7-Day Step Average
            </strong>
            Aim for a 10,000 daily step average across the whole week, including rest days.
          </div>
        </div>
      </div>
    </section>
  );
};
