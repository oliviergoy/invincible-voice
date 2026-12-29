import { createFileRoute } from "@tanstack/react-router";
import "@tanstack/react-start";
import { getUserContext, jsonResponse } from "@/lib/server-user";

const GUIDE_FILE = "guide-invincible-voice.pdf";

/**
 * A one-minute download link for the guide. The bucket has no client-facing rule, so this route,
 * which only ever signs this one file, is the single way to reach it.
 */
export const Route = createFileRoute("/api/guide-pdf")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      GET: async ({ request }) => {
        const ctx = await getUserContext(request);
        if (ctx instanceof Response) return ctx;

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data, error } = await supabaseAdmin.storage
          .from("guides")
          .createSignedUrl(GUIDE_FILE, 60, { download: GUIDE_FILE });
        if (error) {
          console.error("Guide signing error", error.message);
          return jsonResponse({ error: "guide_unavailable" }, 502);
        }
        return new Response(JSON.stringify({ url: data.signedUrl }), {
          headers: { "content-type": "application/json", "cache-control": "no-store" },
        });
      },
    },
  },
});
