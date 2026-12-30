import { afterEach, describe, expect, it, vi } from "vitest";
import { callUserAI, geminiText, grokText, type UserSettings } from "@/lib/server-user";

function settings(provider: string): UserSettings {
  return { ai_provider: provider, ai_key: "test-key" } as UserSettings;
}

function json(body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { "content-type": "application/json" },
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("Gemini", () => {
  it("sends the account key, system instruction and conversation to the stable Flash model", async () => {
    const fetchMock = vi.fn().mockResolvedValue(json({
      candidates: [{ content: { parts: [{ text: " Bonjour. " }] } }],
    }));
    vi.stubGlobal("fetch", fetchMock);

    const result = await callUserAI(
      settings("gemini"),
      "Réponds en français.",
      [
        { role: "user", content: "Comment vas-tu ?" },
        { role: "assistant", content: "Bien." },
        { role: "user", content: "Et demain ?" },
      ],
      100,
    );

    expect(result).toEqual({ text: "Bonjour." });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent");
    expect(new Headers(init.headers).get("x-goog-api-key")).toBe("test-key");
    const body = JSON.parse(String(init.body)) as {
      systemInstruction: { parts: Array<{ text: string }> };
      contents: Array<{ role: string; parts: Array<{ text: string }> }>;
      generationConfig: { maxOutputTokens: number; thinkingConfig: { thinkingLevel: string } };
    };
    expect(body.systemInstruction.parts[0]?.text).toBe("Réponds en français.");
    expect(body.contents.map((message) => message.role)).toEqual(["user", "model", "user"]);
    expect(body.contents[2]?.parts[0]?.text).toBe("Et demain ?");
    expect(body.generationConfig).toEqual({ maxOutputTokens: 400, thinkingConfig: { thinkingLevel: "low" } });
  });

  it("keeps only visible answer parts when thought summaries are present", () => {
    expect(geminiText({ parts: [
      { thought: true, text: "Raisonnement interne" },
      { text: "Je vais bien." },
      { text: " Merci." },
    ] })).toBe("Je vais bien. Merci.");
    expect(geminiText(undefined)).toBe("");
  });

  it("reports an invalid Gemini key as a refused key", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("API key not valid. Please pass a valid API key.", { status: 400 })));
    const result = await callUserAI(settings("gemini"), "Système", [{ role: "user", content: "Bonjour" }], 100);
    expect(result).toEqual({ error: "ai_key_rejected", status: 400 });
  });
});

describe("Gemini overloaded", () => {
  const busy = () => new Response('{"error":{"code":503,"status":"UNAVAILABLE"}}', { status: 503 });

  it("tries again, then answers with the lighter model", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(busy())
      .mockResolvedValueOnce(busy())
      .mockResolvedValueOnce(json({ candidates: [{ content: { parts: [{ text: "Bonjour." }] } }] }));
    vi.stubGlobal("fetch", fetchMock);
    const result = await callUserAI(settings("gemini"), "Système", [{ role: "user", content: "Bonjour" }], 100);
    expect(result).toEqual({ text: "Bonjour." });
    const urls = fetchMock.mock.calls.map((call) => String(call[0]));
    expect(urls.map((url) => url.split("/models/")[1])).toEqual([
      "gemini-3.8-flash:generateContent",
      "gemini-3.8-flash:generateContent",
      "gemini-flash-lite-latest:generateContent",
    ]);
  });

  it("reports a busy service, not a refused key, when every attempt is overloaded", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const fetchMock = vi.fn().mockImplementation(async () => busy());
    vi.stubGlobal("fetch", fetchMock);
    const result = await callUserAI(settings("gemini"), "Système", [{ role: "user", content: "Bonjour" }], 100);
    expect(result).toEqual({ error: "ai_busy", status: 503 });
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });
});

