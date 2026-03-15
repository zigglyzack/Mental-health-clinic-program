import { Router } from "express";
import bcrypt from "bcryptjs";
import { db } from "@workspace/db";
import { usersTable, patientAccountsTable, patientsTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import { requireAuth, requirePatient } from "../middlewares/auth";

const router = Router();

router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      res.status(400).json({ error: "Email and password required" });
      return;
    }

    const [user] = await db.select().from(usersTable).where(eq(usersTable.email, email));
    if (!user) {
      res.status(401).json({ error: "Invalid credentials" });
      return;
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      res.status(401).json({ error: "Invalid credentials" });
      return;
    }

    req.session.userId = user.id;
    req.session.userRole = user.role;

    let supervisorName: string | null = null;
    if (user.supervisorId) {
      const [sup] = await db.select().from(usersTable).where(eq(usersTable.id, user.supervisorId));
      supervisorName = sup?.name ?? null;
    }

    res.json({
      message: "Login successful",
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        supervisorId: user.supervisorId ?? null,
        supervisorName,
        createdAt: user.createdAt.toISOString(),
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Patient login
router.post("/patient-login", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      res.status(400).json({ error: "Email and password required" });
      return;
    }

    const [account] = await db.select().from(patientAccountsTable).where(eq(patientAccountsTable.email, email));
    if (!account) {
      res.status(401).json({ error: "Invalid credentials" });
      return;
    }

    const valid = await bcrypt.compare(password, account.passwordHash);
    if (!valid) {
      res.status(401).json({ error: "Invalid credentials" });
      return;
    }

    const [patient] = await db.select().from(patientsTable).where(eq(patientsTable.id, account.patientId));
    if (!patient) {
      res.status(401).json({ error: "Patient record not found" });
      return;
    }

    req.session.patientAccountId = account.id;
    req.session.patientId = patient.id;
    req.session.userRole = "patient";

    const therapist = patient.studentId
      ? (await db.select().from(usersTable).where(eq(usersTable.id, patient.studentId)))[0]
      : null;

    res.json({
      message: "Login successful",
      patient: {
        id: patient.id,
        name: patient.name,
        age: patient.age,
        phone: patient.phone,
        email: account.email,
        studentId: patient.studentId ?? null,
        therapistName: therapist?.name ?? null,
        role: "patient" as const,
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Patient me endpoint
router.get("/patient-me", requirePatient, async (req, res) => {
  try {
    const [patient] = await db.select().from(patientsTable).where(eq(patientsTable.id, req.session.patientId!));
    if (!patient) {
      res.status(401).json({ error: "Not authenticated" });
      return;
    }

    const [account] = await db.select().from(patientAccountsTable).where(eq(patientAccountsTable.id, req.session.patientAccountId!));
    const therapist = patient.studentId
      ? (await db.select().from(usersTable).where(eq(usersTable.id, patient.studentId)))[0]
      : null;

    res.json({
      id: patient.id,
      name: patient.name,
      age: patient.age,
      phone: patient.phone,
      email: account?.email ?? "",
      studentId: patient.studentId ?? null,
      therapistName: therapist?.name ?? null,
      role: "patient" as const,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/logout", (req, res) => {
  req.session.destroy(() => {
    res.json({ message: "Logged out" });
  });
});

router.get("/me", requireAuth, async (req, res) => {
  try {
    // If patient session, redirect to patient-me data
    if (req.session.patientAccountId && !req.session.userId) {
      const [patient] = await db.select().from(patientsTable).where(eq(patientsTable.id, req.session.patientId!));
      const [account] = await db.select().from(patientAccountsTable).where(eq(patientAccountsTable.id, req.session.patientAccountId));
      const therapist = patient?.studentId
        ? (await db.select().from(usersTable).where(eq(usersTable.id, patient.studentId)))[0]
        : null;
      res.json({
        id: patient?.id,
        name: patient?.name ?? "",
        age: patient?.age,
        phone: patient?.phone ?? "",
        email: account?.email ?? "",
        studentId: patient?.studentId ?? null,
        therapistName: therapist?.name ?? null,
        role: "patient" as const,
        createdAt: patient?.createdAt?.toISOString() ?? "",
      });
      return;
    }

    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, req.session.userId!));
    if (!user) {
      res.status(401).json({ error: "Not authenticated" });
      return;
    }

    let supervisorName: string | null = null;
    if (user.supervisorId) {
      const [sup] = await db.select().from(usersTable).where(eq(usersTable.id, user.supervisorId));
      supervisorName = sup?.name ?? null;
    }

    res.json({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      supervisorId: user.supervisorId ?? null,
      supervisorName,
      createdAt: user.createdAt.toISOString(),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
