import { describe, it, expect, vi, afterEach } from "vitest";
import {
  signManagement,
  verifyManagement,
} from "../src/lib/server/management-access";
import { authorize } from "../src/lib/server/auth";
const secret = "test-only-strong-secret-key-000000000000";
afterEach(() => {
  vi.unstubAllEnvs();
  vi.useRealTimers();
});
describe("invitation credentials", () => {
  it("separates invitation and session, rejects tampering, suffixes, expired tokens and wrong keys", () => {
    const token = signManagement("invite", 60, secret);
    expect(verifyManagement(token, "invite", secret)).toBeTruthy();
    for (const invalid of [token + "x", token + ".extra", "x" + token])
      expect(verifyManagement(invalid, "invite", secret)).toBeNull();
    expect(verifyManagement(token, "session", secret)).toBeNull();
    expect(verifyManagement(token, "invite", secret + "other")).toBeNull();
    vi.useFakeTimers();
    vi.setSystemTime(Date.now() + 61000);
    expect(verifyManagement(token, "invite", secret)).toBeNull();
  });
  it("requires a strong server secret and never accepts an invitation as an admin cookie", async () => {
    expect(() => signManagement("session", 60, "short")).toThrow();
    vi.stubEnv("RADAR_SESSION_SECRET", secret);
    vi.stubEnv("RADAR_PUBLIC_ACCESS", "false");
    vi.stubEnv("RADAR_LOCAL_PREVIEW", "false");
    vi.stubEnv("RADAR_LOGIN_PROVIDER", "invite");
    await expect(
      authorize(
        new Request("https://radar.example", {
          headers: {
            cookie: "radar-management=" + signManagement("invite", 60),
          },
        }),
        true,
        true,
      ),
    ).rejects.toThrow();
    const actor = await authorize(
      new Request("https://radar.example", {
        headers: {
          cookie: "radar-management=" + signManagement("session", 60),
        },
      }),
      true,
      true,
    );
    expect(actor.role).toBe("admin");
    expect(actor.local).toBe(false);
  });
});
