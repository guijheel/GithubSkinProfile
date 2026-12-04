import { cn } from "@/lib/utils";
import type { ThemeDocument } from "@/lib/themes/schema";

const STARS = [
  [6, 18], [14, 38], [22, 12], [29, 52], [36, 26], [43, 66], [51, 16],
  [58, 42], [64, 71], [72, 24], [79, 55], [86, 17], [91, 44], [96, 68],
] as const;

function CyberCityScene({ theme }: { theme: ThemeDocument }) {
  const { colors } = theme;
  const towers = [34, 55, 42, 70, 48, 84, 58, 38, 64, 46, 76, 51];

  return (
    <div className="absolute inset-0">
      <div
        className="absolute inset-0"
        style={{
          background: `linear-gradient(180deg, ${colors.surface} 0%, ${colors.background} 62%, ${colors.primary}22 100%)`,
        }}
      />
      <div
        className="absolute right-[13%] top-[16%] size-9 rounded-full blur-[1px]"
        style={{ background: `radial-gradient(circle, ${colors.accent}, ${colors.secondary}77 55%, transparent 72%)` }}
      />
      <div
        className="absolute inset-x-0 top-0 h-[48%] opacity-40"
        style={{ background: `linear-gradient(180deg, ${colors.secondary}33, transparent)` }}
      />
      <div className="absolute inset-x-3 bottom-[28%] flex h-[46%] items-end gap-[3px]">
        {towers.map((height, index) => (
          <span
            key={index}
            className="min-w-0 flex-1 rounded-t-[2px]"
            style={{
              height: `${height}%`,
              background: `linear-gradient(180deg, ${index % 3 === 0 ? colors.primary : colors.surface}, ${colors.card})`,
              borderTop: `1px solid ${index % 2 === 0 ? colors.secondary : colors.primary}`,
              boxShadow: index % 3 === 0 ? `0 0 10px ${colors.primary}55` : "none",
            }}
          />
        ))}
      </div>
      <div
        className="absolute inset-x-0 bottom-0 h-[34%] opacity-80"
        style={{
          backgroundImage: `linear-gradient(${colors.secondary}55 1px, transparent 1px), linear-gradient(90deg, ${colors.secondary}55 1px, transparent 1px)`,
          backgroundSize: "16px 12px",
          transform: "perspective(90px) rotateX(52deg)",
          transformOrigin: "bottom",
        }}
      />
      <div
        className="absolute inset-x-0 bottom-[30%] h-px"
        style={{ background: `linear-gradient(90deg, transparent, ${colors.accent}, transparent)` }}
      />
    </div>
  );
}

function OrbitScene({ theme }: { theme: ThemeDocument }) {
  const { colors } = theme;

  return (
    <div className="absolute inset-0">
      <div
        className="absolute inset-0"
        style={{ background: `radial-gradient(circle at 62% 42%, ${colors.secondary}24 0%, ${colors.background} 52%, #03040A 100%)` }}
      />
      {STARS.map(([left, top], index) => (
        <span
          key={index}
          className="absolute rounded-full"
          style={{
            left: `${left}%`,
            top: `${top}%`,
            width: index % 4 === 0 ? 2 : 1,
            height: index % 4 === 0 ? 2 : 1,
            background: index % 3 === 0 ? colors.accent : "#FFFFFF",
            opacity: 0.4 + (index % 5) * 0.1,
          }}
        />
      ))}
      <div className="absolute left-[55%] top-[43%] size-16 -translate-x-1/2 -translate-y-1/2">
        <div
          className="absolute inset-0 rounded-full"
          style={{
            background: `radial-gradient(circle at 32% 28%, ${colors.accent} 0%, ${colors.primary} 45%, ${colors.secondary} 100%)`,
            boxShadow: `0 0 26px ${colors.primary}55`,
          }}
        />
        <div
          className="absolute -inset-[18%] rounded-full border"
          style={{ borderColor: `${colors.accent}66`, transform: "rotate(-24deg) scaleY(0.38)" }}
        />
        <div
          className="absolute -inset-[38%] rounded-full border"
          style={{ borderColor: `${colors.secondary}55`, transform: "rotate(30deg) scaleY(0.32)" }}
        />
      </div>
      <span
        className="absolute left-[19%] top-[26%] size-2 rounded-full"
        style={{ background: colors.accent, boxShadow: `0 0 8px ${colors.accent}` }}
      />
      <span
        className="absolute right-[15%] bottom-[19%] size-1.5 rounded-full"
        style={{ background: colors.secondary }}
      />
    </div>
  );
}

