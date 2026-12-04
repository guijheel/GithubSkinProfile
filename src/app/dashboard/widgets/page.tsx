import type { Metadata } from "next";
import Link from "next/link";
import { Activity, BarChart3, Boxes, Eye, Flame, Share2, Trophy } from "lucide-react";
import { Github } from "@/components/icons/github-icon";
import { getActiveSkin } from "@/lib/queries";
import { requireUser } from "@/lib/session";
import { WIDGET_CATALOG, TECH_CATALOG } from "@/lib/skin/catalog";
import { WidgetToggle } from "@/components/dashboard/widget-toggle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = { title: "Widgets Library" };
export const dynamic = "force-dynamic";

const ICONS = {
  stats: BarChart3,
  languages: Github,
  streak: Flame,
  trophies: Trophy,
  activity: Activity,
  visitors: Eye,
  socialBadges: Share2,
} as const;

export default async function WidgetsPage() {
  const user = await requireUser();
  const activeSkin = await getActiveSkin(user.id);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.16em] text-accent">Library</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight">Widgets Library</h1>
          <p className="mt-1.5 text-sm text-muted">
            Toggle widgets on your active skin. Every widget renders from a real public service.
          </p>
        </div>
        {activeSkin ? (
          <Button asChild variant="secondary">
            <Link href={`/dashboard/editor/${activeSkin.id}`}>Open skin editor</Link>
          </Button>
        ) : (
          <Button asChild variant="secondary">
            <Link href="/dashboard/skins">Create a skin</Link>
          </Button>
        )}
      </div>

      {!activeSkin && (
        <div className="rounded-xl border border-[#F59E0B]/30 bg-[#F59E0B]/10 p-4 text-xs text-[#FCD34D]">
          You have no active skin. Create one to enable widgets.
        </div>
      )}

      {activeSkin && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-card px-4 py-3">
          <span className="text-xs text-muted">Configuring:</span>
          <span className="text-sm font-medium">{activeSkin.name}</span>
          <Badge variant="success">Active</Badge>
          <span className="ml-auto text-[11px] text-[#7A7A85]">
            Changes save instantly to this skin
          </span>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {WIDGET_CATALOG.map((widget) => {
          const Icon = ICONS[widget.id];
          const enabled = activeSkin
            ? Boolean(
                (activeSkin.config.widgets as Record<string, { enabled?: boolean }>)[widget.id]
                  ?.enabled,
              )
            : false;
          return (
            <Card key={widget.id} className={enabled ? "border-accent/30" : undefined}>
              <CardHeader className="flex-row items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-white/[0.04] text-accent">
                    <Icon className="size-4" />
                  </span>
                  <div>
                    <CardTitle className="text-sm">{widget.name}</CardTitle>
                    <p className="mt-1 text-[11px] text-[#7A7A85]">{widget.source}</p>
                  </div>
                </div>
                {activeSkin ? (
                  <WidgetToggle
                    skinId={activeSkin.id}
                    widgetId={widget.id}
                    enabled={enabled}
                  />
                ) : (
                  <Badge>{enabled ? "On" : "Off"}</Badge>
                )}
              </CardHeader>
              <CardContent>
                <p className="text-xs leading-relaxed text-muted">{widget.description}</p>
                <div className="mt-3 flex items-center justify-between text-[11px]">
                  <Badge variant={enabled ? "success" : "default"}>
                    {enabled ? "Enabled" : "Disabled"}
                  </Badge>
                  {activeSkin ? (
                    <Link
                      href={`/dashboard/editor/${activeSkin.id}`}
                      className="text-muted hover:text-foreground"
                    >
                      Customize →
                    </Link>
                  ) : null}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-sm">
            <Boxes className="size-4 text-accent" /> Technology badges
          </CardTitle>
          <p className="text-xs text-muted">
            Select your stack in the editor — {TECH_CATALOG.length} technologies available.
          </p>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-1.5">
            {TECH_CATALOG.map((tech) => (
              <span
                key={tech.id}
                className="rounded-full border border-border px-2.5 py-1 text-[11px] text-muted"
              >
                {tech.label}
              </span>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
