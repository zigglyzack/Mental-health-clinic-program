import * as React from "react"
import { cn } from "@/lib/utils"

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "default" | "secondary" | "outline" | "destructive" | "success" | "warning";
}

export function Badge({ className, variant = "default", ...props }: BadgeProps) {
  return (
    <div
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
        {
          "bg-primary text-primary-foreground": variant === "default",
          "bg-secondary text-secondary-foreground": variant === "secondary",
          "text-foreground border border-input": variant === "outline",
          "bg-destructive/10 text-destructive border-transparent": variant === "destructive",
          "bg-emerald-100 text-emerald-800 border-transparent": variant === "success",
          "bg-amber-100 text-amber-800 border-transparent": variant === "warning",
        },
        className
      )}
      {...props}
    />
  )
}
