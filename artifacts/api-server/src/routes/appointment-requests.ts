import { Router } from "express";
import { db } from "@workspace/db";
import { appointmentRequestsTable, patientsTable, usersTable } from "@workspace/db/schema";
import { eq, and } from "drizzle-orm";
import { requireAuth, requirePatient, requireStaff } from "../middlewares/auth";

const router = Router();

// GET /appointment-requests — list requests (patient sees own, student sees assigned patients')
router.get("/appointment-requests", requireAuth, async (req, res) => {
  try {
    const allRequests = await db.select().from(appointmentRequestsTable);
    const allPatients = await db.select().from(patientsTable);
    const allUsers = await db.select().from(usersTable);

    const patientMap = new Map(allPatients.map((p) => [p.id, p]));
    const userMap = new Map(allUsers.map((u) => [u.id, u]));

    let filtered = allRequests;

    if (req.session.patientAccountId) {
      filtered = allRequests.filter((r) => r.patientId === req.session.patientId);
    } else {
      const role = req.session.userRole!;
      const userId = req.session.userId!;
      if (role === "student") {
        filtered = allRequests.filter((r) => r.studentId === userId);
      } else if (role === "supervisor") {
        const myStudentIds = allUsers
          .filter((u) => u.role === "student" && u.supervisorId === userId)
          .map((u) => u.id);
        filtered = allRequests.filter((r) => myStudentIds.includes(r.studentId));
      }
      // admin sees all
    }

    res.json(
      filtered
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
        .map((r) => ({
          id: r.id,
          patientId: r.patientId,
          patientName: patientMap.get(r.patientId)?.name ?? "Unknown",
          studentId: r.studentId,
          therapistName: userMap.get(r.studentId)?.name ?? "Unknown",
          requestedDate: r.requestedDate,
          reason: r.reason ?? null,
          status: r.status,
          responseNote: r.responseNote ?? null,
          createdAt: r.createdAt.toISOString(),
          updatedAt: r.updatedAt.toISOString(),
        }))
    );
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /appointment-requests — patient creates a request
router.post("/appointment-requests", requirePatient, async (req, res) => {
  try {
    const patientId = req.session.patientId!;
    const { requestedDate, reason } = req.body;
    if (!requestedDate) {
      res.status(400).json({ error: "Requested date is required" });
      return;
    }

    const [patient] = await db.select().from(patientsTable).where(eq(patientsTable.id, patientId));
    if (!patient?.studentId) {
      res.status(400).json({ error: "You have no assigned therapist. Please contact the clinic." });
      return;
    }

    const [request] = await db
      .insert(appointmentRequestsTable)
      .values({ patientId, studentId: patient.studentId, requestedDate, reason: reason || null })
      .returning();

    const therapist = (await db.select().from(usersTable).where(eq(usersTable.id, patient.studentId)))[0];

    res.status(201).json({
      id: request.id,
      patientId: request.patientId,
      patientName: patient.name,
      studentId: request.studentId,
      therapistName: therapist?.name ?? "Unknown",
      requestedDate: request.requestedDate,
      reason: request.reason ?? null,
      status: request.status,
      responseNote: request.responseNote ?? null,
      createdAt: request.createdAt.toISOString(),
      updatedAt: request.updatedAt.toISOString(),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// PUT /appointment-requests/:id — student approves or rejects
router.put("/appointment-requests/:id", requireStaff, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const userId = req.session.userId!;
    const role = req.session.userRole!;
    const { status, responseNote } = req.body;

    if (!["approved", "rejected"].includes(status)) {
      res.status(400).json({ error: "Status must be 'approved' or 'rejected'" });
      return;
    }

    const [existing] = await db.select().from(appointmentRequestsTable).where(eq(appointmentRequestsTable.id, id));
    if (!existing) {
      res.status(404).json({ error: "Request not found" });
      return;
    }

    if (role === "student" && existing.studentId !== userId) {
      res.status(403).json({ error: "Forbidden" });
      return;
    }

    const [updated] = await db
      .update(appointmentRequestsTable)
      .set({ status, responseNote: responseNote || null, updatedAt: new Date() })
      .where(eq(appointmentRequestsTable.id, id))
      .returning();

    const [patient] = await db.select().from(patientsTable).where(eq(patientsTable.id, updated.patientId));
    const [therapist] = await db.select().from(usersTable).where(eq(usersTable.id, updated.studentId));

    res.json({
      id: updated.id,
      patientId: updated.patientId,
      patientName: patient?.name ?? "Unknown",
      studentId: updated.studentId,
      therapistName: therapist?.name ?? "Unknown",
      requestedDate: updated.requestedDate,
      reason: updated.reason ?? null,
      status: updated.status,
      responseNote: updated.responseNote ?? null,
      createdAt: updated.createdAt.toISOString(),
      updatedAt: updated.updatedAt.toISOString(),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
