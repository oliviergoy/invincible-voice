import { describe, expect, it } from "vitest";
import { historyChatMessages, MAX_HISTORY_PHRASES, type HistoryPhrase } from "@/lib/phrase-history";
import { chatRequestSchema } from "@/lib/ai-input";

const phrase = (position: number, mode = "ask"): HistoryPhrase => ({
  id: `${position}`, user_id: "owner", position, mode,
  sentence: `Réponse ${position}`, prompt: `Question ${position}`, edited: false, created_at: "2026-12-21",
});
describe("Personal phrase history", () => {
  it("keeps a 50-phrase limit independent from model message limits", () => {
    expect(MAX_HISTORY_PHRASES).toBe(50);
    const messages = historyChatMessages(Array.from({ length: 50 }, (_, i) => phrase(i)), "Question suivante");
    expect(messages).toHaveLength(49);
    expect(messages[0]?.content).toBe("Question 26");
    expect(messages.at(-1)).toEqual({ role: "user", content: "Question suivante" });
    expect(chatRequestSchema.safeParse({ messages }).success).toBe(true);
  });
  it("does not send the other mode or empty edits to the model", () => {
    const messages = historyChatMessages([phrase(1, "dire"), { ...phrase(2), sentence: " " }, phrase(3)], "Suite");
    expect(messages.some((m) => m.content === "Réponse 1")).toBe(false);
    expect(messages.every((m) => m.content.trim())).toBe(true);
    expect(chatRequestSchema.safeParse({ messages }).success).toBe(true);
  });
  it("starts a fresh conversation after clearing", () => {
    expect(historyChatMessages([], "Bonjour")).toEqual([{ role: "user", content: "Bonjour" }]);
  });
});