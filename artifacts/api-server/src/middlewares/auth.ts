import { Request, Response, NextFunction } from "express";

declare module "express-session" {
  interface SessionData {
    userId: number;
    userRole: string;
    patientAccountId: number;
    patientId: number;
  }
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (!req.session.userId && !req.session.patientAccountId) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }
  next();
}

export function requireRole(...roles: string[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.session.userId && !req.session.patientAccountId) {
      res.status(401).json({ error: "Not authenticated" });
      return;
    }
    const role = req.session.userRole || (req.session.patientAccountId ? "patient" : "");
    if (!roles.includes(role)) {
      res.status(403).json({ error: "Forbidden" });
      return;
    }
    next();
  };
}

export function requirePatient(req: Request, res: Response, next: NextFunction) {
  if (!req.session.patientAccountId) {
    res.status(401).json({ error: "Not authenticated as patient" });
    return;
  }
  next();
}

export function requireStaff(req: Request, res: Response, next: NextFunction) {
  if (!req.session.userId) {
    res.status(401).json({ error: "Staff authentication required" });
    return;
  }
  next();
}
