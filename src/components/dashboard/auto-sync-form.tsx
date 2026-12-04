"use client";

import { useState } from "react";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { updateSettings } from "@/server/actions/account";

export function AutoSyncForm({ initial }: { initial: boolean }) {
  const [enabled, setEnabled] = useState(initial);
  const [pending, setPending] = useState(false);
  const dirty = enabled !== initial;

  async function save() {
    setPending(true);
    const response = await updateSettings({ autoSync: enabled });
    setPending(false);
    if (!response.ok) {
      toast.error(response.error);
      return;
    }
    toast.success("Settings saved");
  }

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-4 rounded-xl border border-border bg-white/[0.015] p-4">
        <div>
          <p className="text-sm font-medium">One-click sync prompt</p>
          <p className="mt-1 max-w-md text-xs leading-relaxed text-muted">
            Highlight “Apply to GitHub” after every save in the editor. Publishing always requires
            reviewing the diff and confirming — nothing is ever pushed silently.
          </p>
        </div>
        <Switch checked={enabled} onCheckedChange={setEnabled} aria-label="One-click sync prompt" />
      </div>
      <Button type="button" onClick={save} disabled={!dirty || pending}>
        {pending ? <Loader2 className="animate-spin" /> : <Save />} Save preferences
      </Button>
    </div>
  );
}
