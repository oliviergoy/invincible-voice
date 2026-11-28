import { supabase } from "@/integrations/supabase/client";

/** fetch() that attaches the signed-in user's session to our own API routes. */
export async function authFetch(input: string, init: RequestInit = {}) {
  const { data } = await supabase.auth.getSession();
  const headers = new Headers(init.headers);
  if (data.session) headers.set("authorization", `Bearer ${data.session.access_token}`);
  return fetch(input, { ...init, headers });
}

export const ERROR_HINTS: Record<string, string> = {
  no_ai_key: "Ajoutez votre clé Claude, ChatGPT ou Mistral dans les Paramètres (⚙).",
  no_voice: "Ajoutez votre clé et votre voix dans les Paramètres (⚙).",
  voice_text_too_long:
    "Ce message dépasse 1 500 caractères, la limite de l'offre gratuite Gradium. Raccourcissez-le ou passez à une offre payante.",
  ai_error:
    "Le service d'IA a refusé la demande. Vérifiez votre clé et votre crédit chez ce service, puis dans les Paramètres (⚙).",
};