describe("Overloaded provider", () => {
  it("tries Claude once more when Anthropic answers overloaded", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response('{"type":"error","error":{"type":"overloaded_error"}}', { status: 529 }))
      .mockResolvedValueOnce(json({ content: [{ type: "text", text: "Bonjour." }] }));
    vi.stubGlobal("fetch", fetchMock);
    const result = await callUserAI(settings("anthropic"), "Système", [{ role: "user", content: "Bonjour" }], 100);
    expect(result).toEqual({ text: "Bonjour." });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("reports a busy service when ChatGPT stays overloaded", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const fetchMock = vi.fn().mockImplementation(async () => new Response("Service Unavailable", { status: 503 }));
    vi.stubGlobal("fetch", fetchMock);
    const result = await callUserAI(settings("openai"), "Système", [{ role: "user", content: "Bonjour" }], 100);
    expect(result).toEqual({ error: "ai_busy", status: 503 });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});

describe("DeepSeek", () => {
  it("uses the account key and DeepSeek Flash through the chat API", async () => {
    const fetchMock = vi.fn().mockResolvedValue(json({
      choices: [{ message: { content: " Je vais bien. " } }],
    }));
    vi.stubGlobal("fetch", fetchMock);

    const result = await callUserAI(
      settings("deepseek"),
      "Réponds en français.",
      [{ role: "user", content: "Comment vas-tu ?" }],
      200,
    );

    expect(result).toEqual({ text: "Je vais bien." });
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://api.deepseek.com/chat/completions");
    expect(new Headers(init.headers).get("authorization")).toBe("Bearer test-key");
    const body = JSON.parse(String(init.body)) as {
      model: string;
      max_tokens: number;
      messages: Array<{ role: string; content: string }>;
    };
    expect(body.model).toBe("deepseek-flash");
    expect(body.max_tokens).toBe(800);
    expect(body.messages).toEqual([
      { role: "system", content: "Réponds en français." },
      { role: "user", content: "Comment vas-tu ?" },
    ]);
  });

  it("reports an exhausted DeepSeek balance without calling another provider", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const fetchMock = vi.fn().mockResolvedValue(new Response("Insufficient Balance", { status: 402 }));
    vi.stubGlobal("fetch", fetchMock);
    const result = await callUserAI(settings("deepseek"), "Système", [{ role: "user", content: "Bonjour" }], 100);
    expect(result).toEqual({ error: "ai_no_credit", status: 400 });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe("Grok", () => {
  it("uses the account key and Grok 4.7 through the Responses API without server storage", async () => {
    const fetchMock = vi.fn().mockResolvedValue(json({
      output: [
        { type: "reasoning", encrypted_content: "opaque" },
        { type: "message", role: "assistant", content: [{ type: "output_text", text: " Bonjour, tout va bien. " }] },
      ],
    }));
    vi.stubGlobal("fetch", fetchMock);

    const result = await callUserAI(
      settings("grok"),
      "Réponds en français.",
      [{ role: "user", content: "Comment vas-tu ?" }],
      200,
    );

    expect(result).toEqual({ text: "Bonjour, tout va bien." });
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://api.grok.com/v1/responses");
    expect(new Headers(init.headers).get("authorization")).toBe("Bearer test-key");
    const body = JSON.parse(String(init.body)) as {
      model: string;
      store: boolean;
      max_output_tokens: number;
      reasoning: { effort: string };
      input: Array<{ role: string; content: string }>;
    };
    expect(body.model).toBe("grok-4.7");
    expect(body.store).toBe(false);
    expect(body.max_output_tokens).toBe(800);
    expect(body.reasoning).toEqual({ effort: "low" });
    expect(body.input).toEqual([
      { role: "system", content: "Réponds en français." },
      { role: "user", content: "Comment vas-tu ?" },
    ]);
  });

  it("keeps only visible message text from Grok responses", () => {
    expect(grokText([
      { type: "reasoning", content: [{ type: "output_text", text: "Interne" }] },
      { type: "message", content: [{ type: "output_text", text: "Bonjour." }, { type: "output_text", text: " Merci." }] },
    ])).toBe("Bonjour. Merci.");
    expect(grokText(undefined)).toBe("");
  });

  it("reports a refused Grok key and an account without credits", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response('{"error":"Invalid API key"}', { status: 401 })));
    expect(await callUserAI(settings("grok"), "Système", [{ role: "user", content: "Bonjour" }], 100))
      .toEqual({ error: "ai_key_rejected", status: 400 });

    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response('{"error":"Your team does not have any credits"}', { status: 403 })));
    expect(await callUserAI(settings("grok"), "Système", [{ role: "user", content: "Bonjour" }], 100))
      .toEqual({ error: "ai_no_credit", status: 400 });
  });
});
