import { supabase } from "@/integrations/supabase/client";
import { MAX_CHAT_REFERENCE_CHARS } from "@/lib/ai-input";

export type KnowledgeDoc = {
  id: string;
  name: string;
  text: string;
  addedAt: number;
  size: number;
};

export async function loadDocs(): Promise<KnowledgeDoc[]> {
  const { data } = await supabase
    .from("user_documents")
    .select("id,name,text,size,created_at")
    .order("created_at");
  return (data ?? []).map((d) => ({
    id: d.id,
    name: d.name,
    text: d.text,
    size: d.size,
    addedAt: new Date(d.created_at).getTime(),
  }));
}

export async function addDoc(doc: { name: string; text: string; size: number }) {
  const { error } = await supabase.from("user_documents").insert(doc);
  if (error) throw error;
}

export async function deleteDoc(id: string) {
  await supabase.from("user_documents").delete().eq("id", id);
}

export async function deleteAllDocs(ids: string[]) {
  if (ids.length) await supabase.from("user_documents").delete().in("id", ids);
}

export function buildExtraKnowledge(docs: KnowledgeDoc[], maxChars = MAX_CHAT_REFERENCE_CHARS): string {
  if (!docs.length) return "";
  let total = 0;
  const parts: string[] = [];
  for (const d of docs) {
    const separator = parts.length ? "\n\n" : "";
    const heading = `--- DOCUMENT : ${d.name} ---\n`;
    const remaining = maxChars - total - separator.length - heading.length;
    if (remaining <= 0) break;
    const slice = d.text.length > remaining ? d.text.slice(0, remaining) : d.text;
    parts.push(heading + slice);
    total += separator.length + heading.length + slice.length;
  }
  return parts.join("\n\n");
}

export async function getExtraKnowledge(maxChars = MAX_CHAT_REFERENCE_CHARS): Promise<string> {
  return buildExtraKnowledge(await loadDocs(), maxChars);
}
