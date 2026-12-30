import { beforeEach, describe, expect, it, vi } from "vitest";

const getUserContext = vi.fn();
vi.mock("@/lib/server-user", () => ({ getUserContext }));

const { Route } = await import("@/routes/api/guide");
type Get = (input: { request: Request }) => Promise<Response>;
const get = () => {
  const { handlers } = Route.options.server as unknown as { handlers: { GET: Get } };
  return handlers.GET({ request: new Request("http://localhost/api/guide") });
};

describe("Guide route", () => {
  beforeEach(() => getUserContext.mockReset());

  it("gives a visitor without a session none of the guide", async () => {
    getUserContext.mockResolvedValue(Response.json({ error: "unauthorized" }, { status: 401 }));
    const response = await get();
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: "unauthorized" });
  });

  it("gives a signed-in user the whole guide", async () => {
    getUserContext.mockResolvedValue({ userId: "someone" });
    const { html } = (await (await get()).json()) as { html: string };
    expect(html).toContain("Prise en mains en 30 minutes chrono");
    expect(html).toContain('id="guide-10"');
    expect(html).toContain("data-guide-pdf");
  });
});
