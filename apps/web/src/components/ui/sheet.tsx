"use client";

import { type ReactNode, type HTMLAttributes } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

interface SheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: ReactNode;
}

function Sheet({ open, onOpenChange, children }: SheetProps) {
  return (
    <>
      {open && (
        <div className="fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => onOpenChange(false)}
          />
          {children}
        </div>
      )}
    </>
  );
}

interface SheetContentProps extends HTMLAttributes<HTMLDivElement> {
  side?: "left" | "right";
  onClose?: () => void;
}

function SheetContent({
  side = "left",
  onClose,
  children,
  className,
  ...props
}: SheetContentProps) {
  return (
    <div
      className={cn(
        "relative z-50 flex flex-col bg-white shadow-xl w-72 h-full",
        side === "right" && "ml-auto",
        className
      )}
      {...props}
    >
      {onClose && (
        <button
          onClick={onClose}
          className="absolute right-4 top-4 text-gray-400 hover:text-gray-600"
          aria-label="Close"
        >
          <X className="h-5 w-5" />
        </button>
      )}
      {children}
    </div>
  );
}

function SheetHeader({ children, className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn("p-4 border-b", className)} {...props}>
      {children}
    </div>
  );
}

function SheetTitle({ children, className, ...props }: HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h2 className={cn("text-lg font-semibold", className)} {...props}>
      {children}
    </h2>
  );
}

export { Sheet, SheetContent, SheetHeader, SheetTitle };
