import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DELETE, POST } from "@/app/api/admin/session/route";
import { SESSION_SECONDS, clearAttempts, createSession, sessionIsValid } from "./auth";

const PASSWORD = "correct-horse-battery";

function signIn(password: unknown, visitor = "1.1.1.1") {
  return POST(
    new Request("http://test/api/admin/session", {
      method: "POST",
      headers: { "x-forwarded-for": visitor },
      body: JSON.stringify({ password }),
    }),
  );
}

describe("CMS sign-in", () => {
  beforeEach(() => {
    vi.stubEnv("ADMIN_PASSWORD", PASSWORD);
    clearAttempts();
  });
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("gives a safe cookie for the right password only", async () => {
    const good = await signIn(PASSWORD);
    expect(good.status).toBe(200);
    expect(good.headers.get("set-cookie")).toMatch(/HttpOnly; SameSite=Strict/);

    for (const wrong of ["wrong-password", "", null, 42, { a: 1 }]) {
      const response = await signIn(wrong);
      expect(response.status).toBe(401);
      expect(response.headers.get("set-cookie")).toBeNull();
    }
  });

  it("stops guessing after 10 tries, for that visitor only", async () => {
    for (let i = 0; i < 10; i++) expect((await signIn("guess")).status).toBe(401);
    expect((await signIn(PASSWORD)).status).toBe(429);
    expect((await signIn(PASSWORD, "2.2.2.2")).status).toBe(200);
  });

  it("marks the cookie Secure on the live site", async () => {
    vi.stubEnv("NODE_ENV", "production");
    expect((await signIn(PASSWORD)).headers.get("set-cookie")).toContain("; Secure");
  });

  it("is closed when the password is missing or too short", async () => {
    for (const password of ["", "short"]) {
      vi.stubEnv("ADMIN_PASSWORD", password);
      expect((await signIn(password)).status).toBe(503);
      expect(sessionIsValid("anything.anything")).toBe(false);
    }
  });

  it("rejects changed, made-up and old sessions", () => {
    const now = Date.now();
    const session = createSession(now);
    expect(sessionIsValid(session, now)).toBe(true);
    expect(sessionIsValid(session, now + SESSION_SECONDS * 1000 + 1)).toBe(false);

    const [expires, signature] = session.split(".");
    expect(sessionIsValid(`${Number(expires) + 1}.${signature}`, now)).toBe(false);
    expect(sessionIsValid(`${expires}.`, now)).toBe(false);
    expect(sessionIsValid("", now)).toBe(false);
    expect(sessionIsValid(undefined, now)).toBe(false);

    vi.stubEnv("ADMIN_PASSWORD", "a-new-password-now"); // a new password signs everyone out
    expect(sessionIsValid(session, now)).toBe(false);
  });

  it("signs out by removing the cookie", () => {
    expect(DELETE().headers.get("set-cookie")).toContain("Max-Age=0");
  });
});
