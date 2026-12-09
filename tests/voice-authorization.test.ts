import { afterEach, describe, expect, it, vi } from "vitest";
import { synthesize, voiceName } from "@/lib/server-voice";

const gradiumVoice = { provider: "gradium" as const, key: "account-key", voiceId: "chosen-id" };

afterEach(() => vi.unstubAllGlobals());

describe("Gradium voice authorization", () => {
  it("uses a voice only after it appears in the account's accessible voice list", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify([
            { uid: "chosen-id", name: "Ma voix", language: "fr", is_catalog: false },
          ]),
        ),
      )
      .mockResolvedValueOnce(new Response(new Uint8Array([1, 2, 3])));
    vi.stubGlobal("fetch", fetchMock);

    const response = await synthesize(gradiumVoice, "Bonjour", true);

    expect(response.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    const speechRequest = fetchMock.mock.calls[1];
    expect(speechRequest?.[0]).toBe("https://eu.api.gradium.ai/api/speech/tts");
    expect(JSON.parse(String(speechRequest?.[1]?.body)).voice_id).toBe("chosen-id");
  });

  it("does not request speech when the configured voice is not accessible", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(JSON.stringify([{ uid: "another-id", name: "Autre", is_catalog: true }])),
    );
    vi.stubGlobal("fetch", fetchMock);

    const response = await synthesize(gradiumVoice, "Bonjour", true);

    expect(response.status).toBe(400);
    expect(await response.text()).toBe("no_voice");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("reads a voice name from the authorized list instead of a caller-chosen URL", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(
        JSON.stringify([{ uid: "chosen-id", name: "Ma voix", language: "fr", is_catalog: false }]),
      ),
    );
    vi.stubGlobal("fetch", fetchMock);

    expect(await voiceName(gradiumVoice)).toBe("Ma voix");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(String(fetchMock.mock.calls[0]?.[0])).not.toContain("chosen-id");
  });
});
