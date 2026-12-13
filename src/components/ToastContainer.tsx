import React from "react";
import type { ToastMessage } from "../types";

interface ToastContainerProps {
  toasts: ToastMessage[];
}

export const ToastContainer: React.FC<ToastContainerProps> = ({ toasts }) => {
  if (toasts.length === 0) return null;

  const styles = {
    success: "bg-slate-900 dark:bg-emerald-600 text-white border-slate-800 dark:border-emerald-500",
    info: "bg-slate-800 text-white border-slate-700",
    error: "bg-rose-600 text-white border-rose-500",
  };

  return (
    <div
      aria-live="polite"
      className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 pointer-events-none max-w-xs w-full px-4 sm:px-0"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`pointer-events-auto px-4 py-3 rounded-xl shadow-lg border text-xs sm:text-sm font-semibold transition-all duration-200 ${styles[toast.type]}`}
        >
          {toast.message}
        </div>
      ))}
    </div>
  );
};
