"use client";

import type { ReactNode } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ThemePreview } from "@/components/themes/theme-preview";
import type { ThemeDocument } from "@/lib/themes/schema";

export function ThemePreviewDialog({
  open,
  onOpenChange,
  theme,
  name,
  description,
  footer,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  theme: ThemeDocument;
  name: string;
  description?: string | null;
  footer?: ReactNode;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl p-0">
        <div className="p-6 pb-2">
          <DialogHeader>
            <DialogTitle>{name}</DialogTitle>
            <DialogDescription>
              {description || "Live preview rendered from this theme’s configuration."}
            </DialogDescription>
          </DialogHeader>
        </div>
        <div className="max-h-[68vh] overflow-y-auto px-4 pb-4">
          <ThemePreview theme={theme} />
        </div>
        {footer ? (
          <div className="flex flex-wrap justify-end gap-2 border-t border-border p-4">{footer}</div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
