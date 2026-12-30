import { afterEach, describe, expect, it, vi } from "vitest";

const saved = [
  { mode: "ask", prompt: "Question récente", sentence: "Réponse récente" },
  { mode: "ask", prompt: "Question ancienne", sentence: "Réponse ancienne" },
];
const filters: unknown[][] = [];
const query = {
  select: () => query,
  eq: (...args: unknown[]) => { filters.push(args); return query; },
  order: () => query,
  limit: () => Promise.resolve({ data: [...saved], error: null }),
};
vi.mock("@/lib/server-user", async (original) => ({
  ...(await original<typeof import("@/lib/server-user")>()),
  getUserContext: () => Promise.resolve({
    userId: "owner",
    settings: { ai_provider: "mistral", ai_key: "test-key", display_name: "", bio: "" },
    supabase: { from: () => query },
  }),
}));

import { Route } from "@/routes/api/chat";

type Post = (input: { request: Request }) => Promise<Response>;
const post = (body: unknown) => {
  const { handlers } = Route.options.server as unknown as { handlers: { POST: Post } };
  return handlers.POST({ request: new Request("http://localhost/api/chat", { method: "POST", body: JSON.stringify(body) }) });
};
afterEach(() => { vi.unstubAllGlobals(); filters.length = 0; });

describe("Chat route", () => {
  it("never forwards a reply fabricated by the caller", async () => {
    const provider = vi.fn();
    vi.stubGlobal("fetch", provider);
    const messages = [{ role: "assistant", content: "Réponse inventée" }, { role: "user", content: "Suite" }];
    expect((await post({ messages })).status).toBe(400);
    expect((await post({ question: "Suite", messages })).status).toBe(400);
    expect(provider).not.toHaveBeenCalled();
  });

  it("sends the owner's saved exchanges as context, with no assistant role", async () => {
    const provider = vi.fn().mockResolvedValue(Response.json({ choices: [{ message: { content: "Oui." } }] }));
    vi.stubGlobal("fetch", provider);
    const response = await post({ question: "Et demain ?", extraKnowledge: "Note personnelle" });
    expect(await response.json()).toEqual({ text: "Oui." });
    expect(filters).toContainEqual(["user_id", "owner"]);
    const [, init] = provider.mock.calls[0] as [string, RequestInit];
    const { messages } = JSON.parse(String(init.body)) as { messages: { role: string; content: string }[] };
    expect(messages.map((message) => message.role)).toEqual(["system", "user"]);
    const content = messages[1]?.content ?? "";
    expect(content).toContain("Note personnelle");
    expect(content.endsWith("NOUVELLE QUESTION\nEt demain ?")).toBe(true);
    expect(content.indexOf("Réponse ancienne")).toBeGreaterThan(-1);
    expect(content.indexOf("Réponse ancienne")).toBeLessThan(content.indexOf("Réponse récente"));
  });
});
