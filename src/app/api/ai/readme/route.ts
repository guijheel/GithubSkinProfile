import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/session";
import { rateLimit } from "@/lib/rate-limit";
import { AiNotConfiguredError, generateReadmeMarkdown } from "@/lib/ai";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const requestSchema = z.object({
  role: z.string().trim().min(2).max(120),
  skills: z.string().trim().min(2).max(500),
  highlights: z.string().trim().max(1000).optional().default(""),
  tone: z.enum(["professional", "friendly", "concise", "playful"]).default("professional"),
});

export async function POST(request: Request) {
  const contentLength = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(contentLength) && contentLength > 16_384) {
    return NextResponse.json({ error: "Request body is too large." }, { status: 413 });
  }

  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in to use the AI generator." }, { status: 401 });
  }

  const limit = rateLimit(`ai:${user.id}`, 5, 60_000);
  if (!limit.success) {
    return NextResponse.json(
      { error: "Rate limit reached. You can generate 5 READMEs per minute." },
      { status: 429, headers: { "Retry-After": String(Math.ceil((limit.resetAt - Date.now()) / 1000)) } },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = requestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Check the form: role and skills are required.", details: parsed.error.flatten() },
      { status: 422 },
    );
  }

  try {
    const markdown = await generateReadmeMarkdown(parsed.data);
    if (!markdown) {
      return NextResponse.json({ error: "The model returned an empty result." }, { status: 502 });
    }
    return NextResponse.json({ markdown });
  } catch (error) {
    if (error instanceof AiNotConfiguredError) {
      return NextResponse.json(
        {
          error:
            "The AI generator is not configured on this deployment. Add ZAI_API_KEY to enable it.",
          code: "AI_NOT_CONFIGURED",
        },
        { status: 503 },
      );
    }
    return NextResponse.json(
      { error: "The AI provider is unavailable right now. Try again shortly." },
      { status: 502 },
    );
  }
}
