import { it, expect, vi } from "vitest";
import { signManagement } from "../src/lib/server/management-access";

const markers = new Set<string>();
vi.mock("next/headers", () => ({ cookies: async () => ({ set: vi.fn() }) }));
vi.mock("../src/lib/server/store", () => ({
  adminClient: () => ({
    storage: {
      from: () => ({
        upload: async (name: string) => {
          if (markers.has(name))
            return { error: { message: "The resource already exists" } };
          markers.add(name);
          return { error: null };
        },
      }),
    },
  }),
}));

it("accepts an invite once without touching the workspace", async () => {
  vi.stubEnv("CRON_SECRET", "test-only-secret-0123456789-0123456789");
  const { POST } = await import("../src/app/api/access/route");
  const token = signManagement("invite", 60);
  const accept = () =>
    POST(
      new Request("https://radar.test/api/access", {
        method: "POST",
        headers: { origin: "https://radar.test", host: "radar.test" },
        body: JSON.stringify({ token }),
      }),
    );
  expect((await accept()).status).toBe(200);
  expect((await accept()).status).toBe(403);
  expect(markers.size).toBe(1);
});
