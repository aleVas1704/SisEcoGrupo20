import type { Request, Response } from "express";
import { app } from "../../server-bundle/app.cjs";

export default function handler(req: Request, res: Response) {
  const id = req.query?.id ?? new URL(req.url ?? "/", "http://localhost").pathname.split("/").pop();

  if (typeof id !== "string" || !id || id === "[id]") {
    return res.status(400).json({ error: "ID invalido" });
  }

  req.url = "/api/exercises/" + encodeURIComponent(id);
  return app(req, res);
}
