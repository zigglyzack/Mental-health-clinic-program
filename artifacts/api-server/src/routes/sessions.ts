import { Router } from "express";
import { db } from "@workspace/db";
import { patientsTable, usersTable, sessionsTable } from "@workspace/db/schema";
import { eq, and } from "drizzle-orm";
import { requireAuth, requireRole } from "../middlewares/auth";

const router = Router();

async function canAccessPatient(userId: number, role: string, patientId: number): Promise<boolean> {
  const [patient] = await db.select().from(patientsTable).where(eq(patientsTable.id, patientId));
  if (!patient) return false;
  if (role === "admin") return true;
  if (role === "student") return patient.studentId === userId;
  if (role === "supervisor") {
    const myStudents = await db.select().from(usersTable).where(
      and(eq(usersTable.role, "student"), eq(usersTable.supervisorId, userId))
    );
    const studentIds = myStudents.map((s) => s.id);
    return !!patient.studentId && studentIds.includes(patient.studentId);
  }
  return false;
}

function formatSession(s: typeof sessionsTable.$inferSelect, patientName: string) {
  return {
    id: s.id,
    patientId: s.patientId,
    patientName,
    sessionDate: s.sessionDate,
    notes: s.notes ?? null,
    nextSessionDate: s.nextSessionDate ?? null,
    supervisionComment: s.supervisionComment ?? null,
    createdAt: s.createdAt.toISOString(),
  };
}

// GET /patients/:id/sessions
router.get("/patients/:id/sessions", requireAuth, async (req, res) => {
  try {
    const patientId = parseInt(req.params.id);
    const userId = req.session.userId!;
    const role = req.session.userRole!;

    if (!(await canAccessPatient(userId, role, patientId))) {
      res.status(403).json({ error: "Forbidden" });
      return;
    }

    const [patient] = await db.select().from(patientsTable).where(eq(patientsTable.id, patientId));
    const sessions = await db.select().from(sessionsTable).where(eq(sessionsTable.patientId, patientId));

    res.json(sessions.map((s) => formatSession(s, patient.name)));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /patients/:id/sessions
router.post("/patients/:id/sessions", requireRole("student"), async (req, res) => {
  try {
    const patientId = parseInt(req.params.id);
    const userId = req.session.userId!;

    const [patient] = await db.select().from(patientsTable).where(eq(patientsTable.id, patientId));
    if (!patient || patient.studentId !== userId) {
      res.status(403).json({ error: "Forbidden" });
      return;
    }

    const { sessionDate, notes, nextSessionDate } = req.body;
    if (!sessionDate) {
      res.status(400).json({ error: "Session date required" });
      return;
    }

    const [session] = await db
      .insert(sessionsTable)
      .values({ patientId, sessionDate, notes: notes || null, nextSessionDate: nextSessionDate || null })
      .returning();

    res.status(201).json(formatSession(session, patient.name));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /sessions/:id
router.get("/sessions/:id", requireAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const [session] = await db.select().from(sessionsTable).where(eq(sessionsTable.id, id));
    if (!session) {
      res.status(404).json({ error: "Session not found" });
      return;
    }

    const userId = req.session.userId!;
    const role = req.session.userRole!;

    if (!(await canAccessPatient(userId, role, session.patientId))) {
      res.status(403).json({ error: "Forbidden" });
      return;
    }

    const [patient] = await db.select().from(patientsTable).where(eq(patientsTable.id, session.patientId));
    res.json(formatSession(session, patient.name));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// PUT /sessions/:id
router.put("/sessions/:id", requireRole("student"), async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const userId = req.session.userId!;

    const [existingSession] = await db.select().from(sessionsTable).where(eq(sessionsTable.id, id));
    if (!existingSession) {
      res.status(404).json({ error: "Session not found" });
      return;
    }

    const [patient] = await db.select().from(patientsTable).where(eq(patientsTable.id, existingSession.patientId));
    if (!patient || patient.studentId !== userId) {
      res.status(403).json({ error: "Forbidden" });
      return;
    }

    const { sessionDate, notes, nextSessionDate } = req.body;
    const [session] = await db
      .update(sessionsTable)
      .set({
        ...(sessionDate && { sessionDate }),
        notes: notes !== undefined ? notes || null : undefined,
        nextSessionDate: nextSessionDate !== undefined ? nextSessionDate || null : undefined,
      })
      .where(eq(sessionsTable.id, id))
      .returning();

    res.json(formatSession(session, patient.name));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /sessions/:id/comment
router.post("/sessions/:id/comment", requireRole("supervisor"), async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const userId = req.session.userId!;

    const [existingSession] = await db.select().from(sessionsTable).where(eq(sessionsTable.id, id));
    if (!existingSession) {
      res.status(404).json({ error: "Session not found" });
      return;
    }

    if (!(await canAccessPatient(userId, "supervisor", existingSession.patientId))) {
      res.status(403).json({ error: "Forbidden" });
      return;
    }

    const { comment } = req.body;
    if (!comment) {
      res.status(400).json({ error: "Comment required" });
      return;
    }

    const [session] = await db
      .update(sessionsTable)
      .set({ supervisionComment: comment })
      .where(eq(sessionsTable.id, id))
      .returning();

    const [patient] = await db.select().from(patientsTable).where(eq(patientsTable.id, session.patientId));
    res.json(formatSession(session, patient.name));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
