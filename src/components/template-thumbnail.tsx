import { cn } from "@/lib/utils";
import { techById } from "@/lib/skin/catalog";
import type { SkinTemplate } from "@/lib/skin/templates";

/** Small, CSS-only thumbnail of a template's README look. */
export function TemplateThumbnail({
  template,
  className,
}: {
  template: SkinTemplate;
  className?: string;
}) {
  const { theme, header, techStack } = template.config;
  const isLight = theme.mode === "light";
  const cardBackground = isLight ? "#FFFFFF" : "#0D1117";
  const titleColor = isLight ? "#0F172A" : theme.title;
  const bodyColor = isLight ? "#475569" : theme.text;
  const borderColor = isLight ? "#E2E8F0" : theme.border;
  const gradient = `radial-gradient(120% 120% at 0% 0%, ${theme.accent}38 0%, transparent 55%), radial-gradient(100% 100% at 100% 100%, ${theme.badge}2A 0%, transparent 60%), linear-gradient(135deg, ${theme.background} 0%, ${theme.background} 55%, ${theme.accent}1F 100%)`;
  const techs = techStack
    .map((id) => techById(id))
    .filter((tech): tech is NonNullable<typeof tech> => Boolean(tech))
    .slice(0, 3);
  const hasBanner = header.variant === "banner" || header.variant === "gradient";
  const showAvatar = header.showAvatar !== false && header.variant !== "minimal";

  return (
    <div
      className={cn("relative overflow-hidden p-2.5 sm:p-4", className)}
      style={{ background: gradient }}
      aria-hidden="true"
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.16]"
        style={{
          backgroundImage: `linear-gradient(${theme.text}33 1px, transparent 1px), linear-gradient(90deg, ${theme.text}33 1px, transparent 1px)`,
          backgroundSize: "20px 20px",
          maskImage: "linear-gradient(180deg, black, transparent 72%)",
        }}
      />
      <div
        className="pointer-events-none absolute -right-7 -top-8 size-24 rounded-full blur-2xl"
        style={{ background: `${theme.accent}55` }}
      />

      <div
        className="relative flex h-full min-h-0 flex-col overflow-hidden rounded-xl border shadow-2xl"
        style={{
          borderColor,
          background: cardBackground,
          boxShadow: `0 18px 35px -20px ${theme.background}, 0 0 0 1px ${theme.accent}12`,
        }}
      >
        <div
          className="flex shrink-0 items-center gap-1.5 border-b px-2 py-1.5"
          style={{ borderColor, background: isLight ? "#F8FAFC" : `${theme.background}DD` }}
        >
          <span className="size-1.5 rounded-full" style={{ background: theme.badge }} />
          <span className="size-1.5 rounded-full" style={{ background: theme.accent }} />
          <span className="size-1.5 rounded-full" style={{ background: theme.border }} />
          <span
            className="ml-1 truncate font-mono text-[7px] tracking-wide"
            style={{ color: bodyColor }}
          >
            README.md
          </span>
          <span
            className="ml-auto shrink-0 rounded-full border px-1.5 py-0.5 text-[6px] font-semibold uppercase tracking-wider"
            style={{ color: theme.accent, borderColor: `${theme.accent}44`, background: `${theme.accent}12` }}
          >
            {template.category}
          </span>
        </div>

        {hasBanner ? (
          <div
            className="relative h-5 shrink-0 overflow-hidden"
            style={{
              background: `linear-gradient(90deg, ${theme.accent}, ${theme.badge} 55%, ${theme.accent}99)`,
            }}
          >
            <span className="absolute inset-0 opacity-35" style={{ background: `repeating-linear-gradient(120deg, transparent 0 8px, ${theme.background}55 8px 9px)` }} />
            <span className="absolute left-2 top-1/2 h-px w-1/3 -translate-y-1/2" style={{ background: `${theme.background}99` }} />
          </div>
        ) : (
          <div className="h-px shrink-0" style={{ background: `linear-gradient(90deg, ${theme.accent}, transparent)` }} />
        )}

        <div className="flex min-h-0 flex-1 flex-col gap-2 p-2 sm:p-2.5">
          <div className="flex min-w-0 items-center gap-2">
            {showAvatar ? (
              <span
                className="grid size-7 shrink-0 place-items-center rounded-full border text-[9px] font-bold"
                style={{
                  borderColor: `${theme.accent}66`,
                  background: `linear-gradient(135deg, ${theme.accent}, ${theme.badge})`,
                  color: theme.background,
                }}
              >
                A
              </span>
            ) : (
              <span
                className="grid size-7 shrink-0 place-items-center rounded-md border font-mono text-[9px]"
                style={{ borderColor, color: theme.accent, background: `${theme.accent}10` }}
              >
                &gt;_
              </span>
            )}
            <div className="min-w-0 flex-1">
              <p
                className="truncate text-[10px] font-semibold leading-tight"
                style={{ color: titleColor }}
              >
                Hi, I&apos;m Alex <span style={{ color: theme.accent }}>👋</span>
              </p>
              <p className="truncate text-[7px] leading-tight" style={{ color: bodyColor }}>
                {template.config.identity.headline || "Developer"}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-1">
            {(techs.length > 0 ? techs : [{ id: "dev", label: "TypeScript", color: theme.accent.replace("#", "") }]).map((tech) => (
              <span
                key={tech.id}
                className="inline-flex max-w-full items-center gap-1 rounded-full border px-1.5 py-0.5 text-[6.5px] font-medium"
                style={{
                  borderColor: `${theme.accent}3D`,
                  background: isLight ? `${theme.accent}0F` : `${theme.accent}18`,
                  color: isLight ? "#334155" : bodyColor,
                }}
              >
                <span className="size-1 shrink-0 rounded-full" style={{ background: `#${tech.color}` }} />
                <span className="truncate">{tech.label}</span>
              </span>
            ))}
          </div>

          <div className="grid grid-cols-3 gap-1">
            {[
              { label: "Repos", value: "38" },
              { label: "Stars", value: "1.2k" },
              { label: "Followers", value: "842" },
            ].map((stat, index) => (
              <div
                key={stat.label}
                className="rounded border px-1.5 py-1"
                style={{
                  borderColor,
                  background: index === 0 ? `${theme.accent}0E` : isLight ? "#F8FAFC" : `${theme.background}88`,
                }}
              >
                <p className="truncate text-[5.5px] uppercase tracking-wide" style={{ color: bodyColor }}>
                  {stat.label}
                </p>
                <p className="truncate text-[8px] font-bold leading-tight" style={{ color: index === 0 ? theme.accent : titleColor }}>
                  {stat.value}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-auto space-y-1">
            <span className="block h-1 w-11/12 rounded-full" style={{ background: `${bodyColor}55` }} />
            <span className="block h-1 w-2/3 rounded-full" style={{ background: `${bodyColor}2E` }} />
          </div>
        </div>
      </div>
    </div>
  );
}
