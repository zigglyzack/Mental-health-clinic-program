import { Router } from "express";
import bcrypt from "bcryptjs";
import { db } from "@workspace/db";
import { patientAccountsTable, patientsTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import { requireRole } from "../middlewares/auth";

const router = Router();

// POST /patient-accounts — admin creates login for a patient
router.post("/patient-accounts", requireRole("admin"), async (req, res) => {
  try {
    const { patientId, email, password } = req.body;
    if (!patientId || !email || !password) {
      res.status(400).json({ error: "patientId, email, and password are required" });
      return;
    }
    if (password.length < 6) {
      res.status(400).json({ error: "Password must be at least 6 characters" });
      return;
    }

    const [patient] = await db.select().from(patientsTable).where(eq(patientsTable.id, patientId));
    if (!patient) {
      res.status(404).json({ error: "Patient not found" });
      return;
    }

    const existing = await db.select().from(patientAccountsTable).where(eq(patientAccountsTable.patientId, patientId));
    if (existing.length > 0) {
      // Update credentials
      const passwordHash = await bcrypt.hash(password, 10);
      const [updated] = await db
        .update(patientAccountsTable)
        .set({ email, passwordHash })
        .where(eq(patientAccountsTable.patientId, patientId))
        .returning();
      res.json({ message: "Patient portal credentials updated", patientId: updated.patientId, email: updated.email });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const [account] = await db
      .insert(patientAccountsTable)
      .values({ patientId, email, passwordHash })
      .returning();

    res.status(201).json({ message: "Patient portal access created", patientId: account.patientId, email: account.email });
  } catch (err: any) {
    if (err.code === "23505") {
      res.status(400).json({ error: "Email already in use" });
      return;
    }
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /patient-accounts/:patientId — check if patient has portal access
router.get("/patient-accounts/:patientId", requireRole("admin"), async (req, res) => {
  try {
    const patientId = parseInt(req.params.patientId);
    const [account] = await db.select().from(patientAccountsTable).where(eq(patientAccountsTable.patientId, patientId));
    if (!account) {
      res.json({ hasAccount: false, email: null });
      return;
    }
    res.json({ hasAccount: true, email: account.email });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