function GlassDepthScene({ theme }: { theme: ThemeDocument }) {
  const { colors } = theme;

  return (
    <div className="absolute inset-0">
      <div
        className="absolute inset-0"
        style={{ background: `linear-gradient(135deg, ${colors.background}, ${colors.surface} 52%, ${colors.secondary}33)` }}
      />
      <span
        className="absolute -left-4 top-2 size-20 rounded-full blur-2xl"
        style={{ background: `${colors.primary}77` }}
      />
      <span
        className="absolute bottom-0 right-0 size-24 rounded-full blur-2xl"
        style={{ background: `${colors.secondary}66` }}
      />
      {[
        { left: "12%", top: "28%", rotate: "-9deg", width: "36%", height: "44%", z: 1 },
        { left: "37%", top: "18%", rotate: "5deg", width: "42%", height: "58%", z: 2 },
        { left: "67%", top: "37%", rotate: "12deg", width: "29%", height: "35%", z: 3 },
      ].map((card, index) => (
        <div
          key={index}
          className="absolute flex flex-col justify-between border p-1.5 backdrop-blur-sm"
          style={{
            left: card.left,
            top: card.top,
            width: card.width,
            height: card.height,
            zIndex: card.z,
            transform: `rotate(${card.rotate})`,
            borderRadius: Math.min(theme.components.borderRadius, 12),
            borderColor: `${colors.text}2E`,
            background: `linear-gradient(145deg, ${colors.card}AA, ${colors.card}55)`,
            boxShadow: `0 12px 24px -12px ${colors.background}, inset 0 1px 0 ${colors.text}33`,
          }}
        >
          <span
            className="block h-1 w-1/2 rounded-full"
            style={{ background: index === 1 ? colors.accent : colors.primary }}
          />
          <div className="space-y-1">
            <span className="block h-px w-full" style={{ background: `${colors.text}33` }} />
            <span className="block h-px w-2/3" style={{ background: `${colors.text}22` }} />
          </div>
        </div>
      ))}
    </div>
  );
}

function ChromeScene({ theme }: { theme: ThemeDocument }) {
  const { colors } = theme;
  const metal = `conic-gradient(from 210deg, ${colors.text}, ${colors.primary} 18%, ${colors.surface} 32%, ${colors.secondary} 52%, ${colors.text} 68%, ${colors.border} 84%, ${colors.text})`;

  return (
    <div className="absolute inset-0">
      <div
        className="absolute inset-0"
        style={{ background: `linear-gradient(120deg, ${colors.background}, ${colors.surface} 48%, ${colors.card})` }}
      />
      <div
        className="absolute -right-7 -top-8 size-32 rounded-full opacity-90 blur-[1px]"
        style={{ background: metal, boxShadow: `inset 0 0 20px ${colors.background}99` }}
      />
      <div
        className="absolute right-[19%] top-[24%] size-16 rounded-full"
        style={{
          background: `radial-gradient(circle at 35% 30%, ${colors.text}, ${colors.primary} 35%, ${colors.background} 72%)`,
          boxShadow: `0 0 18px ${colors.primary}44`,
        }}
      />
      <div
        className="absolute bottom-[13%] left-[8%] h-9 w-[68%] rounded-full border"
        style={{
          borderColor: `${colors.text}44`,
          background: `linear-gradient(180deg, ${colors.text}CC, ${colors.primary} 32%, ${colors.surface} 58%, ${colors.secondary}AA)`,
          transform: "rotate(-7deg)",
          boxShadow: `0 10px 18px -10px ${colors.background}`,
        }}
      />
      <div
        className="absolute inset-x-0 bottom-0 h-px"
        style={{ background: `linear-gradient(90deg, transparent, ${colors.accent}, transparent)` }}
      />
    </div>
  );
}

function IslandScene({ theme }: { theme: ThemeDocument }) {
  const { colors } = theme;

  return (
    <div className="absolute inset-0">
      <div
        className="absolute inset-0"
        style={{ background: `linear-gradient(180deg, ${colors.surface} 0%, ${colors.background} 44%, ${colors.secondary}66 100%)` }}
      />
      <span
        className="absolute right-[14%] top-[13%] size-8 rounded-full"
        style={{ background: colors.accent, boxShadow: `0 0 24px ${colors.accent}66` }}
      />
      <span
        className="absolute left-[33%] top-[17%] h-2 w-10 rounded-full opacity-40"
        style={{ background: colors.text }}
      />
      <span
        className="absolute right-[35%] top-[27%] h-1.5 w-7 rounded-full opacity-25"
        style={{ background: colors.text }}
      />
      <div
        className="absolute bottom-[32%] left-1/2 h-8 w-[48%] -translate-x-1/2 rounded-[50%]"
        style={{
          background: `radial-gradient(ellipse at 50% 20%, ${colors.primary} 0%, ${colors.primary} 38%, ${colors.card} 72%)`,
          boxShadow: `0 8px 18px -6px ${colors.background}`,
        }}
      />
      {[35, 48, 61].map((left, index) => (
        <span
          key={left}
          className="absolute bottom-[38%] w-px"
          style={{
            left: `${left}%`,
            height: 12 + index * 3,
            background: colors.secondary,
            transform: `rotate(${index === 1 ? 8 : -6}deg)`,
            transformOrigin: "bottom",
          }}
        >
          <span
            className="absolute -left-1.5 top-0 size-3 rounded-full"
            style={{ background: colors.primary, opacity: 0.85 }}
          />
        </span>
      ))}
      <div
        className="absolute inset-x-0 bottom-0 h-[34%]"
        style={{
          background: `repeating-linear-gradient(180deg, ${colors.secondary}33 0px, ${colors.secondary}33 1px, transparent 1px, transparent 7px)`,
        }}
      />
    </div>
  );
}

