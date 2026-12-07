import { Users, Star, GitFork } from "lucide-react";
import { Markdown } from "@/components/markdown";
import { renderReadme } from "@/lib/skin/render";
import { themePreviewConfig, themePreviewProfile } from "@/lib/themes/convert";
import { isLightTheme, type ThemeDocument } from "@/lib/themes/schema";
import { buildPreviewCss, resolveAnimations } from "@/lib/themes/animations";
import { cn } from "@/lib/utils";

export function ThemePreview({
  theme,
  className,
  compact = false,
}: {
  theme: ThemeDocument;
  className?: string;
  compact?: boolean;
}) {
  const profile = themePreviewProfile();
  const baseConfig = themePreviewConfig(theme);
  const readme = renderReadme(
    { ...baseConfig, header: { ...baseConfig.header, variant: "minimal", typingLines: [] } },
    profile,
  );

  const light = isLightTheme(theme);
  const animations = resolveAnimations(theme);
  const previewCss = buildPreviewCss(animations);
  const { colors, components, typography, banner, widgets } = theme;
  const shade = (opacity: number) =>
    `${colors.text}${Math.round(opacity * 255)
      .toString(16)
      .padStart(2, "0")}`;

  const style = {
    "--th-text": colors.text,
    "--th-muted": colors.muted,
    "--th-border": colors.border,
    "--th-link": colors.link,
    "--th-surface": colors.surface,
    "--th-card": colors.card,
    "--th-primary": colors.primary,
    "--th-accent": colors.accent,
    "--th-background": colors.background,
    "--th-secondary": colors.secondary,
    background: colors.background,
    borderColor: colors.border,
    borderRadius: components.borderRadius,
    color: colors.text,
    fontFamily: typography.fontFamily,
    boxShadow: components.shadows ? `0 30px 80px -40px ${colors.primary}66` : "none",
  } as React.CSSProperties;

  const cardStyle = {
    background: components.cards === "glass" ? `${colors.card}D9` : colors.card,
    borderColor: colors.border,
    borderRadius: components.borderRadius,
    borderWidth: components.borders ? components.borderWidth : 0,
    boxShadow: components.shadows && components.cards === "elevated" ? `0 16px 40px -28px ${colors.primary}` : "none",
    backdropFilter: components.cards === "glass" ? "blur(14px)" : undefined,
  } as React.CSSProperties;

  return (
    <div
      className={cn("theme-scope gss-preview relative overflow-hidden border", className)}
      style={style}
      aria-label={`Preview of the ${theme.name} theme`}
    >
      {previewCss ? <style>{previewCss}</style> : null}
      <div className="gss-preview-bg" aria-hidden="true" />
      <div className="gss-preview-fx" aria-hidden="true" />
      <div className="relative z-[1] gss-preview-enter">
      <div
        className="flex items-center gap-2 border-b px-3 py-2"
        style={{
          borderColor: colors.border,
          background: colors.surface,
        }}
      >
        <div className="flex gap-1">
          <span className="size-2 rounded-full" style={{ background: colors.secondary }} />
          <span className="size-2 rounded-full" style={{ background: colors.accent }} />
          <span className="size-2 rounded-full" style={{ background: colors.primary }} />
        </div>
        <span
          className="mx-auto hidden max-w-[240px] flex-1 truncate rounded px-2 py-0.5 text-center text-[10px] sm:block"
          style={{ background: colors.background, color: colors.muted }}
        >
          github.com/{profile.username}
        </span>
      </div>

      {/* Banner */}
      {banner.variant !== "minimal" && (
        <div
          className="relative flex items-center justify-center overflow-hidden"
          style={{
            height: compact ? 54 : 84,
            background:
              banner.variant === "image" && banner.imageUrl
                ? `linear-gradient(${colors.background}CC, ${colors.background}CC), url(${banner.imageUrl}) center/cover`
                : components.gradients
                  ? `linear-gradient(115deg, ${colors.gradientFrom}, ${colors.gradientTo})`
                  : colors.primary,
          }}
        >
          {banner.variant === "typing" ? (
            <p className="font-mono text-[11px]" style={{ color: colors.text }}>
              {theme.description || theme.name}
              <span style={{ color: colors.text }}>▌</span>
            </p>
          ) : (
            <p
              className="px-4 text-center text-sm sm:text-base"
              style={{
                color: colors.buttonText,
                fontWeight: typography.headingWeight,
                letterSpacing: `${typography.letterSpacing}px`,
              }}
            >
              {theme.name}
            </p>
          )}
        </div>
      )}

      <div className={cn("p-4 sm:p-5", compact && "p-3 sm:p-4")}>
        <div className="flex items-start gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element -- remote README/avatar images have no intrinsic size and must not go through the image optimizer */}
          <img
            src={profile.avatar}
            alt=""
            width={compact ? 44 : 60}
            height={compact ? 44 : 60}
            className="rounded-full border"
            style={{ borderColor: colors.border, background: colors.surface }}
          />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold sm:text-base" style={{ color: colors.text }}>
              {profile.name}{" "}
              <span className="font-light" style={{ color: colors.muted }}>
                @{profile.username}
              </span>
            </p>
            <p className="mt-0.5 text-[11px] leading-relaxed" style={{ color: colors.muted }}>
              {profile.bio}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-3 text-[10px]" style={{ color: colors.muted }}>
              <span className="flex items-center gap-1">
                <Users className="size-3" /> 1.2k followers · 86 following
              </span>
              <span className="flex items-center gap-1">
                <Star className="size-3" /> 38 repos
              </span>
              <span className="flex items-center gap-1">
                <GitFork className="size-3" /> 142 forks
              </span>
            </div>
          </div>
        </div>

        <div
          className="mt-3 flex gap-4 border-b pb-2 text-[11px]"
          style={{ borderColor: colors.border, color: colors.muted }}
        >
          <span
            className="relative pb-2 font-semibold"
            style={{ color: colors.text, boxShadow: `inset 0 -2px 0 ${colors.primary}` }}
          >
            Overview
          </span>
          <span>Repositories</span>
          <span className="hidden sm:inline">Projects</span>
        </div>

        {(widgets.stats || widgets.languages || widgets.streak || widgets.visitors) && (
          <div className={cn("mt-3 grid gap-2", compact ? "grid-cols-2" : "grid-cols-2 sm:grid-cols-3")}>
            {widgets.stats && (
              <div className="border p-2.5" style={cardStyle}>
                <p className="text-[8px] uppercase tracking-wider" style={{ color: colors.muted }}>
                  GitHub stats
                </p>
                <div className="mt-1 grid grid-cols-2 gap-1 text-[9px]">
                  {[
                    ["Stars", "1.2k"],
                    ["Commits", "3.4k"],
                    ["PRs", "218"],
                    ["Issues", "42"],
                  ].map(([label, value]) => (
                    <span key={label} style={{ color: colors.muted }}>
                      {label}{" "}
                      <strong style={{ color: colors.accent }}>{value}</strong>
                    </span>
                  ))}
                </div>
              </div>
            )}
            {widgets.languages && (
              <div className="border p-2.5" style={cardStyle}>
                <p className="text-[8px] uppercase tracking-wider" style={{ color: colors.muted }}>
                  Top languages
                </p>
                <div className="mt-1.5 space-y-1">
                  {[
                    ["TypeScript", 62],
                    ["Go", 24],
                    ["Rust", 14],
                  ].map(([label, value]) => (
                    <div key={label as string} className="flex items-center gap-1.5">
                      <span className="w-12 truncate text-[8px]" style={{ color: colors.muted }}>
                        {label}
                      </span>
                      <span
                        className="h-1 flex-1 overflow-hidden rounded-full"
                        style={{ background: shade(0.12) }}
                      >
                        <span
                          className="block h-full rounded-full"
                          style={{ width: `${value}%`, background: colors.primary }}
                        />
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {widgets.streak && (
              <div className="border p-2.5" style={cardStyle}>
                <p className="text-[8px] uppercase tracking-wider" style={{ color: colors.muted }}>
                  Streak
                </p>
                <div className="mt-1.5 grid grid-cols-10 gap-[3px]">
                  {Array.from({ length: 30 }).map((_, index) => (
                    <span
                      key={index}
                      className="aspect-square rounded-[2px]"
                      style={{
                        background:
                          index % 7 === 3
                            ? shade(0.08)
                            : `${colors.accent}${Math.round((0.25 + (index % 5) * 0.12) * 255)
                                .toString(16)
                                .padStart(2, "0")}`,
                      }}
                    />
                  ))}
                </div>
              </div>
            )}
            {widgets.visitors && (
              <div
                className="flex items-center justify-center gap-1.5 border px-2 py-2 text-[9px]"
                style={{ ...cardStyle, color: colors.muted }}
              >
                <span
                  className="size-1.5 rounded-full"
                  style={{ background: colors.primary }}
                />
                12,480 profile views
              </div>
            )}
          </div>
        )}

        <div className="mt-3 border" style={cardStyle}>
          <div
            className="flex items-center justify-between border-b px-3 py-1.5 text-[9px]"
            style={{ borderColor: colors.border, background: colors.surface, color: colors.muted }}
          >
            <span className="font-semibold" style={{ color: colors.text }}>
              {profile.username} / README.md
            </span>
            <span>{light ? "Preview" : "Preview"}</span>
          </div>
          <div className={cn("px-3 py-3", compact && "max-h-[320px] overflow-hidden")}>
            <Markdown content={readme} />
          </div>
        </div>
      </div>
      </div>
    </div>
  );
}

export function ThemeCompare({
  left,
  right,
  leftLabel = "Current",
  rightLabel = "Compare with",
}: {
  left: ThemeDocument;
  right: ThemeDocument;
  leftLabel?: string;
  rightLabel?: string;
}) {
  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <div className="min-w-0">
        <p className="mb-2 text-[11px] uppercase tracking-wider text-muted">{leftLabel}</p>
        <ThemePreview theme={left} compact />
      </div>
      <div className="min-w-0">
        <p className="mb-2 text-[11px] uppercase tracking-wider text-muted">{rightLabel}</p>
        <ThemePreview theme={right} compact />
      </div>
    </div>
  );
}
