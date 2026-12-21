import { createContext, useContext, useRef, useState, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { MAX_HISTORY_PHRASES, type HistoryPhrase } from "@/lib/phrase-history";
import type { Lang } from "@/lib/languages";

type NewPhrase = { mode: "dire" | "ask"; sentence: string; prompt: string };
type HistoryState = {
  items: HistoryPhrase[];
  pending: boolean;
  failed: boolean;
  add: (phrase: NewPhrase) => Promise<unknown>;
  edit: (id: string, sentence: string) => Promise<unknown>;
  clear: () => Promise<unknown>;
  retry: () => void;
};
const HistoryContext = createContext<HistoryState | null>(null);

export function PhraseHistoryProvider({ userId, children }: { userId: string; children: ReactNode }) {
  const client = useQueryClient();
  const key = ["phrase-history", userId];
  const busy = useRef(false);
  const query = useQuery({
    queryKey: key,
    queryFn: async () => {
      const { data, error } = await supabase.from("user_phrase_history").select("*")
        .eq("user_id", userId).order("position", { ascending: false }).limit(MAX_HISTORY_PHRASES);
      if (error) throw error;
      return data.reverse();
    },
  });
  const mutation = useMutation({
    mutationFn: async (action: { kind: "add"; phrase: NewPhrase } | { kind: "edit"; id: string; sentence: string } | { kind: "clear" }) => {
      if (action.kind === "add") {
        const { error } = await supabase.from("user_phrase_history").insert({ ...action.phrase, user_id: userId }).select("id");
        if (error) throw error;
      } else if (action.kind === "edit") {
        if (!action.sentence.trim()) throw new Error("Empty phrase");
        const { error } = await supabase.from("user_phrase_history").update({ sentence: action.sentence.trim(), edited: true })
          .eq("user_id", userId).eq("id", action.id).select("id").single();
        if (error) throw error;
      } else {
        const { error } = await supabase.from("user_phrase_history").delete().eq("user_id", userId);
        if (error) throw error;
      }
    },
    onSuccess: async (_, action) => {
      if (action.kind === "clear") client.setQueryData(key, []);
      await client.invalidateQueries({ queryKey: key });
    },
  });
  const run = async (action: Parameters<typeof mutation.mutateAsync>[0]) => {
    if (busy.current || query.isPending || query.isError) throw new Error("History unavailable");
    busy.current = true;
    try { return await mutation.mutateAsync(action); } finally { busy.current = false; }
  };
  return <HistoryContext.Provider value={{
    items: query.data ?? [], pending: query.isPending || mutation.isPending,
    failed: query.isError || mutation.isError,
    add: (phrase) => run({ kind: "add", phrase }),
    edit: (id, sentence) => run({ kind: "edit", id, sentence }),
    clear: () => run({ kind: "clear" }),
    retry: () => { mutation.reset(); void query.refetch(); },
  }}>{children}</HistoryContext.Provider>;
}

export function usePhraseHistory() {
  const history = useContext(HistoryContext);
  if (!history) throw new Error("PhraseHistoryProvider required");
  return history;
}

export function HistoryControls({ lang, disabled = false, onCleared }: { lang: Lang; disabled?: boolean; onCleared: () => void }) {
  const history = usePhraseHistory();
  const [confirm, setConfirm] = useState(false);
  const labels = lang === "fr" ? {
    title: "Historique", clear: "Effacer l’historique", confirm: "Confirmer l’effacement", cancel: "Annuler",
    note: "Les 50 dernières phrases des deux onglets sont conservées sur votre compte. Les favoris ne seront pas effacés.",
    error: "L’historique n’a pas pu être chargé ou enregistré. Vos phrases déjà sauvegardées sont conservées.", retry: "Réessayer l’historique",
  } : lang === "de" ? {
    title: "Verlauf", clear: "Verlauf löschen", confirm: "Löschen bestätigen", cancel: "Abbrechen",
    note: "Die letzten 50 Sätze beider Ansichten werden in Ihrem Konto gespeichert. Favoriten werden nicht gelöscht.",
    error: "Der Verlauf konnte nicht geladen oder gespeichert werden. Gespeicherte Sätze bleiben erhalten.", retry: "Verlauf erneut versuchen",
  } : {
    title: "History", clear: "Clear history", confirm: "Confirm deletion", cancel: "Cancel",
    note: "The last 50 phrases from both tabs are saved to your account. Favorites will not be deleted.",
    error: "History could not be loaded or saved. Previously saved phrases are preserved.", retry: "Retry history",
  };
  return <section aria-label={labels.title} aria-busy={disabled || history.pending} className="mt-6 rounded-2xl border-2 px-4 py-4">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 className="text-[20px] font-semibold">{labels.title} · {history.items.length} / {MAX_HISTORY_PHRASES}</h2>
      {confirm ? <div className="flex flex-wrap gap-3">
        <button type="button" className="btn btn-primary min-h-[48px]" disabled={disabled || history.pending}
          onClick={() => { void history.clear().then(() => { setConfirm(false); onCleared(); }).catch(() => {}); }}>{labels.confirm}</button>
        <button type="button" className="btn btn-secondary min-h-[48px]" disabled={history.pending} onClick={() => setConfirm(false)}>{labels.cancel}</button>
      </div> : <button type="button" className="btn btn-secondary min-h-[48px]" disabled={disabled || history.pending || history.items.length === 0} onClick={() => setConfirm(true)}>{labels.clear}</button>}
    </div>
    <p className="mt-2 text-[16px]">{labels.note}</p>
    {history.failed && <div role="alert" className="mt-3">{labels.error} <button type="button" className="btn btn-secondary" onClick={history.retry}>{labels.retry}</button></div>}
  </section>;
}