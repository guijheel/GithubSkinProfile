"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SKIN_TEMPLATES } from "@/lib/skin/templates";
import { createSkin } from "@/server/actions/skins";

export function NewSkinButton({
  variant = "primary",
  size = "md",
  label = "Create new skin",
  defaultTemplate,
}: {
  variant?: "primary" | "secondary" | "outline";
  size?: "sm" | "md" | "lg";
  label?: string;
  defaultTemplate?: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [templateId, setTemplateId] = useState(defaultTemplate ?? "");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    const response = await createSkin({
      name: name.trim() || "Untitled skin",
      templateId: templateId || undefined,
    });
    setPending(false);
    if (!response.ok) {
      setError(response.error);
      return;
    }
    toast.success("Skin created");
    setOpen(false);
    router.push(`/dashboard/editor/${response.data?.id}`);
  }

  return (
    <>
      <Button type="button" variant={variant} size={size} onClick={() => setOpen(true)}>
        <Plus /> {label}
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create a new skin</DialogTitle>
            <DialogDescription>
              Start from a blank canvas or a template. Everything stays editable.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={submit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="skin-name">Skin name</Label>
              <Input
                id="skin-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="My purple portfolio"
                autoFocus
                maxLength={80}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="skin-template">Starting point</Label>
              <select
                id="skin-template"
                value={templateId}
                onChange={(event) => setTemplateId(event.target.value)}
                className="input-base h-10 cursor-pointer"
              >
                <option value="">Blank canvas</option>
                {SKIN_TEMPLATES.map((template) => (
                  <option key={template.id} value={template.id}>
                    {template.name}
                  </option>
                ))}
              </select>
            </div>

            {error && <p className="text-xs text-danger">{error}</p>}

            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={pending}>
                {pending ? <Loader2 className="animate-spin" /> : <Plus />} Create skin
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
