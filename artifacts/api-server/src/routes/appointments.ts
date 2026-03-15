import { Router } from "express";
import { db } from "@workspace/db";
import { patientsTable, usersTable, sessionsTable } from "@workspace/db/schema";
import { eq, and, isNotNull, gte } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth";

const router = Router();

// GET /appointments/upcoming - role-scoped upcoming appointments
router.get("/appointments/upcoming", requireAuth, async (req, res) => {
  try {
    const userId = req.session.userId!;
    const role = req.session.userRole!;
    const now = new Date().toISOString().split("T")[0]; // YYYY-MM-DD to match stored text format

    // Fetch all sessions with a future nextSessionDate
    const allSessions = await db
      .select()
      .from(sessionsTable)
      .where(and(isNotNull(sessionsTable.nextSessionDate), gte(sessionsTable.nextSessionDate, now)));

    // Fetch related patients
    const allPatients = await db.select().from(patientsTable);
    const allUsers = await db.select().from(usersTable);

    const patientMap = new Map(allPatients.map((p) => [p.id, p]));
    const userMap = new Map(allUsers.map((u) => [u.id, u]));

    // Determine accessible patient IDs based on role
    let accessiblePatientIds: Set<number>;

    if (role === "admin") {
      accessiblePatientIds = new Set(allPatients.map((p) => p.id));
    } else if (role === "student") {
      accessiblePatientIds = new Set(
        allPatients.filter((p) => p.studentId === userId).map((p) => p.id)
      );
    } else if (role === "supervisor") {
      const myStudentIds = allUsers
        .filter((u) => u.role === "student" && u.supervisorId === userId)
        .map((u) => u.id);
      accessiblePatientIds = new Set(
        allPatients
          .filter((p) => p.studentId !== null && myStudentIds.includes(p.studentId))
          .map((p) => p.id)
      );
    } else {
      accessiblePatientIds = new Set();
    }

    const appointments = allSessions
      .filter((s) => accessiblePatientIds.has(s.patientId))
      .sort((a, b) =>
        new Date(a.nextSessionDate!).getTime() - new Date(b.nextSessionDate!).getTime()
      )
      .map((s) => {
        const patient = patientMap.get(s.patientId);
        const student = patient?.studentId ? userMap.get(patient.studentId) : null;
        const supervisor = patient?.supervisorId ? userMap.get(patient.supervisorId) : null;
        return {
          sessionId: s.id,
          patientId: s.patientId,
          patientName: patient?.name ?? "Unknown",
          studentId: patient?.studentId ?? null,
          studentName: student?.name ?? null,
          supervisorName: supervisor?.name ?? null,
          lastSessionDate: s.sessionDate,
          nextSessionDate: s.nextSessionDate!,
          notes: s.notes ?? null,
        };
      });

    res.json(appointments);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
