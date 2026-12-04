import Image from "next/image";
import { cn } from "@/lib/utils";

const ICON = {
  src: "/branding/gitskin-icon-nav.png",
  width: 96,
  height: 96,
} as const;

const WORDMARK = {
  src: "/branding/gitskin-horizontal-nav.png",
  width: 480,
  height: 155,
} as const;

type LogoProps = {
  variant?: "responsive" | "horizontal" | "icon";
  className?: string;
  priority?: boolean;
  loading?: "lazy" | "eager";
};

/**
 * The only place the GitSkin artwork is rendered. The supplied PNGs are never
 * stretched: every variant keeps its intrinsic ratio and only constrains height.
 * The wordmark uses the transparent derivative so it sits cleanly on the dark
 * header/footer surfaces instead of showing a black rectangle.
 */
export function Logo({
  variant = "responsive",
  className,
  priority = false,
  loading,
}: LogoProps) {
  if (variant === "icon") {
    return (
      <Image
        src={ICON.src}
        width={ICON.width}
        height={ICON.height}
        alt="GitSkin"
        priority={priority}
        loading={loading}
        unoptimized
        className={cn("size-9 shrink-0 rounded-[9px]", className)}
      />
    );
  }

  if (variant === "horizontal") {
    return (
      <Image
        src={WORDMARK.src}
        width={WORDMARK.width}
        height={WORDMARK.height}
        alt="GitSkin"
        priority={priority}
        loading={loading}
        unoptimized
        className={cn("h-8 w-auto shrink-0", className)}
      />
    );
  }

  return (
    <span className={cn("inline-flex items-center", className)}>
      <Image
        src={ICON.src}
        width={ICON.width}
        height={ICON.height}
        alt="GitSkin"
        priority={priority}
        loading={loading}
        unoptimized
        className="size-9 w-auto rounded-[9px] sm:hidden"
      />
      <Image
        src={WORDMARK.src}
        width={WORDMARK.width}
        height={WORDMARK.height}
        alt="GitSkin"
        priority={priority}
        loading={loading}
        unoptimized
        className="hidden h-8 w-auto sm:block"
      />
    </span>
  );
}
