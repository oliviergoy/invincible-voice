import { describe, expect, it } from "vitest";
import { mistralText } from "@/lib/server-user";

describe("mistralText", () => {
  it("keeps a plain text answer", () => {
    expect(mistralText(" Je bois. ")).toBe("Je bois.");
  });

  it("keeps only the answer when Mistral sends its reasoning first", () => {
    expect(
      mistralText([
        { type: "thinking", thinking: [{ type: "text", text: "The user wants a sentence." }] },
        { type: "text", text: "J'aimerais boire " },
        { type: "text", text: "un verre d'eau." },
      ]),
    ).toBe("J'aimerais boire un verre d'eau.");
  });

  it("returns nothing when there is only reasoning", () => {
    expect(mistralText([{ type: "thinking", thinking: [{ type: "text", text: "..." }] }])).toBe("");
    expect(mistralText(undefined)).toBe("");
  });
});
