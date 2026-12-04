import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Layers,
  LayoutGrid,
  Palette,
  Plus,
  Search,
  Sparkles,
  Star,
  Upload,
} from "lucide-react";
import { requireUser } from "@/lib/session";
import { getActiveSkin } from "@/lib/queries";
import { listPublicThemes, listUserThemes } from "@/lib/themes/queries";
import { BUILTIN_THEMES } from "@/lib/themes/builtin";
import { THEME_CATEGORIES } from "@/lib/themes/schema";
import { ThemeLibraryCard, type LibraryThemeItem } from "@/components/themes/theme-library-card";
import { CommunityThemeCard } from "@/components/themes/community-theme-card";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Theme Studio" };
export const dynamic = "force-dynamic";

type SearchParams = {
  tab?: string;
  category?: string;
  q?: string;
  fav?: string;
  sort?: string;
};

export default async function ThemeStudioPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const user = await requireUser();
  const params = await searchParams;
  const tab = params.tab === "community" ? "community" : "library";
  const q = params.q?.trim() ?? "";
  const category = params.category && params.category !== "all" ? params.category : "all";
  const favoritesOnly = params.fav === "1";
  const sort = params.sort ?? "recent";

  const [ownThemes, activeSkin] = await Promise.all([
    listUserThemes(user.id),
    getActiveSkin(user.id),
  ]);

  const community =
    tab === "community"
      ? await listPublicThemes(user.id, { q, category, sort })
      : [];

  const builtinItems: LibraryThemeItem[] = BUILTIN_THEMES.map((builtin) => ({
    source: `builtin:${builtin.slug}`,
    id: null,
    name: builtin.theme.name,
    description: builtin.theme.description,
    category: builtin.theme.category,
    tags: builtin.theme.tags,
    theme: builtin.theme,
    version: builtin.version,
    author: builtin.author,
    createdAt: builtin.createdAt,
    isOwn: false,
    isBuiltin: true,
    isFavorite: false,
    isDefault: false,
    isPublic: false,
    slug: null,
    installs: 0,
    downloads: 0,
  }));

  const ownItems: LibraryThemeItem[] = ownThemes.map((theme) => ({
    source: theme.id,
    id: theme.id,
    name: theme.name,
    description: theme.description,
    category: theme.category,
    tags: theme.tags,
    theme: theme.theme,
    version: theme.version,
    author: theme.theme.author,
    createdAt: theme.createdAt.toISOString(),
    isOwn: true,
    isBuiltin: false,
    isFavorite: theme.isFavorite,
    isDefault: theme.isDefault,
    isPublic: theme.isPublic,
    slug: theme.slug,
    installs: theme.installs,
    downloads: theme.downloads,
  }));

  const libraryItems = [...ownItems, ...builtinItems].filter((item) => {
    if (favoritesOnly && !item.isFavorite) return false;
    if (category !== "all" && item.category !== category) return false;
    if (q) {
      const haystack = `${item.name} ${item.description ?? ""} ${item.tags.join(" ")} ${item.category}`.toLowerCase();
      if (!haystack.includes(q.toLowerCase())) return false;
    }
    return true;
  });

  const favoriteCount = ownItems.filter((item) => item.isFavorite).length;

  function href(next: Partial<SearchParams>) {
    const search = new URLSearchParams();
    const merged = { tab, category, q, fav: favoritesOnly ? "1" : "", sort, ...next };
    if (merged.tab && merged.tab !== "library") search.set("tab", merged.tab);
    if (merged.category && merged.category !== "all") search.set("category", merged.category);
    if (merged.q) search.set("q", merged.q);
    if (merged.fav === "1") search.set("fav", "1");
    if (merged.sort && merged.sort !== "recent") search.set("sort", merged.sort);
    const query = search.toString();
    return `/dashboard/themes${query ? `?${query}` : ""}`;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.16em] text-accent">Theme Studio</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight">Theme Library</h1>
          <p className="mt-1.5 max-w-2xl text-sm text-muted">
            {ownItems.length} personal theme{ownItems.length === 1 ? "" : "s"} · {BUILTIN_THEMES.length}{" "}
            built-in · create, import and publish versioned GitHub profile themes.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="secondary">
            <Link href="/dashboard/themes/mixer">
              <Layers /> Theme Mixer
            </Link>
          </Button>
          <Button asChild variant="secondary">
            <Link href="/dashboard/themes/import">
              <Upload /> Import theme
            </Link>
          </Button>
          <Button asChild>
            <Link href="/dashboard/themes/new">
              <Plus /> New theme
            </Link>
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-border pb-3">
        <TabLink href={href({ tab: "library" })} active={tab === "library"}>
          <LayoutGrid className="size-3.5" /> Library
          <span className="rounded-full bg-white/[0.06] px-1.5 text-[10px]">{libraryItems.length}</span>
        </TabLink>
        <TabLink href={href({ tab: "community" })} active={tab === "community"}>
          <Sparkles className="size-3.5" /> Community
        </TabLink>
        {tab === "library" ? (
          <Link
            href={href({ fav: favoritesOnly ? "" : "1" })}
            className={cn(
              "ml-auto inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[11px] transition",
              favoritesOnly
                ? "bg-[#FBBF24]/10 text-[#FBBF24]"
                : "text-muted hover:text-foreground",
            )}
          >
            <Star className={cn("size-3.5", favoritesOnly && "fill-current")} />
            Favorites ({favoriteCount})
          </Link>
        ) : null}
      </div>

      {/* Search + categories */}
      <div className="space-y-3">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <form action="/dashboard/themes" className="flex flex-1 items-center gap-2">
            <input type="hidden" name="tab" value={tab} />
            {category !== "all" ? <input type="hidden" name="category" value={category} /> : null}
            {favoritesOnly ? <input type="hidden" name="fav" value="1" /> : null}
            {sort !== "recent" ? <input type="hidden" name="sort" value={sort} /> : null}
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted" />
              <input
                type="search"
                name="q"
                defaultValue={q}
                placeholder={tab === "community" ? "Search community themes…" : "Search your themes and built-ins…"}
                className="input-base h-9 w-full pl-9"
                aria-label="Search themes"
              />
            </div>
            <Button type="submit" size="sm" variant="secondary">
              Search
            </Button>
          </form>

          {tab === "community" ? (
            <div className="flex gap-1">
              {[
                ["recent", "Recent"],
                ["popular", "Popular"],
                ["rating", "Top rated"],
                ["downloads", "Downloads"],
              ].map(([value, label]) => (
                <Link
                  key={value}
                  href={href({ sort: value })}
                  className={cn(
                    "rounded-md px-2.5 py-1.5 text-[11px] transition",
                    sort === value
                      ? "bg-white/[0.07] text-foreground"
                      : "text-muted hover:text-foreground",
                  )}
                >
                  {label}
                </Link>
              ))}
            </div>
          ) : null}
        </div>

        <div className="flex flex-wrap gap-1.5">
          <CategoryChip href={href({ category: "all" })} active={category === "all"}>
            All categories
          </CategoryChip>
          {THEME_CATEGORIES.map((entry) => (
            <CategoryChip
              key={entry.id}
              href={href({ category: entry.id })}
              active={category === entry.id}
            >
              {entry.label}
            </CategoryChip>
          ))}
        </div>
      </div>

      {tab === "library" ? (
        libraryItems.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-card/40 px-6 py-20 text-center">
            <Palette className="mx-auto size-7 text-accent" />
            <h2 className="mt-3 text-lg font-semibold">No theme matches these filters</h2>
            <p className="mx-auto mt-2 max-w-sm text-sm text-muted">
              Try another category, clear the search, or create a theme from scratch.
            </p>
            <div className="mt-5 flex justify-center gap-2">
              <Button asChild variant="secondary">
                <Link href={href({ q: "", category: "all", fav: "" })}>Clear filters</Link>
              </Button>
              <Button asChild>
                <Link href="/dashboard/themes/new">
                  <Plus /> New theme
                </Link>
              </Button>
            </div>
          </div>
        ) : (
          <>
            {ownItems.length === 0 ? (
              <div className="flex flex-col justify-between gap-3 rounded-xl border border-accent/20 bg-accent/[0.04] px-4 py-3 sm:flex-row sm:items-center">
                <p className="text-xs text-muted">
                  <span className="font-medium text-foreground">Start with a built-in theme.</span>{" "}
                  Apply it, duplicate it into your library, then make it yours.
                </p>
                <Button asChild size="sm" variant="secondary">
                  <Link href="/dashboard/themes/new">
                    Open Theme Builder <ArrowRight />
                  </Link>
                </Button>
              </div>
            ) : null}
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {libraryItems.map((item) => (
                <ThemeLibraryCard
                  key={item.source}
                  item={item}
                  activeSkinId={activeSkin?.id ?? null}
                />
              ))}
            </div>
          </>
        )
      ) : community.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card/40 px-6 py-20 text-center">
          <Sparkles className="mx-auto size-7 text-accent" />
          <h2 className="mt-3 text-lg font-semibold">
            {q ? "No community theme matches" : "No community themes yet"}
          </h2>
          <p className="mx-auto mt-2 max-w-sm text-sm text-muted">
            {q
              ? "Try another keyword or category."
              : "Open one of your themes and choose “Publish to community” from its menu."}
          </p>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {community.map((item) => (
            <CommunityThemeCard key={item.id} item={item} />
          ))}
        </div>
      )}

      <div className="rounded-xl border border-border bg-card/50 px-4 py-3 text-[11px] text-muted">
        Theme format v1.1.0 · compositions, animation packs and mixer ·{" "}
        <Link href="/docs#theme-studio" className="text-accent hover:underline">
          Read the format specification
        </Link>{" "}
        · Typography and component geometry are preview-only because GitHub does not allow custom CSS
        on profiles.
      </div>
    </div>
  );
}

function TabLink({
  href,
  active,
  children,
}: {
  href: string;
  active: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition",
        active ? "bg-white/[0.07] text-foreground" : "text-muted hover:text-foreground",
      )}
      aria-current={active ? "page" : undefined}
    >
      {children}
    </Link>
  );
}

function CategoryChip({
  href,
  active,
  children,
}: {
  href: string;
  active: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "rounded-full border px-2.5 py-1 text-[11px] transition",
        active
          ? "border-accent/50 bg-accent/15 text-white"
          : "border-border bg-white/[0.02] text-muted hover:border-[#3F3F46] hover:text-foreground",
      )}
    >
      {children}
    </Link>
  );
}
