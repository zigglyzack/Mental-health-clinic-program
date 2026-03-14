import { useState, useEffect, useCallback } from "react";

type ToastType = "default" | "success" | "error";

interface Toast {
  id: string;
  title: string;
  description?: string;
  type?: ToastType;
}

let toasts: Toast[] = [];
let listeners: Array<(toasts: Toast[]) => void> = [];

const notifyListeners = () => {
  listeners.forEach((listener) => listener(toasts));
};

export const toast = ({
  title,
  description,
  type = "default",
}: Omit<Toast, "id">) => {
  const id = Math.random().toString(36).slice(2, 9);
  toasts = [...toasts, { id, title, description, type }];
  notifyListeners();

  setTimeout(() => {
    toasts = toasts.filter((t) => t.id !== id);
    notifyListeners();
  }, 5000);
};

export function useToast() {
  const [currentToasts, setCurrentToasts] = useState<Toast[]>(toasts);

  useEffect(() => {
    const listener = (newToasts: Toast[]) => setCurrentToasts(newToasts);
    listeners.push(listener);
    return () => {
      listeners = listeners.filter((l) => l !== listener);
    };
  }, []);

  return { toasts: currentToasts };
}
