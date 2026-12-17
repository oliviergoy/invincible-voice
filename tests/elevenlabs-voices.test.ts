import { afterEach, describe, expect, it, vi } from "vitest";
import { listElevenLabsVoices } from "@/lib/server-voice";

afterEach(() => vi.unstubAllGlobals());
describe("ElevenLabs account voice list", () => {
  it("loads every page with the caller's key and maps voice ids", async () => {
    const mock = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(Response.json({ voices: [{ voice_id: "own", name: "Personnelle" }], has_more: true, next_page_token: "next" }))
      .mockResolvedValueOnce(Response.json({ voices: [{ voice_id: "catalog", name: "Catalogue" }], has_more: false }));
    vi.stubGlobal("fetch", mock);
    const result = await listElevenLabsVoices("test-account-key");
    expect("voices" in result && result.voices.map((v) => v.id)).toEqual(["own", "catalog"]);
    expect(new URL(String(mock.mock.calls[1]?.[0])).searchParams.get("next_page_token")).toBe("next");
    expect(mock.mock.calls[0]?.[1]?.headers).toEqual({ "xi-api-key": "test-account-key" });
  });
  it("does not return a partial list when pagination fails", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ voices: [], has_more: true })));
    expect(await listElevenLabsVoices("test-account-key")).toEqual({ error: "upstream_error", status: 502 });
  });
  it("distinguishes missing voice permission from a rejected key", async () => {
    const mock = vi.fn().mockResolvedValueOnce(new Response(null, { status: 403 })).mockResolvedValueOnce(new Response(null, { status: 401 }));
    vi.stubGlobal("fetch", mock);
    expect(await listElevenLabsVoices("test-account-key")).toEqual({ error: "missing_permission", status: 400 });
    expect(await listElevenLabsVoices("test-account-key")).toEqual({ error: "invalid_key", status: 400 });
  });
});