import * as React from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
}

export function Modal({ isOpen, onClose, title, description, children, className }: ModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black/40 backdrop-blur-sm animate-in fade-in duration-200"
        onClick={onClose}
      />
      
      {/* Dialog */}
      <div className={cn(
        "relative z-50 w-full max-w-lg bg-background rounded-3xl shadow-2xl p-6 md:p-8 animate-in zoom-in-95 fade-in duration-200 m-4 max-h-[90vh] flex flex-col",
        className
      )}>
        <button 
          onClick={onClose}
          className="absolute right-6 top-6 text-muted-foreground hover:text-foreground transition-colors bg-secondary/50 hover:bg-secondary p-2 rounded-full"
        >
          <X className="w-5 h-5" />
        </button>
        
        <div className="mb-6 pr-8">
          <h2 className="text-2xl font-bold font-display text-foreground">{title}</h2>
          {description && <p className="text-muted-foreground mt-1">{description}</p>}
        </div>
        
        <div className="overflow-y-auto pr-2 -mr-2 flex-1">
          {children}
        </div>
      </div>
    </div>
  );
}
