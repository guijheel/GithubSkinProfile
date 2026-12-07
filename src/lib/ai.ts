import { logger } from "@/lib/logger";

export type AiReadmeInput = {
  role: string;
  skills: string;
  highlights: string;
  tone: "professional" | "friendly" | "concise" | "playful";
};

const SYSTEM_PROMPT = `You are a technical writer who composes GitHub profile READMEs in Markdown.
Return ONLY Markdown, no explanations, no surrounding code fences.
Structure the README with a short intro, a "## About me" section, a "## Tech stack" section as a bullet list, and a "## Highlighted projects" section.
Use valid Markdown and at most 250 words. Do not invent GitHub URLs.`;

export function aiConfigured() {
  return Boolean(process.env.ZAI_API_KEY);
}

/** Calls an OpenAI-compatible chat completions endpoint and returns Markdown. */
export async function generateReadmeMarkdown(input: AiReadmeInput): Promise<string> {
  const apiKey = process.env.ZAI_API_KEY;
  if (!apiKey) throw new AiNotConfiguredError();

  const base = (process.env.ZAI_API_BASE ?? "https://api.z.ai/api/paas/v4").replace(/\/$/, "");
  const model = process.env.ZAI_MODEL ?? "glm-4.6";

  const response = await fetch(`${base}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0.6,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        {
          role: "user",
          content: [
            `Role: ${input.role}`,
            `Skills: ${input.skills}`,
            `Highlights: ${input.highlights || "none provided"}`,
            `Tone: ${input.tone}`,
          ].join("\n"),
        },
      ],
    }),
    signal: AbortSignal.timeout(30_000),
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    logger.warn("ai.provider_error", { status: response.status, detail: detail.slice(0, 300) });
    throw new Error("The AI provider rejected the request.");
  }

  const payload = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const raw = payload.choices?.[0]?.message?.content ?? "";
  return stripFences(raw).trim().slice(0, 8000);
}

function stripFences(value: string) {
  return value
    .replace(/^\s*```(?:markdown|md)?\s*/i, "")
    .replace(/\s*```\s*$/i, "");
}

export class AiNotConfiguredError extends Error {
  constructor() {
    super("The AI generator is not configured.");
    this.name = "AiNotConfiguredError";
  }
}
