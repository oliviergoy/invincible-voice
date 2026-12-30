import { createFileRoute } from "@tanstack/react-router";
import "@tanstack/react-start";
import { getUserContext } from "@/lib/server-user";

/** The guide's content, for signed-in users only: the page itself holds none of it. */
export const Route = createFileRoute("/api/guide")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      GET: async ({ request }) => {
        const ctx = await getUserContext(request);
        if (ctx instanceof Response) return ctx;

        const { guideHtml } = await import("@/lib/guide-page.server");
        return new Response(JSON.stringify({ html: guideHtml() }), {
          headers: { "content-type": "application/json", "cache-control": "no-store" },
        });
      },
    },
  },
});
