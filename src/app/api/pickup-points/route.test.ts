import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SESSION_COOKIE, createSession } from "@/lib/admin/auth";
import { clearPickupPoints } from "@/lib/pickupPoints/store";
import { DELETE, PUT } from "./[id]/route";
import { GET as GET_PHOTO } from "./[id]/photo/route";
import { GET, POST } from "./route";

const POINT = {
  name: "Blue Shuttle stop",
  place: "Car park P1",
  instructions: "Turn left after the exit.",
  photoAlt: "",
  photo: "keep",
};
const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]).toString("base64");

function request(method: string, body?: unknown, signedIn = true) {
  return new Request("http://test/api/pickup-points", {
    method,
    headers: signedIn ? { cookie: `${SESSION_COOKIE}=${createSession()}` } : {},
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}
const context = (id: string) => ({ params: Promise.resolve({ id }) });
const list = async () => (await (await GET()).json()).points;

async function add(changes: Record<string, unknown> = {}) {
  const response = await POST(request("POST", { ...POINT, ...changes }));
  return { status: response.status, body: await response.json() };
}

describe("pickup points", () => {
  beforeEach(() => {
    vi.stubEnv("ADMIN_PASSWORD", "correct-horse-battery");
    clearPickupPoints();
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("can be added, changed and deleted when signed in", async () => {
    const { body } = await add();
    expect(await list()).toMatchObject([{ name: "Blue Shuttle stop", photo: null }]);

    await PUT(request("PUT", { ...POINT, name: "New name" }), context(body.point.id));
    expect(await list()).toMatchObject([{ id: body.point.id, name: "New name" }]);

    await DELETE(request("DELETE"), context(body.point.id));
    expect(await list()).toEqual([]);
  });

  it("can't be changed without signing in", async () => {
    const { body } = await add();
    expect((await POST(request("POST", POINT, false))).status).toBe(401);
    expect((await PUT(request("PUT", POINT, false), context(body.point.id))).status).toBe(401);
    expect((await DELETE(request("DELETE", undefined, false), context(body.point.id))).status).toBe(401);
    expect(await list()).toHaveLength(1);
  });

  it("says which fields are wrong", async () => {
    const { status, body } = await add({ name: "  ", instructions: "x".repeat(501) });
    expect(status).toBe(400);
    expect(body.errors).toMatchObject({ name: "Enter a name.", instructions: "Use at most 500 characters." });
    expect((await POST(request("POST", "not a point"))).status).toBe(400);
  });

  it("needs a description for every photo", async () => {
    expect((await add({ photo: { jpegBase64: JPEG } })).body.errors.photoAlt).toContain("Describe the photo");

    const { body } = await add({ photo: { jpegBase64: JPEG }, photoAlt: "A blue sign" });
    expect(body.point.photo.alt).toBe("A blue sign");
    // Taking the description away later isn't allowed either.
    const changed = await PUT(request("PUT", { ...POINT, photoAlt: "" }), context(body.point.id));
    expect(changed.status).toBe(400);
  });

  it("serves the photo, and removes it with the point", async () => {
    const { body } = await add({ photo: { jpegBase64: JPEG }, photoAlt: "A blue sign" });
    const photo = () => GET_PHOTO(new Request("http://test"), context(body.point.id));
    expect((await photo()).headers.get("content-type")).toBe("image/jpeg");
    await DELETE(request("DELETE"), context(body.point.id));
    expect((await photo()).status).toBe(404);
  });

  it("only accepts real JPEG photos", async () => {
    const html = Buffer.from("<script>alert(1)</script>").toString("base64");
    const { status, body } = await add({ photo: { jpegBase64: html }, photoAlt: "x" });
    expect(status).toBe(400);
    expect(body.errors.photo).toBeTruthy();
    expect(await list()).toEqual([]);
  });

  it("gives 404 for a point that doesn't exist", async () => {
    expect((await PUT(request("PUT", POINT), context("zzzzzzzzzz"))).status).toBe(404);
    expect((await DELETE(request("DELETE"), context("zzzzzzzzzz"))).status).toBe(404);
  });

  it("stops at 20 points", async () => {
    for (let i = 0; i < 20; i++) expect((await add()).status).toBe(200);
    expect((await add()).status).toBe(400);
  });

  it("never saves in memory on the live site, where it would get lost", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect((await add()).status).toBe(503);
  });
});
