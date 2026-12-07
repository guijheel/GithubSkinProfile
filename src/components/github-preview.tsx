import { BookOpen, MapPin, Users } from "lucide-react";
import { Markdown } from "@/components/markdown";
import { cn } from "@/lib/utils";

export type PreviewProfile = {
  username: string;
  name: string;
  avatar: string;
  bio: string;
  location: string;
  followers?: number;
  following?: number;
  repos?: number;
};

export function GithubPreview({
  profile,
  readme,
  className,
  compact = false,
}: {
  profile: PreviewProfile;
  readme: string;
  className?: string;
  compact?: boolean;
}) {
  return (
    <div
      className={cn(
        "overflow-hidden rounded-xl border border-[#30363D] bg-[#0D1117] text-[#E6EDF3]",
        className,
      )}
    >
      <div className="flex items-center gap-3 border-b border-[#30363D] bg-[#161B22] px-4 py-2.5">
        <div className="flex gap-1.5">
          <span className="size-2.5 rounded-full bg-[#FF5F57]" />
          <span className="size-2.5 rounded-full bg-[#FEBC2E]" />
          <span className="size-2.5 rounded-full bg-[#28C840]" />
        </div>
        <div className="mx-auto hidden max-w-[280px] flex-1 truncate rounded-md bg-[#0D1117] px-3 py-1 text-center text-[11px] text-[#8B949E] sm:block">
          github.com/{profile.username}
        </div>
      </div>

      <div className={cn("p-5 sm:p-7", compact && "p-4 sm:p-5")}>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
          {/* eslint-disable-next-line @next/next/no-img-element -- remote README/avatar images have no intrinsic size and must not go through the image optimizer */}
          <img
            src={profile.avatar}
            alt={`${profile.name} avatar`}
            width={compact ? 64 : 88}
            height={compact ? 64 : 88}
            className="rounded-full border border-[#30363D] bg-[#21262D]"
          />
          <div className="min-w-0">
            <h2 className="text-xl font-semibold leading-tight">
              {profile.name}{" "}
              <span className="font-light text-[#8B949E]">@{profile.username}</span>
            </h2>
            <p className="mt-1.5 whitespace-pre-line text-sm text-[#8B949E]">
              {profile.bio || "This developer has no bio yet."}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-[#8B949E]">
              <span className="flex items-center gap-1.5">
                <Users className="size-3.5" /> {profile.followers ?? 128}{" "}
                <span>followers</span>
                <span className="text-[#484F58]">·</span>
                {profile.following ?? 42} following
              </span>
              {profile.location ? (
                <span className="flex items-center gap-1.5">
                  <MapPin className="size-3.5" /> {profile.location}
                </span>
              ) : null}
              <span className="flex items-center gap-1.5">
                <BookOpen className="size-3.5" /> {profile.repos ?? 24} repositories
              </span>
            </div>
          </div>
        </div>

        <div className="mt-6 flex gap-6 border-b border-[#30363D] pb-2 text-sm">
          <span className="relative pb-2 font-semibold text-[#F0F6FC]">
            Overview
            <span className="absolute inset-x-0 -bottom-[9px] h-0.5 rounded-full bg-[#F78166]" />
          </span>
          <span className="text-[#8B949E]">Repositories</span>
          <span className="hidden text-[#8B949E] sm:inline">Projects</span>
          <span className="hidden text-[#8B949E] sm:inline">Packages</span>
        </div>

        <div className={cn("mt-6 grid gap-6", !compact && "lg:grid-cols-[220px_minmax(0,1fr)]")}>
          {!compact && (
            <aside aria-hidden="true" className="hidden space-y-3 lg:block">
              <p className="text-sm font-semibold">Popular repositories</p>
              {[
                ["dotfiles", "TypeScript", "Personal configuration"],
                ["ui-kit", "React", "Accessible components"],
              ].map(([repo, language, description]) => (
                <div key={repo} className="rounded-md border border-[#30363D] p-3">
                  <p className="text-xs font-semibold text-[#58A6FF]">{repo}</p>
                  <p className="mt-1 text-[11px] text-[#8B949E]">{description}</p>
                  <p className="mt-2 flex items-center gap-1.5 text-[10px] text-[#8B949E]">
                    <span className="size-2 rounded-full bg-[#7C5CFC]" /> {language}
                  </p>
                </div>
              ))}
            </aside>
          )}

          <div className="min-w-0">
            <div className="rounded-lg border border-[#30363D]">
              <div className="flex items-center justify-between border-b border-[#30363D] bg-[#161B22] px-4 py-2 text-xs text-[#8B949E]">
                <span className="font-semibold text-[#E6EDF3]">{profile.username} / README.md</span>
                <span className="hidden sm:inline">Preview</span>
              </div>
              <div className="bg-[#0D1117] px-4 py-5 sm:px-6">
                {readme.trim() ? (
                  <Markdown content={readme} />
                ) : (
                  <p className="text-sm text-[#8B949E]">
                    Your README preview will appear here as you design your skin.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
