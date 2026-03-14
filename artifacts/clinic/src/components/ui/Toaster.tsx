import { useToast } from "@/hooks/use-toast";
import { X, CheckCircle2, AlertCircle, Info } from "lucide-react";
import { cn } from "@/lib/utils";

export function Toaster() {
  const { toasts } = useToast();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 w-full max-w-sm">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={cn(
            "p-4 rounded-xl shadow-lg border animate-in slide-in-from-right-full fade-in flex items-start gap-3 transition-all duration-300",
            toast.type === "error"
              ? "bg-destructive text-destructive-foreground border-destructive/20"
              : toast.type === "success"
              ? "bg-emerald-50 text-emerald-900 border-emerald-200"
              : "bg-white text-foreground border-border"
          )}
        >
          {toast.type === "error" && <AlertCircle className="w-5 h-5 mt-0.5 shrink-0" />}
          {toast.type === "success" && <CheckCircle2 className="w-5 h-5 mt-0.5 shrink-0 text-emerald-600" />}
          {toast.type === "default" && <Info className="w-5 h-5 mt-0.5 shrink-0 text-primary" />}
          
          <div className="flex-1">
            <h4 className="font-semibold text-sm">{toast.title}</h4>
            {toast.description && (
              <p className="text-sm opacity-90 mt-1">{toast.description}</p>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
