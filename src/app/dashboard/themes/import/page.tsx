import type { Metadata } from "next";
import { requireUser } from "@/lib/session";
import { ThemeImporter } from "@/components/themes/theme-importer";

export const metadata: Metadata = { title: "Import theme" };
export const dynamic = "force-dynamic";

export default async function ImportThemePage() {
  await requireUser();
  return <ThemeImporter />;
}
