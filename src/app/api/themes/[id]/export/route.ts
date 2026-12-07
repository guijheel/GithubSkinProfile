import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { getBuiltinTheme } from "@/lib/themes/builtin";
import { buildThemeZip } from "@/lib/themes/io";
import { parseThemeDocument, THEME_SCHEMA_VERSION } from "@/lib/themes/schema";
import { toDesignTokens } from "@/lib/themes/tokens";
import { rateLimit } from "@/lib/rate-limit";
import { clientIp } from "@/lib/request-ip";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const limit = rateLimit(`theme-export:${clientIp(request)}`, 60, 60_000);
  if (!limit.success) {
    return NextResponse.json(
      { error: "Too many downloads. Try again shortly." },
      {
        status: 429,
        headers: {
          "Retry-After": String(Math.ceil((limit.resetAt - Date.now()) / 1000)),
        },
      },
    );
  }

  const { id } = await context.params;
  const requestedFormat = request.nextUrl.searchParams.get("format");
  const format =
    requestedFormat === "zip" ? "zip" : requestedFormat === "tokens" ? "tokens" : "json";

  let source: { document: unknown; name: string; description: string; author: string; filename: string } | null =
    null;
  let themeRowId: string | null = null;

  if (id.startsWith("builtin:")) {
    const builtin = getBuiltinTheme(id.slice("builtin:".length));
    if (!builtin) {
      return NextResponse.json({ error: "Theme not found." }, { status: 404 });
    }
    source = {
      document: builtin.theme,
      name: builtin.theme.name,
      description: builtin.theme.description,
      author: builtin.author,
      filename: builtin.slug,
    };
  } else {
    const theme = await db.theme.findUnique({
      where: { id },
      include: { user: { select: { username: true } } },
    });
    if (!theme) {
      return NextResponse.json({ error: "Theme not found." }, { status: 404 });
    }

    if (!theme.isPublic) {
      const viewer = await getCurrentUser();
      if (!viewer || viewer.id !== theme.userId) {
        return NextResponse.json({ error: "This theme is private." }, { status: 403 });
      }
    }

    source = {
      document: theme.document,
      name: theme.name,
      description: theme.description ?? "",
      author: theme.user.username,
      filename: theme.slug,
    };
    themeRowId = theme.id;
  }

  const parsed = parseThemeDocument(source.document);
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 422 });
  }

  const filename =
    source.filename.replace(/[^A-Za-z0-9._-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80) ||
    "theme";

  const document = {
    ...parsed.theme,
    id: source.filename,
    name: source.name,
    description: source.description,
    author: source.author,
    schemaVersion: THEME_SCHEMA_VERSION,
  };

  if (format === "zip") {
    const archive = await buildThemeZip(document, {
      name: source.name,
      description: source.description,
      author: source.author,
    });
    if (themeRowId) {
      await db.theme
        .update({ where: { id: themeRowId }, data: { downloads: { increment: 1 } } })
        .catch(() => undefined);
    }
    return new NextResponse(new Uint8Array(archive), {
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": `attachment; filename="${filename}-theme.zip"`,
        "Cache-Control": "private, no-store",
      },
    });
  }

  if (themeRowId) {
    await db.theme
      .update({ where: { id: themeRowId }, data: { downloads: { increment: 1 } } })
      .catch(() => undefined);
  }

  if (format === "tokens") {
    // Versioned design tokens: a stable contract for external tools, unlike the
    // theme document whose format can evolve.
    return new NextResponse(JSON.stringify(toDesignTokens(parsed.theme), null, 2), {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}-tokens.json"`,
        "Cache-Control": "private, no-store",
      },
    });
  }

  return new NextResponse(JSON.stringify(document, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}-theme.json"`,
      "Cache-Control": "private, no-store",
    },
  });
}
