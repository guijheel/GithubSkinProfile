import type { Metadata } from "next";
import { requireUser } from "@/lib/session";
import { SKIN_TEMPLATES } from "@/lib/skin/templates";
import { TemplateCard } from "@/components/dashboard/template-card";
import { NewSkinButton } from "@/components/dashboard/new-skin-button";

export const metadata: Metadata = { title: "Templates" };

export default async function TemplatesPage() {
  await requireUser();

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.16em] text-accent">
            {SKIN_TEMPLATES.length} templates
          </p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight">Templates</h1>
          <p className="mt-1.5 text-sm text-muted">
            Every template is a starting point — colors, sections and widgets stay fully editable.
          </p>
        </div>
        <NewSkinButton variant="secondary" label="Blank skin" />
      </div>

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {SKIN_TEMPLATES.map((template) => (
          <TemplateCard key={template.id} template={template} />
        ))}
      </div>
    </div>
  );
}
