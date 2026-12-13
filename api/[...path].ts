import type { Request, Response } from "express";
import { app } from "../api-bundle/app.mjs";

export default function handler(request: Request, response: Response) {
  const path = request.url ?? "/";

  if (path !== "/api" && !path.startsWith("/api/")) {
    request.url = path.startsWith("/")
      ? `/api${path}`
      : `/api/${path}`;
  }

  return app(request, response);
}
