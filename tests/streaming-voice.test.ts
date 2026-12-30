import { afterEach, describe, expect, test } from "bun:test";
import { synthesize } from "../src/lib/server-voice";
const originalFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = originalFetch; });

const authorizedVoiceList = () => new Response(JSON.stringify([
  { uid: "test", name: "Voix test", language: "fr", is_catalog: false },
]));
const authorizedElevenLabsList = () => Response.json({ voices: [{ voice_id: "test", name: "Voix test" }], has_more: false });

for (const provider of ["gradium", "elevenlabs"] as const) {
  describe(provider, () => {
    test("returns the first audio before upstream completes, in order", async () => {
      let upstream: ReadableStreamDefaultController<Uint8Array> | undefined;
      let requestedUrl = "";
      let requestedBody: Record<string, unknown> = {};
      globalThis.fetch = (async (input, init) => {
        if (provider === "gradium" && String(input).includes("/voices/")) {
          return authorizedVoiceList();
        }
        if (provider === "elevenlabs" && String(input).includes("/v2/voices")) {
          return authorizedElevenLabsList();
        }
        requestedUrl = String(input);
        requestedBody = JSON.parse(String(init?.body));
        return new Response(new ReadableStream<Uint8Array>({ start(c) { upstream = c; c.enqueue(new Uint8Array([1, 2])); } }));
      }) as typeof fetch;
      const response = await synthesize({ provider, key: "test", voiceId: "test" }, "Bonjour", true);
      expect(response.headers.get("x-audio-sample-rate")).toBe(provider === "gradium" ? "48000" : "24000");
      expect(response.headers.get("cache-control")).toContain("no-store");
      if (provider === "gradium") expect(requestedBody["output_format"]).toBe("pcm");
      else expect(requestedUrl).toContain("/stream?output_format=pcm_24000");
      const reader = response.body?.getReader();
      if (!reader || !upstream) throw new Error("Missing stream");
      expect((await reader.read()).value).toEqual(new Uint8Array([1, 2]));
      upstream.enqueue(new Uint8Array([3, 4]));
      upstream.close();
      expect((await reader.read()).value).toEqual(new Uint8Array([3, 4]));
      expect((await reader.read()).done).toBe(true);
    });

    test("stopping the response cancels upstream", async () => {
      let cancelled = false;
      globalThis.fetch = (async (input) => {
        if (provider === "gradium" && String(input).includes("/voices/")) {
          return authorizedVoiceList();
        }
        if (provider === "elevenlabs" && String(input).includes("/v2/voices")) {
          return authorizedElevenLabsList();
        }
        return new Response(new ReadableStream({
          start(c) { c.enqueue(new Uint8Array([1, 2])); },
          cancel() { cancelled = true; },
        }));
      }) as typeof fetch;
      const response = await synthesize({ provider, key: "test", voiceId: "test" }, "Bonjour", true);
      await response.body?.cancel();
      expect(cancelled).toBe(true);
    });
  });
}

test("empty Gradium audio preserves the existing long-text error", async () => {
  globalThis.fetch = (async (input) => String(input).includes("/voices/")
    ? authorizedVoiceList()
    : new Response(new Uint8Array())) as typeof fetch;
  const response = await synthesize({ provider: "gradium", key: "test", voiceId: "test" }, "a".repeat(1501), true);
  expect(response.status).toBe(400);
  expect(await response.text()).toBe("voice_text_too_long");
});
