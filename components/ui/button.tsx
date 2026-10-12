"use client";

import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

/** BethaSpend's button vocabulary, without adding Radix/CVA for a native button. */
export function Button({ className, variant = "default", type = "button", ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "default" | "outline" | "ghost" }) {
  return <button type={type} className={cn(
    "inline-flex min-h-11 items-center justify-center gap-2 whitespace-nowrap rounded-lg px-3.5 text-[13px] font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 sm:min-h-9 [&_svg]:size-4 [&_svg]:shrink-0",
    variant === "default" ? "bg-primary text-primary-foreground hover:bg-primary/90" : variant === "outline" ? "border border-input bg-card hover:bg-accent" : "text-muted-foreground hover:bg-accent hover:text-foreground",
    className,
  )} {...props} />;
}
