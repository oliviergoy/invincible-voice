import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import type { ConversationMessage } from "@/lib/ai-input";

export type UserSettings = Database["public"]["Tables"]["user_settings"]["Row"];

function sbFetch(key: string): typeof fetch {
  return (input, init) => {
    const headers = new Headers(init?.headers);
    headers.set("apikey", key);
    return fetch(input, { ...init, headers });
  };
}

export function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

/** Verifies the caller's session and loads their personal settings. `supabase` acts as the caller, under RLS. */
export async function getUserContext(
  request: Request,
): Promise<
  { userId: string; settings: UserSettings | null; supabase: SupabaseClient<Database> } | Response
> {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  const auth = request.headers.get("authorization") ?? "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  if (!url || !key || token.split(".").length !== 3) {
    return jsonResponse({ error: "unauthorized" }, 401);
  }
  const supabase = createClient<Database>(url, key, {
    global: { fetch: sbFetch(key), headers: { Authorization: `Bearer ${token}` } },
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await supabase.auth.getClaims(token);
  const userId = data?.claims?.sub;
  if (error || !userId) return jsonResponse({ error: "unauthorized" }, 401);
  const { data: settings } = await supabase
    .from("user_settings")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();
  return { userId, settings: settings ?? null, supabase };
}

/** Names the failures the user can fix themselves: a refused key, an account without an API plan, or without credit. */
export function aiFailure(provider: string, status: number, body: string) {
  console.error(`${provider} error`, status, body);
  if (status === 401 || /API key not valid|API_KEY_INVALID|invalid api key|incorrect api key/i.test(body)) {
    return { error: "ai_key_rejected", status: 400 };
  }
  // The provider is overloaded: the key and the account are fine, the user only has to try again.
  if (status === 503 || status === 529 || /overloaded|UNAVAILABLE|high demand/i.test(body)) {
    return { error: "ai_busy", status: 503 };
  }
  // A valid key on an account with no API plan yet (Mistral answers 402 or 403 with these codes).
  if (/subscription|tier_not_allowed|no_api_budget/i.test(body)) return { error: "ai_no_plan", status: 400 };
  if (status === 402 || status === 429 || /credit|quota|billing/i.test(body)) return { error: "ai_no_credit", status: 400 };
  if (status === 403) return { error: "ai_key_rejected", status: 400 };
  return { error: "ai_error", status: 502 };
}

const GEMINI_MODEL = "gemini-3.8-flash";
const GEMINI_FALLBACK_MODEL = "gemini-flash-lite-latest";
const BUSY_RETRY_DELAY_MS = 800;

/** A provider that answers "overloaded" (503, or 529 at Anthropic) gets one more try after a short pause. */
async function withBusyRetry(send: () => Promise<Response>): Promise<Response> {
  const first = await send();
  if (first.status !== 503 && first.status !== 529) return first;
  await new Promise((resolve) => setTimeout(resolve, BUSY_RETRY_DELAY_MS));
  return send();
}

/** Mistral answers with plain text, or with a list of parts where the reasoning comes before the answer: keep only the answer. */
export function mistralText(content: unknown): string {
  if (typeof content === "string") return content.trim();
  if (!Array.isArray(content)) return "";
  return content
    .map((part: unknown) => {
      if (typeof part === "string") return part;
      const p = part as { type?: unknown; text?: unknown } | null;
      return p && p.type === "text" && typeof p.text === "string" ? p.text : "";
    })
    .join("")
    .trim();
}

/** Keeps Gemini's visible answer and drops any optional thought summaries. */
export function geminiText(content: unknown): string {
  if (!content || typeof content !== "object") return "";
  const parts = (content as { parts?: unknown }).parts;
  if (!Array.isArray(parts)) return "";
  return parts
    .map((part: unknown) => {
      const p = part as { text?: unknown; thought?: unknown } | null;
      return p && p.thought !== true && typeof p.text === "string" ? p.text : "";
    })
    .join("")
    .trim();
}

/** Keeps Grok's visible answer from the Responses API output and drops reasoning items. */
export function grokText(output: unknown): string {
  if (!Array.isArray(output)) return "";
  return output
    .flatMap((item: unknown) => {
      const entry = item as { type?: unknown; content?: unknown } | null;
      if (!entry || entry.type !== "message" || !Array.isArray(entry.content)) return [];
      return entry.content.map((part: unknown) => {
        const p = part as { type?: unknown; text?: unknown } | null;
        return p && (p.type === "output_text" || p.type === "text") && typeof p.text === "string"
          ? p.text
          : "";
      });
    })
    .join("")
    .trim();
}

/** Calls the user's own Claude, ChatGPT, Mistral, Gemini, DeepSeek or Grok key. */
export async function callUserAI(
  settings: UserSettings | null,
  system: string,
  messages: ConversationMessage[],
  maxTokens: number,
): Promise<{ text: string } | { error: string; status: number }> {
  const aiKey = settings?.ai_key?.trim();
  if (!aiKey) return { error: "no_ai_key", status: 400 };

  if (settings?.ai_provider === "mistral") {
    // mistral-large-latest reasons before answering: keep that short, and leave room for the answer.
    const ask = (model: string, effort: boolean) =>
      fetch("https://api.mistral.ai/v1/chat/completions", {
        method: "POST",
        headers: { authorization: `Bearer ${aiKey}`, "content-type": "application/json" },
        body: JSON.stringify({
          model,
          max_tokens: maxTokens * 4,
          ...(effort ? { reasoning_effort: "low" } : {}),
          messages: [{ role: "system", content: system }, ...messages],
        }),
      });
    const askModel = async (model: string) => {
      const first = await ask(model, true);
      // A model that does not know reasoning_effort refuses the request: ask again without it.
      return first.status === 400 || first.status === 422 ? ask(model, false) : first;
    };
    let r = await withBusyRetry(() => askModel("mistral-large-latest"));
    // Some Mistral plans exclude the large model: fall back to the small one.
    if (r.status === 403 && /tier_not_allowed/.test(await r.clone().text())) {
      r = await askModel("mistral-small-latest");
    }
    if (!r.ok) {
      return aiFailure("Mistral", r.status, await r.text());
    }
    const d = (await r.json()) as { choices?: Array<{ message?: { content?: unknown } }> };
    return { text: mistralText(d.choices?.[0]?.message?.content) };
  }

  if (settings?.ai_provider === "openai") {
    const r = await withBusyRetry(() => fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { authorization: `Bearer ${aiKey}`, "content-type": "application/json" },
      body: JSON.stringify({
        model: "gpt-5.4",
        max_completion_tokens: maxTokens * 4,
        messages: [{ role: "system", content: system }, ...messages],
      }),
    }));
    if (!r.ok) {
      return aiFailure("OpenAI", r.status, await r.text());
    }
    const d = (await r.json()) as { choices?: Array<{ message?: { content?: string } }> };
    return { text: (d.choices?.[0]?.message?.content ?? "").trim() };
  }

  if (settings?.ai_provider === "gemini") {
    const ask = (model: string) =>
      fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: "POST",
        headers: { "x-goog-api-key": aiKey, "content-type": "application/json" },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: system }] },
          contents: messages.map((message) => ({
            role: message.role,
            parts: [{ text: message.content }],
          })),
          generationConfig: {
            maxOutputTokens: maxTokens * 4,
            thinkingConfig: { thinkingLevel: "low" },
          },
        }),
      });
    // Gemini often answers 503 "high demand", above all on free keys: try once more, then the lighter model.
    let r = await withBusyRetry(() => ask(GEMINI_MODEL));
    if (r.status === 503) {
      const lighter = await ask(GEMINI_FALLBACK_MODEL);
      if (lighter.ok) r = lighter;
      else console.error("Gemini lighter model error", lighter.status, await lighter.text());
    }
    if (!r.ok) {
      return aiFailure("Gemini", r.status, await r.text());
    }
    const d = (await r.json()) as { candidates?: Array<{ content?: unknown }> };
    return { text: geminiText(d.candidates?.[0]?.content) };
  }

  if (settings?.ai_provider === "deepseek") {
    const r = await withBusyRetry(() => fetch("https://api.deepseek.com/chat/completions", {
      method: "POST",
      headers: { authorization: `Bearer ${aiKey}`, "content-type": "application/json" },
      body: JSON.stringify({
        model: "deepseek-flash",
        max_tokens: maxTokens * 4,
        messages: [{ role: "system", content: system }, ...messages],
      }),
    }));
    if (!r.ok) {
      return aiFailure("DeepSeek", r.status, await r.text());
    }
    const d = (await r.json()) as { choices?: Array<{ message?: { content?: string } }> };
    return { text: (d.choices?.[0]?.message?.content ?? "").trim() };
  }

  if (settings?.ai_provider === "grok") {
    const r = await withBusyRetry(() => fetch("https://api.grok.com/v1/responses", {
      method: "POST",
      headers: { authorization: `Bearer ${aiKey}`, "content-type": "application/json" },
      body: JSON.stringify({
        model: "grok-4.7",
        store: false,
        max_output_tokens: maxTokens * 4,
        reasoning: { effort: "low" },
        input: [{ role: "system", content: system }, ...messages],
      }),
    }));
    if (!r.ok) {
      return aiFailure("Grok", r.status, await r.text());
    }
    const d = (await r.json()) as { output?: unknown; output_text?: string };
    return { text: grokText(d.output) || (typeof d.output_text === "string" ? d.output_text.trim() : "") };
  }

  const r = await withBusyRetry(() => fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "x-api-key": aiKey,
      "anthropic-version": "2023-06-01",
      "content-type": "application/json",
    },
    body: JSON.stringify({ model: "claude-sonnet-4-6", max_tokens: maxTokens, system, messages }),
  }));
  if (!r.ok) {
    return aiFailure("Anthropic", r.status, await r.text());
  }
  const d = (await r.json()) as { content?: Array<{ type: string; text?: string }> };
  return {
    text:
      d.content
        ?.filter((c) => c.type === "text" && c.text)
        .map((c) => c.text)
        .join("\n")
        .trim() ?? "",
  };
}
