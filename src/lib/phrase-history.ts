import type { Tables } from "@/integrations/supabase/types";
import { MAX_CHAT_MESSAGES, MAX_CHAT_MESSAGE_CHARS, type ConversationMessage } from "@/lib/ai-input";

export const MAX_HISTORY_PHRASES = 50;
export type HistoryPhrase = Tables<"user_phrase_history">;

/** Only valid saved turns go back to the model; leave room for the new question. */
export function historyChatMessages(items: HistoryPhrase[], question: string): ConversationMessage[] {
  const turns: ConversationMessage[] = items.filter((item) => item.mode === "ask")
    .flatMap((item): ConversationMessage[] => [
      ...(item.prompt.trim() ? [{ role: "user" as const, content: item.prompt.trim() }] : []),
      { role: "assistant", content: item.sentence.trim() },
    ]).filter((item) => item.content.length > 0 && item.content.length <= MAX_CHAT_MESSAGE_CHARS);
  const recent = turns.slice(-(MAX_CHAT_MESSAGES - 2));
  while (recent[0]?.role === "assistant") recent.shift();
  return [...recent, { role: "user", content: question.trim() }];
}