import { useEffect, useMemo, useState, type MouseEvent } from "react";
import { createPortal } from "react-dom";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, useRouter } from "@tanstack/react-router";
import { AppHeader } from "@/components/Brand";
import { GuidePdfButton } from "@/components/GuidePdfButton";
import { authFetch } from "@/lib/auth-fetch";

export const Route = createFileRoute("/guide")({
  staticData: { sitemap: true },
  component: GuidePage,
  head: () => ({
    meta: [
      { title: "Invincible Voice — Guide d'utilisation" },
      {
        name: "description",
        content:
          "Prenez en main Invincible Voice étape par étape : questions, phrases, voix, plein écran, favoris, historique et réglages personnels.",
      },
      { property: "og:title", content: "Invincible Voice — Guide d'utilisation" },
      {
        property: "og:description",
        content: "Le guide illustré d'Invincible Voice : questions, phrases, voix, plein écran, favoris et historique personnel.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
});

async function fetchGuide() {
  const response = await authFetch("/api/guide");
  if (!response.ok) throw new Error(`guide_${response.status}`);
  const { html } = (await response.json()) as { html: string };
  return html;
}

function GuidePage() {
  const guide = useQuery({ queryKey: ["guide"], queryFn: fetchGuide, staleTime: Infinity });

  return (
    <div className="min-h-screen bg-paper text-ink">
      <AppHeader />
      <main className="mx-auto w-full max-w-[1080px] px-5 pb-20 pt-11 sm:px-8">
        {guide.data ? (
          <GuideBody html={guide.data} />
        ) : guide.isError ? (
          <div role="alert" className="space-y-4 text-[18px]">
            <p>Le guide n’a pas pu être chargé. Vérifiez votre connexion et réessayez.</p>
            <button type="button" className="btn btn-primary min-h-[52px]" onClick={() => void guide.refetch()}>
              Réessayer
            </button>
          </div>
        ) : (
          <p role="status" className="text-[18px] text-muted">Chargement du guide…</p>
        )}
      </main>
    </div>
  );
}

/** Shows our own server's guide markup, with in-app links and the PDF button in its slot. */
function GuideBody({ html }: { html: string }) {
  const router = useRouter();
  const [root, setRoot] = useState<HTMLDivElement | null>(null);
  // The same object on every render: React rewrites the markup, and empties the slot, for a new one.
  const markup = useMemo(() => ({ __html: html }), [html]);
  const pdfSlot = root?.querySelector("[data-guide-pdf]");

  // The browser looked for the chapter in the address before the guide had arrived.
  useEffect(() => {
    if (root && window.location.hash) {
      document.getElementById(window.location.hash.slice(1))?.scrollIntoView();
    }
  }, [root]);

  const openInApp = (event: MouseEvent<HTMLDivElement>) => {
    if (event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const href = (event.target as Element).closest("a")?.getAttribute("href");
    if (!href?.startsWith("/")) return;
    event.preventDefault();
    router.history.push(href);
  };

  return (
    <>
      <div ref={setRoot} onClick={openInApp} dangerouslySetInnerHTML={markup} />
      {pdfSlot && createPortal(<GuidePdfButton />, pdfSlot)}
    </>
  );
}
