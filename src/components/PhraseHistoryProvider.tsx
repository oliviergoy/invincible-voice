import { createContext, useContext, useRef, useState, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { DEFAULT_HISTORY_LIMIT, isHistoryLimit, type HistoryLimit, type HistoryPhrase } from "@/lib/phrase-history";
import type { Lang } from "@/lib/languages";
import { Link } from "@tanstack/react-router";

type NewPhrase = { mode: "dire" | "ask"; sentence: string; prompt: string };
type HistoryState = {
  items: HistoryPhrase[];
  limit: HistoryLimit;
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
      const { data: settings, error: settingsError } = await supabase.from("user_settings")
        .select("history_limit").eq("user_id", userId).maybeSingle();
      if (settingsError) throw settingsError;
      const storedLimit = settings?.history_limit;
      const limit = isHistoryLimit(storedLimit) ? storedLimit : DEFAULT_HISTORY_LIMIT;
      const { data, error } = await supabase.from("user_phrase_history").select("*")
        .eq("user_id", userId).order("position", { ascending: false }).limit(limit);
      if (error) throw error;
      return { items: data.reverse(), limit };
    },
  });
  const limit = query.data?.limit ?? DEFAULT_HISTORY_LIMIT;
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
      if (action.kind === "clear") client.setQueryData(key, { items: [], limit });
      await client.invalidateQueries({ queryKey: key });
    },
  });
  const run = async (action: Parameters<typeof mutation.mutateAsync>[0]) => {
    if (busy.current || query.isPending || query.isError) throw new Error("History unavailable");
    busy.current = true;
    try { return await mutation.mutateAsync(action); } finally { busy.current = false; }
  };
  return <HistoryContext.Provider value={{
    items: query.data?.items ?? [], limit, pending: query.isPending || mutation.isPending,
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

export function HistoryControls({ lang, mode, onSelect, disabled = false, onCleared }: { lang: Lang; mode: "dire" | "ask"; onSelect: (id: string) => void; disabled?: boolean; onCleared: () => void }) {
  const history = usePhraseHistory();
  const [confirm, setConfirm] = useState(false);
  const [open, setOpen] = useState(false);
  const phrases = history.items.filter((item) => item.mode === mode).slice().reverse();
  const otherCount = history.items.length - phrases.length;
  const labels = lang === "fr" ? {
    title: "Historique", clear: "Effacer", confirm: "Confirmer l’effacement", cancel: "Annuler",
    note: `Les ${history.limit} dernières phrases des deux onglets sont conservées sur votre compte. Les favoris ne seront pas effacés.`,
    error: "L’historique n’a pas pu être chargé ou enregistré. Vos phrases déjà sauvegardées sont conservées.", retry: "Réessayer l’historique",
  } : lang === "de" ? {
    title: "Verlauf", clear: "Verlauf löschen", confirm: "Löschen bestätigen", cancel: "Abbrechen",
    note: `Die letzten ${history.limit} Sätze beider Ansichten werden in Ihrem Konto gespeichert. Favoriten werden nicht gelöscht.`,
    error: "Der Verlauf konnte nicht geladen oder gespeichert werden. Gespeicherte Sätze bleiben erhalten.", retry: "Verlauf erneut versuchen",
  } : {
    title: "History", clear: "Clear history", confirm: "Confirm deletion", cancel: "Cancel",
    note: `The last ${history.limit} phrases from both tabs are saved to your account. Favorites will not be deleted.`,
    error: "History could not be loaded or saved. Previously saved phrases are preserved.", retry: "Retry history",
  };
  const view = lang === "fr" ? "Voir" : lang === "de" ? "Verlauf anzeigen" : "View history";
  const hide = lang === "fr" ? "Masquer" : lang === "de" ? "Verlauf ausblenden" : "Hide history";
  const display = lang === "fr" ? "Afficher" : lang === "de" ? "Anzeigen" : "Display";
  const empty = lang === "fr" ? "Aucune phrase enregistrée dans cet onglet pour le moment." : lang === "de" ? "In dieser Ansicht sind noch keine Sätze gespeichert." : "No phrases saved in this tab yet.";
  return <section aria-label={labels.title} aria-busy={disabled || history.pending} className="mt-6 rounded-2xl border-2 px-4 py-4">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 className="text-[20px] font-semibold">{labels.title} · {history.items.length} / {history.limit}</h2>
      <div className="ml-auto flex w-full items-stretch justify-end gap-3 sm:w-auto">
      <button type="button" className="btn btn-secondary min-h-[48px] min-w-0 flex-1 px-3 py-2 text-center sm:flex-none sm:px-5" aria-expanded={open} disabled={history.pending} onClick={() => setOpen((value) => !value)}>{open ? hide : view}</button>
      {confirm ? <div className="flex flex-wrap gap-3">
        <button type="button" className="btn btn-primary min-h-[48px]" disabled={disabled || history.pending}
          onClick={() => { void history.clear().then(() => { setConfirm(false); onCleared(); }).catch(() => {}); }}>{labels.confirm}</button>
        <button type="button" className="btn btn-secondary min-h-[48px]" disabled={history.pending} onClick={() => setConfirm(false)}>{labels.cancel}</button>
      </div> : <button type="button" className="btn btn-secondary min-h-[48px] min-w-0 flex-1 px-3 py-2 text-center sm:flex-none sm:px-5" disabled={disabled || history.pending || history.items.length === 0} onClick={() => setConfirm(true)}>{labels.clear}</button>}
      </div>
    </div>
    <p className="mt-2 text-[16px]">{labels.note}</p>
    {open && <div className="mt-4">
      {phrases.length === 0 ? <p>{empty}</p> : <ul className="max-h-[420px] space-y-3 overflow-y-auto p-1" aria-label={view}>
        {phrases.map((phrase) => <li key={phrase.id} className="min-w-0">
          <button type="button" className="block min-h-[48px] w-full rounded-2xl border-2 border-foreground bg-card px-5 py-4 text-left text-[17px] font-medium leading-relaxed whitespace-pre-wrap break-words [overflow-wrap:anywhere] focus-visible:outline-2 focus-visible:outline-offset-2" aria-label={`${display} : ${phrase.sentence}`} onClick={() => { setOpen(false); onSelect(phrase.id); }}>{phrase.sentence}</button>
        </li>)}
      </ul>}
      {otherCount > 0 && <Link to={mode === "dire" ? "/ask" : "/dire"} className="btn btn-secondary mt-3 min-h-[48px] max-w-full py-3 text-center whitespace-normal">
        {lang === "fr" ? "Voir aussi les phrases de" : lang === "de" ? "Weitere Sätze in" : "See also phrases in"} {mode === "dire" ? "Demandez-moi" : "Je veux te dire"} ({otherCount})
      </Link>}
    </div>}
    {history.failed && <div role="alert" className="mt-3">{labels.error} <button type="button" className="btn btn-secondary" onClick={history.retry}>{labels.retry}</button></div>}
  </section>;
}