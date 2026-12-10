import request from "supertest";
import { describe, expect, it } from "vitest";
import { app } from "./app.ts";

describe("API EcoSeries", () => {
  it("sirve salud y los recursos compartidos", async () => {
    await request(app).get("/api/health").expect(200).expect(({ body }) => expect(body.service).toBe("api"));
    await request(app).get("/api/exercises").expect(200).expect(({ body }) => {
      expect(body).toHaveLength(16);
      expect(body[0]).not.toHaveProperty("input");
    });
    await request(app).get("/api/exercises/r-1").expect(200).expect(({ body }) => expect(body.input.known.A1).toBe(1000));
    await request(app).get("/api/exercises/inexistente").expect(404);
    await request(app).get("/api/dictionary").expect(200).expect(({ body }) => expect(body.some((row: { symbol: string }) => row.symbol === "G")).toBe(true));
    await request(app).get("/api/formulas").expect(200).expect(({ body }) => expect(body.length).toBeGreaterThan(5));
  });
  it("valida JSON y devuelve errores estructurados", async () => {
    await request(app).post("/api/solve").send("sin JSON").expect(415);
    await request(app).post("/api/solve").type("json").send("{").expect(400);
    await request(app).post("/api/solve").send({ mode: "simple", known: { n: 0 } }).expect(422);
    await request(app).post("/api/solve").send({ mode: "simple", extra: "x".repeat(103000) }).expect(413);
  });
  it("distingue datos parciales, contradicción y solución", async () => {
    await request(app).post("/api/solve").send({ mode: "simple", known: { A1: null } }).expect(200)
      .expect(({ body }) => expect(body.status).toBe("insufficient"));
    await request(app).post("/api/solve").send({ mode: "simple", known: { A1: 20, G: 0, Xn: 200 } }).expect(200)
      .expect(({ body }) => expect(body.status).toBe("inconsistent"));
    await request(app).post("/api/solve").send({ mode: "simple", known: { A1: 40, G: 20, n: 3, i: 0 }, target: "P" }).expect(200)
      .expect(({ body }) => expect(body.derived.P).toBe(180));
  });
});
