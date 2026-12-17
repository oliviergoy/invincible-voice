import { createFileRoute } from "@tanstack/react-router";
import "@tanstack/react-start";
import { getUserContext, jsonResponse } from "@/lib/server-user";
import { listElevenLabsVoices } from "@/lib/server-voice";

export const Route = createFileRoute("/api/elevenlabs-voices")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      GET: async ({ request }) => {
        const ctx = await getUserContext(request);
        if (ctx instanceof Response) return ctx;
        const key = ctx.settings?.elevenlabs_key?.trim();
        const result = key ? await listElevenLabsVoices(key) : { error: "no_key", status: 400 };
        const response = "error" in result
          ? jsonResponse({ error: result.error }, result.status)
          : jsonResponse({ voices: result.voices });
        response.headers.set("cache-control", "private, no-store");
        return response;
      },
    },
  },
});