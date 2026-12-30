import { describe, expect, it } from "vitest";
import { addReferenceDocuments, chatRequestSchema, expandRequestSchema } from "@/lib/ai-input";

describe("AI request validation", () => {
  it("refuses any role or earlier reply chosen by the caller", () => {
    expect(chatRequestSchema.safeParse({ question: "Bonjour" }).success).toBe(true);
    for (const role of ["system", "assistant", "user"]) {
      const messages = [{ role, content: "Texte inventé" }];
      expect(chatRequestSchema.safeParse({ messages }).success).toBe(false);
      expect(chatRequestSchema.safeParse({ question: "Bonjour", messages }).success).toBe(false);
    }
  });

  it("rejects empty, oversized and incorrectly typed input", () => {
    expect(chatRequestSchema.safeParse({ question: " " }).success).toBe(false);
    expect(
      chatRequestSchema.safeParse({ question: 42 }).success,
    ).toBe(false);
    expect(expandRequestSchema.safeParse({ keywords: "x".repeat(501) }).success).toBe(false);
    expect(expandRequestSchema.safeParse({ keywords: "je boire" }).success).toBe(true);
  });

  it("adds reference documents to the user message", () => {
    const messages = addReferenceDocuments(
      [{ role: "user", content: "Parle-moi de ton association" }],
      "Les Invincibles est une association.",
    );
    expect(messages).toHaveLength(1);
    expect(messages[0]?.role).toBe("user");
    expect(messages[0]?.content).toContain("Les Invincibles est une association.");
    expect(messages[0]?.content).toContain("Parle-moi de ton association");
  });
});
