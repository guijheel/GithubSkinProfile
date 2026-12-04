import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-medium transition-all duration-200 disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary:
          "bg-[#6D4AEB] text-white shadow-[0_8px_24px_-12px_rgba(124,92,252,0.9)] hover:bg-[#5E3ED6] active:scale-[0.99]",
        secondary:
          "border border-border bg-[#1C1C21] text-foreground hover:border-[#3F3F46] hover:bg-[#232329]",
        outline:
          "border border-border bg-transparent text-foreground hover:bg-white/[0.04]",
        ghost: "text-muted hover:bg-white/[0.05] hover:text-foreground",
        danger: "bg-danger/10 text-danger border border-danger/30 hover:bg-danger/20",
        success: "bg-success/15 text-success border border-success/30 hover:bg-success/25",
        link: "text-accent underline-offset-4 hover:underline",
      },
      size: {
        sm: "h-8 px-3 text-xs",
        md: "h-10 px-4",
        lg: "h-12 px-6 text-[15px]",
        icon: "h-9 w-9",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />
    );
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };
