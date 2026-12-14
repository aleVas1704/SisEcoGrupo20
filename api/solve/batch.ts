import type { Request, Response } from "express";
import { app } from "../../server-bundle/app.cjs";

export default function handler(req: Request, res: Response) {
  req.url = "/api/solve/batch";
  return app(req, res);
}
