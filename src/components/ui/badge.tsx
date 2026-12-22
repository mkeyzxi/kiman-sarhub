import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 dark:focus:ring-offset-slate-900",
  {
    variants: {
      variant: {
        default: "border-transparent bg-primary-light text-primary dark:bg-slate-800 dark:text-orange-400",
        primary: "border-transparent bg-primary text-white dark:bg-orange-600",
        success: "border-transparent bg-emerald-50 text-emerald-700 dark:bg-slate-800 dark:text-emerald-400",
        warning: "border-transparent bg-amber-50 text-amber-800 dark:bg-slate-800 dark:text-amber-400",
        danger: "border-transparent bg-rose-100 text-rose-700 dark:bg-slate-800 dark:text-rose-400",
        outline: "border-slate-200 text-slate-700 dark:border-slate-600 dark:text-slate-300",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
