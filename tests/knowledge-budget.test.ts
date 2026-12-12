import { describe, expect, it } from "vitest";
import { buildExtraKnowledge, type KnowledgeDoc } from "@/lib/knowledge-store";
import { chatRequestSchema, expandRequestSchema, MAX_CHAT_REFERENCE_CHARS, MAX_EXPAND_REFERENCE_CHARS } from "@/lib/ai-input";

const docs: KnowledgeDoc[] = [
  { id: "one", name: "Présentation", text: "a".repeat(15_243), size: 15_243, addedAt: 0 },
  { id: "two", name: "Document personnel volumineux", text: "b".repeat(297_650), size: 297_650, addedAt: 1 },
];

describe("Reference document budgets", () => {
  it("keeps expand documents inside the server limit, including headings and separators", () => {
    const extraKnowledge = buildExtraKnowledge(docs, MAX_EXPAND_REFERENCE_CHARS);
    expect(extraKnowledge.length).toBe(MAX_EXPAND_REFERENCE_CHARS);
    expect(extraKnowledge).toContain("--- DOCUMENT : Présentation ---");
    expect(extraKnowledge).toContain("--- DOCUMENT : Document personnel volumineux ---");
    expect(expandRequestSchema.safeParse({ keywords: "je boire", extraKnowledge }).success).toBe(true);
    expect(expandRequestSchema.safeParse({ keywords: "je boire", extraKnowledge: extraKnowledge + "x" }).success).toBe(false);
  });

  it("keeps chat documents inside its separate server limit, including headings and separators", () => {
    const extraKnowledge = buildExtraKnowledge(docs);
    expect(extraKnowledge.length).toBe(MAX_CHAT_REFERENCE_CHARS);
    expect(chatRequestSchema.safeParse({ messages: [{ role: "user", content: "Comment vas-tu ?" }], extraKnowledge }).success).toBe(true);
    expect(chatRequestSchema.safeParse({ messages: [{ role: "user", content: "Comment vas-tu ?" }], extraKnowledge: extraKnowledge + "x" }).success).toBe(false);
  });

  it("does not change short documents or exceed the budget with a long document name", () => {
    expect(buildExtraKnowledge([])).toBe("");
    const doc = { id: "short", name: "Note", text: "Bonjour", size: 7, addedAt: 0 };
    expect(buildExtraKnowledge([doc])).toBe("--- DOCUMENT : Note ---\nBonjour");
    expect(buildExtraKnowledge([{ ...doc, name: "x".repeat(100) }], 50).length).toBeLessThanOrEqual(50);
  });
});