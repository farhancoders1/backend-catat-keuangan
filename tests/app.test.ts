import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/app";

const app = createApp();

describe("API dasar", () => {
  it("GET /health", async () => {
    const res = await request(app).get("/health");
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("ok");
  });

  it("endpoint privat menolak tanpa token", async () => {
    const res = await request(app).get("/api/v1/transactions");
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe("UNAUTHORIZED");
  });

  it("register menolak input tidak valid", async () => {
    const res = await request(app).post("/api/v1/auth/register").send({ email: "x", password: "123" });
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("endpoint tidak dikenal -> 404", async () => {
    const res = await request(app).get("/nope");
    expect(res.status).toBe(404);
  });
});
