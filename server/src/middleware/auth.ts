import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET || "dev-secret-change-me";

export interface AuthedRequest extends Request {
  userId?: number;
  username?: string;
}

function readToken(req: Request): { userId: number; username: string } | null {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) return null;
  try {
    return jwt.verify(header.slice(7), JWT_SECRET) as { userId: number; username: string };
  } catch {
    return null;
  }
}

export function optionalAuth(req: AuthedRequest, _res: Response, next: NextFunction) {
  const payload = readToken(req);
  if (payload) {
    req.userId = payload.userId;
    req.username = payload.username;
  }
  next();
}

export function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const payload = readToken(req);
  if (!payload) {
    res.status(401).json({ error: "Authentication required" });
    return;
  }
  req.userId = payload.userId;
  req.username = payload.username;
  next();
}

export function signToken(userId: number, username: string): string {
  return jwt.sign({ userId, username }, JWT_SECRET, { expiresIn: "30d" });
}
