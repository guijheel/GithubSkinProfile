import { NextResponse } from "next/server";
import { renderStatsCard } from "@/lib/stats/svg";

/**
 * Public SVG stats card, rendered from the real GitHub API.
 *
 * Replaces the third-party card services used by exported READMEs: those answer
 * 503 or 402, so the images were broken. Nothing here is invented — every value
 * comes from `/users/{username}` and is omitted when GitHub does not send it.
 */

export const revalidate = 3600;

const USERNAME = /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i;

type GithubUser = {
  login?: string;
  public_repos?: number;
  followers?: number;
  following?: number;
  created_at?: string;
};

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ username: string }> },
) {
  const { username } = await params;

  if (!USERNAME.test(username)) {
    return NextResponse.json({ error: "Invalid username" }, { status: 400 });
  }

  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
  };
  const token = process.env.GITHUB_TOKEN;
  if (token) headers.Authorization = `Bearer ${token}`;

  let response: Response;
  try {
    response = await fetch(`https://api.github.com/users/${username}`, {
      headers,
      next: { revalidate: 3600 },
    });
  } catch {
    return NextResponse.json({ error: "GitHub unreachable" }, { status: 502 });
  }

  if (response.status === 404) {
    return NextResponse.json({ error: "Unknown user" }, { status: 404 });
  }
  if (!response.ok) {
    return NextResponse.json({ error: "GitHub error" }, { status: 502 });
  }

  const user = (await response.json()) as GithubUser;
  const items: { label: string; value: string | number }[] = [];
  if (user.public_repos !== undefined) {
    items.push({ label: "Public repositories", value: user.public_repos });
  }
  if (user.followers !== undefined) {
    items.push({ label: "Followers", value: user.followers });
  }
  if (user.following !== undefined) {
    items.push({ label: "Following", value: user.following });
  }
  if (user.created_at) {
    items.push({
      label: "Member since",
      value: new Date(user.created_at).getUTCFullYear(),
    });
  }

  if (items.length === 0) {
    return NextResponse.json({ error: "No data" }, { status: 502 });
  }

  const svg = renderStatsCard({ username: user.login ?? username, items });

  return new NextResponse(svg, {
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
    },
  });
}
