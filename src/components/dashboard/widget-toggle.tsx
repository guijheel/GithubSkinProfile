"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { setWidgetEnabled } from "@/server/actions/skins";

export function WidgetToggle({
  skinId,
  widgetId,
  enabled,
}: {
  skinId: string;
  widgetId: string;
  enabled: boolean;
}) {
  const router = useRouter();
  const [checked, setChecked] = useState(enabled);
  const [pending, setPending] = useState(false);

  async function toggle(next: boolean) {
    setChecked(next);
    setPending(true);
    const response = await setWidgetEnabled(skinId, widgetId, next);
    setPending(false);
    if (!response.ok) {
      setChecked(!next);
      toast.error(response.error);
      return;
    }
    toast.success(next ? "Widget enabled" : "Widget disabled");
    router.refresh();
  }

  return (
    <Switch
      checked={checked}
      onCheckedChange={toggle}
      disabled={pending}
      aria-label={`Toggle widget`}
    />
  );
}
