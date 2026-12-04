"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Unplug } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { disconnectGithub } from "@/server/actions/account";

export function DisconnectButton({ label = "Disconnect GitHub" }: { label?: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function disconnect() {
    if (
      !window.confirm(
        "Disconnect GitHub? Your stored token is deleted immediately and you will be signed out of Skin Studio. Your skins stay saved.",
      )
    ) {
      return;
    }
    setPending(true);
    const response = await disconnectGithub();
    setPending(false);
    if (!response.ok) {
      toast.error(response.error);
      return;
    }
    toast.success("GitHub disconnected");
    router.push("/login");
  }

  return (
    <Button type="button" variant="danger" onClick={disconnect} disabled={pending}>
      {pending ? <Loader2 className="animate-spin" /> : <Unplug />} {label}
    </Button>
  );
}
