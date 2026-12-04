"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, History, Loader2, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Markdown } from "@/components/markdown";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { restoreVersion } from "@/server/actions/deploy";
import { formatDate } from "@/lib/utils";

export function VersionRow({
  id,
  skinName,
  skinId,
  version,
  createdAt,
  message,
  content,
}: {
  id: string;
  skinName: string;
  skinId: string;
  version: number;
  createdAt: string;
  message: string | null;
  content: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);

  async function restore() {
    if (
      !window.confirm(
        "Restore this version? The skin configuration will be updated. Nothing is published to GitHub until you apply it.",
      )
    ) {
      return;
    }
    setPending(true);
    const response = await restoreVersion(id);
    setPending(false);
    if (!response.ok) {
      toast.error(response.error);
      return;
    }
    toast.success("Version restored to the skin");
    router.refresh();
  }

  return (
    <li className="py-3">
      <div className="flex flex-wrap items-center gap-3">
        <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-white/[0.04] text-muted">
          <History className="size-3.5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm">
            <span className="font-medium">{skinName}</span>{" "}
            <span className="text-muted">v{version}</span>
          </p>
          <p className="truncate text-[11px] text-muted">
            {message ?? "Snapshot"} · {formatDate(createdAt)}
          </p>
        </div>
        <Badge>{content ? `${content.split("\n").length} lines` : "empty"}</Badge>
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-[11px] text-muted hover:text-foreground"
          aria-expanded={open}
        >
          View <ChevronDown className={`size-3 transition ${open ? "rotate-180" : ""}`} />
        </button>
        <Button type="button" size="sm" variant="secondary" onClick={restore} disabled={pending}>
          {pending ? <Loader2 className="animate-spin" /> : <RotateCcw />} Restore
        </Button>
      </div>
      {open && (
        <div className="mt-3 rounded-lg border border-border bg-[#0D1117] p-4">
          {content ? (
            <Markdown content={content} />
          ) : (
            <p className="text-xs text-muted">This snapshot was empty (first deployment).</p>
          )}
          <Button asChild size="sm" variant="ghost" className="mt-3">
            <a href={`/dashboard/editor/${skinId}`}>Open skin editor</a>
          </Button>
        </div>
      )}
    </li>
  );
}
