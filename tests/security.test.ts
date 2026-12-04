import { describe, it, expect, afterEach, vi } from "vitest";
import { localAllowed, sameOrigin, authorize } from "../src/lib/server/auth";
import { publicAddress } from "../src/lib/server/network";
describe("access boundaries", () => {
  it("rejects a loopback upstream with external host or forwarded client", () => {
    vi.stubEnv("RADAR_LOCAL_PREVIEW", "true");
    vi.stubEnv("VERCEL", "");
    expect(
      localAllowed(
        new Request("http://localhost:3000", {
          headers: { host: "public.example" },
        }),
      ),
    ).toBe(false);
    expect(
      localAllowed(
        new Request("http://localhost:3000", {
          headers: { host: "localhost:3000", "x-forwarded-for": "8.8.8.8" },
        }),
      ),
    ).toBe(false);
  });
  afterEach(() => vi.unstubAllEnvs());
  it("validates the browser origin against the actual host behind Next request normalization", () => {
    const request = new Request("http://localhost:3000/api/workspace", {
      headers: { host: "127.0.0.1:3000", origin: "http://127.0.0.1:3000" },
    });
    expect(() => sameOrigin(request)).not.toThrow();
  });
  it("rejects cross-origin writes and absent origin", () => {
    for (const origin of ["https://evil.example", "null", ""])
      expect(() =>
        sameOrigin(
          new Request("https://radar.example/api", {
            headers: { host: "radar.example", origin },
          }),
        ),
      ).toThrow();
  });
  it("never enables local preview on Vercel or non-loopback hosts", () => {
    vi.stubEnv("RADAR_LOCAL_PREVIEW", "true");
    vi.stubEnv("VERCEL", "1");
    expect(localAllowed(new Request("http://localhost:3000"))).toBe(false);
    vi.stubEnv("VERCEL", "");
    expect(localAllowed(new Request("https://radar.example"))).toBe(false);
    expect(localAllowed(new Request("http://127.0.0.1:3000"))).toBe(true);
  });
  it("fails closed without hosted credentials", async () => {
    vi.stubEnv("RADAR_LOCAL_PREVIEW", "false");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    await expect(
      authorize(new Request("https://radar.example")),
    ).rejects.toThrow();
  });
  it("rejects private, link local and mapped addresses", () => {
    for (const addr of [
      "127.0.0.1",
      "10.1.2.3",
      "172.16.0.2",
      "192.168.1.2",
      "169.254.169.254",
      "100.64.0.1",
      "::1",
      "::ffff:127.0.0.1",
      "fd00::1",
    ])
      expect(publicAddress(addr)).toBe(false);
    expect(publicAddress("8.8.8.8")).toBe(true);
  });
});
