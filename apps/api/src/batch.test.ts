import { expect, it } from "vitest";
import request from "supertest";
import { app } from "./app.ts";
it("resuelve lotes independientes y limita solicitudes costosas", async () => {
  const first={mode:"simple",known:{A1:1000,G:250,n:5,i:.08}};
  const second={...first,known:{...first.known,i:.12}};
  const result=await request(app).post("/api/solve/batch").send({inputs:[first,second]}).expect(200);
  expect(result.body.results[0].metrics.P).toBeGreaterThan(result.body.results[1].metrics.P);
  await request(app).post("/api/solve/batch").send({inputs:Array(41).fill(first)}).expect(422);
  await request(app).post("/api/solve/batch").send({inputs:[{mode:"simple",known:{P:1000}}]}).expect(422);
});
