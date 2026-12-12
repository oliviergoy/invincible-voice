import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { AppHeader, ModeTabs } from "@/components/Brand";
import { FavoriteStar, useFavorites } from "@/components/FavoritesProvider";
import FullscreenReader from "@/components/FullscreenReader";
import { createVoicePlayer, type VoicePlayer } from "@/lib/streaming-voice";
import { ttsErrorMessage } from "@/lib/auth-fetch";

export const Route = createFileRoute("/favoris")({
  staticData: { sitemap: false },
  component: FavoritesPage,
  head: () => ({ meta: [
    { title: "Invincible Voice — Favoris" },
    { name: "description", content: "Retrouvez vos phrases favorites personnelles pour les afficher ou les lire avec votre voix." },
    { property: "og:title", content: "Invincible Voice — Favoris" },
    { property: "og:description", content: "Retrouvez vos phrases favorites personnelles." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex" },
  ] }),
});

function FavoritesPage() {
  const favorites = useFavorites();
  const [fullscreen, setFullscreen] = useState<{ text: string; rotated: boolean } | null>(null);
  const [playing, setPlaying] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const playerRef = useRef<VoicePlayer | null>(null);
  useEffect(() => () => { playerRef.current?.stop(); }, []);
  const play = async (id: string, sentence: string, mode: "dire" | "ask") => {
    playerRef.current?.stop();
    playerRef.current = null;
    if (playing === id) { setPlaying(null); return; }
    setError(null);
    setPlaying(id);
    const player = createVoicePlayer();
    playerRef.current = player;
    try {
      await player.play(sentence, () => {
        if (playerRef.current === player) window.__lovableEvents?.track?.("project.phrase_read", { mode });
      });
    } catch (err) {
      if (playerRef.current === player) setError(ttsErrorMessage(err, "La voix n'a pas pu être générée.", "fr"));
    } finally {
      if (playerRef.current === player) { playerRef.current = null; setPlaying(null); }
    }
  };
  return <div className="flex min-h-screen flex-col">
    <AppHeader /><ModeTabs active="favoris" />
    <main className="mx-auto w-full max-w-[1080px] px-5 py-8">
      <h1 className="font-display text-[36px]">Mes favoris</h1>
      <p className="mt-2 text-[19px]">Vos phrases sont conservées sur votre compte. Appuyez à nouveau sur l’étoile pour les retirer.</p>
      {favorites.pending && !favorites.items.length ? <p role="status" className="mt-8 text-[19px]">Chargement des favoris…</p> : !favorites.error && !favorites.items.length ? <p className="mt-10 text-[22px]">Aucune phrase favorite pour le moment. Ajoutez une étoile à une phrase dans « Je veux te dire » ou « Demandez-moi ».</p> : null}
      <ul className="mt-8 space-y-6">
        {favorites.items.map((item) => <li key={item.id} className="rounded-[28px] border-2 p-5 sm:p-7" style={{ background: "var(--white)" }}>
          <p className="mb-3 text-[15px]" style={{ color: "var(--muted)" }}>{item.mode === "ask" ? "Demandez-moi" : "Je veux te dire"}</p>
          <p className="font-display whitespace-pre-wrap break-words text-[28px] leading-snug sm:text-[36px]">{item.sentence}</p>
          <div className="mt-5 flex flex-wrap justify-end gap-3">
            <FavoriteStar sentence={item.sentence} mode={item.mode === "ask" ? "ask" : "dire"} />
            <button type="button" className="btn btn-secondary" onClick={() => setFullscreen({ text: item.sentence, rotated: false })}>Plein écran</button>
            <button type="button" className="btn btn-secondary" aria-label="Plein écran retourné, pour la personne en face" onClick={() => setFullscreen({ text: item.sentence, rotated: true })}><span className="inline-block rotate-180">Plein écran</span></button>
            <button type="button" className="btn btn-primary" onClick={() => void play(item.id, item.sentence, item.mode === "ask" ? "ask" : "dire")}>{playing === item.id ? "■ Stop" : "Lire"}</button>
          </div>
        </li>)}
      </ul>
      {error && <p role="alert" className="mt-4 text-[17px]">{error}</p>}
    </main>
    {fullscreen && <FullscreenReader text={fullscreen.text} startRotated={fullscreen.rotated} onClose={() => setFullscreen(null)} labelClose="Fermer" />}
  </div>;
}