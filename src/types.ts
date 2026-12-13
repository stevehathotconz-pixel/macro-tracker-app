export interface MacroGoals {
  kcal: number;
  protein: number;
  fat: number;
  carbs: number;
}

export interface FoodPreset {
  id: string;
  name: string;
  sub?: string;
  kcal: number;
  protein: number;
  fat: number;
  carbs: number;
  tag?: string;
}

export interface LoggedFoodItem {
  uid: string;
  name: string;
  kcal: number;
  protein: number;
  fat: number;
  carbs: number;
}

export type LogsByDate = Record<string, LoggedFoodItem[]>;

export type ToastType = "success" | "info" | "error";

export interface ToastMessage {
  id: string;
  message: string;
  type: ToastType;
}

export type GoalType = "loss" | "maintain" | "muscle";

export interface ConfirmDialogState {
  title: string;
  message: string;
  confirmLabel?: string;
  onConfirm: () => void;
}
