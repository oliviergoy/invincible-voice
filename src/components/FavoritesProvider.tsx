import { createContext, useContext, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

type Favorite = Tables<"user_favorites">;
type FavoritesState = {
  items: Favorite[];
  pending: boolean;
  error: boolean;
  toggle: (sentence: string, mode: "dire" | "ask") => void;
  retry: () => void;
};
const FavoritesContext = createContext<FavoritesState | null>(null);

export function FavoritesProvider({ userId, children }: { userId: string; children: ReactNode }) {
  const client = useQueryClient();
  const key = ["favorites", userId];
  const query = useQuery({
    queryKey: key,
    queryFn: async () => {
      const { data, error } = await supabase.from("user_favorites").select("*").eq("user_id", userId).order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
  const mutation = useMutation({
    mutationFn: async ({ sentence, mode }: { sentence: string; mode: "dire" | "ask" }) => {
      const existing = query.data?.find((item) => item.sentence === sentence.trim());
      const result = existing
        ? await supabase.from("user_favorites").delete().eq("id", existing.id).eq("user_id", userId)
        : await supabase.from("user_favorites").insert({ sentence: sentence.trim(), mode, user_id: userId }).select("id");
      if (result.error) throw result.error;
    },
    onSuccess: async () => { await client.invalidateQueries({ queryKey: key }); },
  });
  return (
    <FavoritesContext.Provider value={{
      items: query.data ?? [],
      pending: query.isPending || mutation.isPending,
      error: query.isError || mutation.isError,
      toggle: (sentence, mode) => { if (!query.isPending && !query.isError && !mutation.isPending && sentence.trim()) mutation.mutate({ sentence, mode }); },
      retry: () => { mutation.reset(); void query.refetch(); },
    }}>
      {children}
      {(query.isError || mutation.isError) && <div role="alert" className="mx-auto my-4 max-w-[1080px] px-5 text-[17px]">Les favoris n’ont pas pu être enregistrés ou chargés. <button type="button" className="btn btn-secondary" onClick={() => { mutation.reset(); void query.refetch(); }}>Réessayer</button></div>}
    </FavoritesContext.Provider>
  );
}

export function useFavorites() {
  const context = useContext(FavoritesContext);
  if (!context) throw new Error("FavoritesProvider is required");
  return context;
}

export function FavoriteStar({ sentence, mode, lang = "fr" }: { sentence: string; mode: "dire" | "ask"; lang?: "fr" | "en" }) {
  const favorites = useFavorites();
  const selected = favorites.items.some((item) => item.sentence === sentence.trim());
  const label = lang === "fr" ? (selected ? "Retirer des favoris" : "Ajouter aux favoris") : (selected ? "Remove from favorites" : "Add to favorites");
  return <button type="button" aria-label={label} title={label} aria-pressed={selected} disabled={favorites.pending || favorites.error || !sentence.trim()} onClick={() => favorites.toggle(sentence, mode)} className="btn btn-secondary min-h-[48px] min-w-[48px] gap-2" style={selected ? { background: "var(--say)", color: "var(--ink)" } : undefined}><span aria-hidden="true" className="text-[28px] leading-none">{selected ? "★" : "☆"}</span></button>;
}