function ThreeDScene({ theme }: { theme: ThemeDocument }) {
  switch (theme.layout.composition) {
    case "cyber-city":
      return <CyberCityScene theme={theme} />;
    case "orbit":
      return <OrbitScene theme={theme} />;
    case "glass-depth":
      return <GlassDepthScene theme={theme} />;
    case "chrome":
      return <ChromeScene theme={theme} />;
    case "island":
      return <IslandScene theme={theme} />;
    default:
      return null;
  }
}

const THREE_D_COMPOSITIONS = new Set(["cyber-city", "orbit", "glass-depth", "chrome", "island"]);

/**
 * Compact CSS-only preview used in theme cards. The composition changes the
 * arrangement, so a bento theme does not look like a terminal theme even at
 * thumbnail size. The five 3D universes each get their own CSS scene.
 */
export function ThemeThumbnail({
  theme,
  className,
}: {
  theme: ThemeDocument;
  className?: string;
}) {
  const { colors, components, typography, layout } = theme;
  const composition = layout.composition;
  const isThreeD = THREE_D_COMPOSITIONS.has(composition);
  const gradient = components.gradients
    ? `radial-gradient(120% 120% at 0% 0%, ${colors.primary}55, transparent 60%), linear-gradient(135deg, ${colors.background}, ${colors.surface} 55%, ${colors.secondary}33)`
    : `linear-gradient(135deg, ${colors.background}, ${colors.surface})`;

  const cardStyle = {
    borderColor: colors.border,
    borderWidth: components.borders ? components.borderWidth : 0,
    borderRadius: components.borderRadius,
    background: components.cards === "glass" ? `${colors.card}CC` : colors.card,
    boxShadow: components.shadows ? `0 18px 40px -24px ${colors.primary}` : "none",
  } as React.CSSProperties;

  const bar = (
    <div
      className="h-5 rounded"
      style={{
        background: components.gradients
          ? `linear-gradient(90deg, ${colors.gradientFrom}, ${colors.gradientTo})`
          : colors.primary,
        opacity: 0.85,
        borderRadius: Math.min(components.borderRadius, 8),
      }}
    />
  );

  const identity = (
    <div className="flex items-center gap-2">
      <span
        className="size-5 shrink-0 rounded-full"
        style={{ background: `linear-gradient(135deg, ${colors.accent}, ${colors.primary})` }}
      />
      <div className="min-w-0 flex-1">
        <p
          className="truncate text-[10px] font-semibold"
          style={{ color: colors.text, fontWeight: typography.headingWeight }}
        >
          {theme.name}
        </p>
        <p className="truncate text-[8px]" style={{ color: colors.muted }}>
          @octocat
        </p>
      </div>
    </div>
  );

  const paletteRow = (
    <div className="mt-2 flex gap-1">
      {[colors.primary, colors.secondary, colors.accent].map((color, index) => (
        <span
          key={`${color}-${index}`}
          className="h-2.5 flex-1 rounded-sm"
          style={{ background: color, borderRadius: Math.min(components.borderRadius, 6) }}
        />
      ))}
    </div>
  );

  return (
    <div
      className={cn("group relative overflow-hidden p-4", isThreeD && "p-0", className)}
      style={{ background: gradient, fontFamily: typography.fontFamily }}
      aria-hidden="true"
    >
      {isThreeD ? (
        <ThreeDScene theme={theme} />
      ) : composition === "terminal" ? (
        <div
          className="h-full rounded-lg border p-3 font-mono"
          style={{ ...cardStyle, borderRadius: Math.min(components.borderRadius, 10) }}
        >
          <div className="mb-2 flex gap-1">
            <span className="size-1.5 rounded-full" style={{ background: colors.secondary }} />
            <span className="size-1.5 rounded-full" style={{ background: colors.accent }} />
            <span className="size-1.5 rounded-full" style={{ background: colors.primary }} />
          </div>
          <p className="text-[9px]" style={{ color: colors.accent }}>
            $ whoami
          </p>
          <p className="truncate text-[10px]" style={{ color: colors.text }}>
            {theme.name}
          </p>
          <p className="my-2 h-1 w-3/4 rounded" style={{ background: colors.border }} />
          <p className="truncate text-[8px]" style={{ color: colors.muted }}>
            █ 42 repos · 1.2k followers
          </p>
          {paletteRow}
        </div>
      ) : composition === "bento" ? (
        <div className="grid h-full grid-cols-3 grid-rows-3 gap-1.5">
          <div className="col-span-2 row-span-2 rounded-lg border p-2" style={cardStyle}>
            {bar}
            <div className="mt-2">{identity}</div>
          </div>
          <div className="rounded-lg border p-1.5" style={cardStyle}>
            <p className="text-[7px] uppercase" style={{ color: colors.muted }}>
              Stats
            </p>
            <p className="text-[11px] font-bold" style={{ color: colors.accent }}>
              42
            </p>
          </div>
          <div className="rounded-lg border p-1.5" style={cardStyle}>
            <p className="text-[7px] uppercase" style={{ color: colors.muted }}>
              Followers
            </p>
            <p className="text-[11px] font-bold" style={{ color: colors.text }}>
              1.2k
            </p>
          </div>
          <div className="col-span-3 rounded-lg border p-1.5" style={cardStyle}>
            {paletteRow}
          </div>
        </div>
      ) : composition === "poster" ? (
        <div className="flex h-full flex-col items-center justify-center text-center">
          <span
            className="text-[9px] uppercase tracking-[0.24em]"
            style={{ color: colors.accent }}
          >
            {theme.category}
          </span>
          <p
            className="mt-1 text-base font-bold uppercase leading-tight"
            style={{ color: colors.text }}
          >
            {theme.name}
          </p>
          {paletteRow}
        </div>
      ) : composition === "magazine" ? (
        <div className="flex h-full gap-2">
          <div className="flex min-w-0 flex-[1.6] flex-col justify-between rounded-lg border p-2" style={cardStyle}>
            {bar}
            <p className="text-[11px] font-semibold leading-tight" style={{ color: colors.text }}>
              {theme.name}
            </p>
            <div className="space-y-1">
              <span className="block h-1 w-full rounded" style={{ background: colors.muted, opacity: 0.5 }} />
              <span className="block h-1 w-4/5 rounded" style={{ background: colors.muted, opacity: 0.3 }} />
            </div>
          </div>
          <div className="w-1/3 space-y-1.5">
            {[0, 1, 2].map((row) => (
              <div key={row} className="rounded border p-1.5" style={cardStyle}>
                <span className="block h-1 w-2/3 rounded" style={{ background: colors.border }} />
              </div>
            ))}
          </div>
        </div>
      ) : composition === "sidebar" ? (
        <div className="flex h-full gap-2">
          <div className="w-1/3 rounded-lg border p-2" style={cardStyle}>
            <span
              className="mx-auto block size-4 rounded-full"
              style={{ background: `linear-gradient(135deg, ${colors.accent}, ${colors.primary})` }}
            />
            <p className="mt-1 truncate text-center text-[8px]" style={{ color: colors.text }}>
              @octocat
            </p>
            <div className="mt-2 space-y-1">
              {[0, 1, 2].map((row) => (
                <span key={row} className="block h-1 rounded" style={{ background: colors.border }} />
              ))}
            </div>
          </div>
          <div className="flex flex-1 flex-col gap-1.5">
            <div className="rounded-lg border p-2" style={cardStyle}>
              {bar}
            </div>
            <div className="flex-1 rounded-lg border p-2" style={cardStyle}>
              <div className="space-y-1">
                <span className="block h-1 w-4/5 rounded" style={{ background: colors.muted, opacity: 0.5 }} />
                <span className="block h-1 w-3/5 rounded" style={{ background: colors.muted, opacity: 0.3 }} />
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div
          className="rounded-lg border p-3"
          style={{ ...cardStyle, borderRadius: components.borderRadius }}
        >
          {bar}
          <div className="mt-2">{identity}</div>
          {paletteRow}
          <div className="mt-2 grid grid-cols-2 gap-1.5">
            <div className="h-7 rounded" style={{ background: colors.surface, border: `1px solid ${colors.border}` }} />
            <div className="h-7 rounded" style={{ background: colors.surface, border: `1px solid ${colors.border}` }} />
          </div>
          <div className="mt-2 space-y-1">
            <div className="h-1 w-4/5 rounded" style={{ background: colors.muted, opacity: 0.55 }} />
            <div className="h-1 w-3/5 rounded" style={{ background: colors.muted, opacity: 0.3 }} />
          </div>
        </div>
      )}
    </div>
  );
}
