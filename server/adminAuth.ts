import type { NextFunction, Request, Response } from "express";
import { config } from "./config";

export const requireAdminToken = (request: Request, response: Response, next: NextFunction) => {
  if (!config.adminToken && process.env.NODE_ENV !== "production") {
    next();
    return;
  }

  const headerToken = request.header("x-admin-token");
  const bearerToken = request.header("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  const token = headerToken ?? bearerToken;

  if (!config.adminToken || token !== config.adminToken) {
    response.status(401).json({
      success: false,
      error: "admin_auth_required",
      message: "Token admin mancante o non valido"
    });
    return;
  }

  next();
};
