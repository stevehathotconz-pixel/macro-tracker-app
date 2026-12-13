import React, { useEffect, useState } from "react";
import { Copy, Download, Save, Upload, X } from "lucide-react";

interface BackupModalProps {
  isOpen: boolean;
  initialJSON: string;
  onClose: () => void;
  onDownloadJSON: () => void;
  onCopyJSON: (text: string) => void;
  onRestoreJSON: (rawJSON: string) => void;
}

export const BackupModal: React.FC<BackupModalProps> = ({
  isOpen,
  initialJSON,
  onClose,
  onDownloadJSON,
  onCopyJSON,
  onRestoreJSON,
}) => {
  const [jsonText, setJsonText] = useState(initialJSON);

  useEffect(() => {
    if (isOpen) {
      setJsonText(initialJSON);
    }
  }, [isOpen, initialJSON]);

  if (!isOpen) return null;

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setJsonText(text);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-lg w-full p-5 sm:p-6 shadow-2xl my-auto">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-sky-100 dark:bg-sky-950 text-sky-600 dark:text-sky-400">
              <Save className="w-4 h-4" />
            </span>
            Backup &amp; Restore Data (JSON)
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

        <p className="text-xs text-slate-500 dark:text-slate-400 mb-4 leading-relaxed">
          Export your food history, custom staple buttons, and macro goals as a JSON backup, or paste/upload a previous backup below to restore. Built-in staple meals always stay intact.
        </p>

        <div className="flex flex-wrap gap-2 mb-4">
          <button
            type="button"
            onClick={onDownloadJSON}
            className="px-3.5 min-h-[40px] rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white transition flex items-center gap-1.5"
          >
            <Download className="w-4 h-4" />
            Download JSON File
          </button>
          <button
            type="button"
            onClick={() => onCopyJSON(jsonText)}
            className="px-3.5 min-h-[40px] rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition flex items-center gap-1.5"
          >
            <Copy className="w-4 h-4" />
            Copy JSON Text
          </button>
          <label className="px-3.5 min-h-[40px] rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition flex items-center gap-1.5 cursor-pointer">
            <Upload className="w-4 h-4" />
            Load File
            <input
              type="file"
              accept=".json,application/json"
              onChange={handleFileUpload}
              className="hidden"
            />
          </label>
        </div>

        <div className="space-y-3">
          <label
            htmlFor="json-backup-textarea"
            className="block text-xs font-semibold text-slate-600 dark:text-slate-300"
          >
            Backup JSON Payload (Paste to Restore)
          </label>
          <textarea
            id="json-backup-textarea"
            rows={7}
            value={jsonText}
            onChange={(e) => setJsonText(e.target.value)}
            placeholder='{"logs": {...}, "customPresets": [...], "goals": {...}}'
            className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500 transition"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 min-h-[40px] rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => onRestoreJSON(jsonText)}
              className="px-4 min-h-[40px] rounded-xl text-xs font-bold bg-sky-600 hover:bg-sky-700 text-white transition"
            >
              Restore From JSON
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
