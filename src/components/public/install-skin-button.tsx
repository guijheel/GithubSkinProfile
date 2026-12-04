"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Download, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { installSkin } from "@/server/actions/skins";

export function InstallSkinButton({ skinId }: { skinId: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function install() {
    setPending(true);
    const response = await installSkin(skinId);
    setPending(false);
    if (!response.ok) {
      toast.error(response.error);
      return;
    }
    toast.success("Skin installed");
    router.push(`/dashboard/editor/${response.data?.id}`);
  }

  return (
    <Button type="button" size="lg" className="w-full" onClick={install} disabled={pending}>
      {pending ? <Loader2 className="animate-spin" /> : <Download />} Install this skin
    </Button>
  );
}
