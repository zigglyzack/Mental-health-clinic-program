import { Router } from "express";
import { db } from "@workspace/db";
import { patientsTable, usersTable, sessionsTable } from "@workspace/db/schema";
import { eq, and } from "drizzle-orm";
import { requireAuth, requireRole } from "../middlewares/auth";

const router = Router();

async function buildPatientResponse(patient: typeof patientsTable.$inferSelect) {
  const allUsers = await db.select().from(usersTable);
  const userMap = new Map(allUsers.map((u) => [u.id, u]));
  const student = patient.studentId ? userMap.get(patient.studentId) : null;
  const supervisor = patient.supervisorId ? userMap.get(patient.supervisorId) : null;

  return {
    id: patient.id,
    name: patient.name,
    age: patient.age,
    phone: patient.phone,
    studentId: patient.studentId ?? null,
    studentName: student?.name ?? null,
    supervisorId: patient.supervisorId ?? null,
    supervisorName: supervisor?.name ?? null,
    createdAt: patient.createdAt.toISOString(),
  };
}

router.get("/", requireAuth, async (req, res) => {
  try {
    const userId = req.session.userId!;
    const role = req.session.userRole!;
    let patients: (typeof patientsTable.$inferSelect)[];

    if (role === "admin") {
      patients = await db.select().from(patientsTable);
    } else if (role === "student") {
      patients = await db.select().from(patientsTable).where(eq(patientsTable.studentId, userId));
    } else if (role === "supervisor") {
      const myStudents = await db.select().from(usersTable).where(
        and(eq(usersTable.role, "student"), eq(usersTable.supervisorId, userId))
      );
      const studentIds = myStudents.map((s) => s.id);
      if (studentIds.length === 0) {
        res.json([]);
        return;
      }
      const allPatients = await db.select().from(patientsTable);
      patients = allPatients.filter((p) => p.studentId && studentIds.includes(p.studentId));
    } else {
      res.json([]);
      return;
    }

    const allUsers = await db.select().from(usersTable);
    const userMap = new Map(allUsers.map((u) => [u.id, u]));

    const result = patients.map((patient) => {
      const student = patient.studentId ? userMap.get(patient.studentId) : null;
      const supervisor = patient.supervisorId ? userMap.get(patient.supervisorId) : null;
      return {
        id: patient.id,
        name: patient.name,
        age: patient.age,
        phone: patient.phone,
        studentId: patient.studentId ?? null,
        studentName: student?.name ?? null,
        supervisorId: patient.supervisorId ?? null,
        supervisorName: supervisor?.name ?? null,
        createdAt: patient.createdAt.toISOString(),
      };
    });

    res.json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/", requireRole("admin"), async (req, res) => {
  try {
    const { name, age, phone, studentId, supervisorId } = req.body;
    if (!name || !age || !phone) {
      res.status(400).json({ error: "Missing required fields" });
      return;
    }

    const [patient] = await db
      .insert(patientsTable)
      .values({
        name,
        age: parseInt(age),
        phone,
        studentId: studentId || null,
        supervisorId: supervisorId || null,
      })
      .returning();

    res.status(201).json(await buildPatientResponse(patient));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/:id", requireAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const userId = req.session.userId!;
    const role = req.session.userRole!;

    const [patient] = await db.select().from(patientsTable).where(eq(patientsTable.id, id));
    if (!patient) {
      res.status(404).json({ error: "Patient not found" });
      return;
    }

    // Access control
    if (role === "student" && patient.studentId !== userId) {
      res.status(403).json({ error: "Forbidden" });
      return;
    }
    if (role === "supervisor") {
      const myStudents = await db.select().from(usersTable).where(
        and(eq(usersTable.role, "student"), eq(usersTable.supervisorId, userId))
      );
      const studentIds = myStudents.map((s) => s.id);
      if (!patient.studentId || !studentIds.includes(patient.studentId)) {
        res.status(403).json({ error: "Forbidden" });
        return;
      }
    }

    const allUsers = await db.select().from(usersTable);
    const userMap = new Map(allUsers.map((u) => [u.id, u]));
    const student = patient.studentId ? userMap.get(patient.studentId) : null;
    const supervisor = patient.supervisorId ? userMap.get(patient.supervisorId) : null;

    const sessions = await db.select().from(sessionsTable).where(eq(sessionsTable.patientId, id));

    res.json({
      id: patient.id,
      name: patient.name,
      age: patient.age,
      phone: patient.phone,
      studentId: patient.studentId ?? null,
      studentName: student?.name ?? null,
      supervisorId: patient.supervisorId ?? null,
      supervisorName: supervisor?.name ?? null,
      createdAt: patient.createdAt.toISOString(),
      sessions: sessions.map((s) => ({
        id: s.id,
        patientId: s.patientId,
        patientName: patient.name,
        sessionDate: s.sessionDate,
        notes: s.notes ?? null,
        nextSessionDate: s.nextSessionDate ?? null,
        supervisionComment: s.supervisionComment ?? null,
        createdAt: s.createdAt.toISOString(),
      })),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/:id", requireRole("admin"), async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    await db.delete(sessionsTable).where(eq(sessionsTable.patientId, id));
    await db.delete(patientsTable).where(eq(patientsTable.id, id));
    res.json({ message: "Patient deleted" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.put("/:id", requireRole("admin"), async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const { name, age, phone, studentId, supervisorId } = req.body;

    const [patient] = await db
      .update(patientsTable)
      .set({
        ...(name && { name }),
        ...(age !== undefined && { age: parseInt(age) }),
        ...(phone && { phone }),
        studentId: studentId !== undefined ? studentId || null : undefined,
        supervisorId: supervisorId !== undefined ? supervisorId || null : undefined,
      })
      .where(eq(patientsTable.id, id))
      .returning();

    if (!patient) {
      res.status(404).json({ error: "Patient not found" });
      return;
    }

    res.json(await buildPatientResponse(patient));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
