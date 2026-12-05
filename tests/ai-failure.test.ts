import { describe, expect, it, vi } from "vitest";
import { aiFailure } from "@/lib/server-user";

vi.spyOn(console, "error").mockImplementation(() => {});

describe("aiFailure", () => {
  it("a refused key is reported as a refused key", () => {
    expect(aiFailure("Mistral", 401, '{"message":"Unauthorized"}').error).toBe("ai_key_rejected");
  });

  it("a valid Mistral key without an API plan is not reported as a refused key", () => {
    expect(aiFailure("Mistral", 403, '{"type":"tier_not_allowed","message":"This model is not available in your subscription tier"}').error).toBe("ai_no_plan");
    expect(aiFailure("Mistral", 402, '{"type":"billing_no_api_budget_configured","message":"You need a subscription to access this API."}').error).toBe("ai_no_plan");
  });

  it("an account out of credit is reported as out of credit", () => {
    expect(aiFailure("OpenAI", 429, '{"error":{"code":"insufficient_quota"}}').error).toBe("ai_no_credit");
  });
});
