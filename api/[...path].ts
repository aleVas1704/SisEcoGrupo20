import type { Request, Response } from "express";
import { app } from "../server-bundle/app.cjs";

export default function handler(request: Request, response: Response) {
  const path = request.url ?? "/";

  if (path !== "/api" && !path.startsWith("/api/")) {
    request.url = path.startsWith("/")
      ? `/api${path}`
      : `/api/${path}`;
  }

  return app(request, response);
}
