import { Router } from "express";
import { db } from "@workspace/db";
import { chatMessagesTable, patientsTable, usersTable, patientAccountsTable } from "@workspace/db/schema";
import { eq, and } from "drizzle-orm";
import { requireAuth, requirePatient, requireStaff } from "../middlewares/auth";

const router = Router();

// GET /chat/:patientId — get messages (both patient and staff can access)
router.get("/chat/:patientId", requireAuth, async (req, res) => {
  try {
    const patientId = parseInt(req.params.patientId);

    // Patient can only read their own chat
    if (req.session.patientAccountId) {
      if (req.session.patientId !== patientId) {
        res.status(403).json({ error: "Forbidden" });
        return;
      }
    } else {
      // Staff: check access
      const [patient] = await db.select().from(patientsTable).where(eq(patientsTable.id, patientId));
      if (!patient) {
        res.status(404).json({ error: "Patient not found" });
        return;
      }
      const role = req.session.userRole!;
      const userId = req.session.userId!;
      if (role === "student" && patient.studentId !== userId) {
        res.status(403).json({ error: "Forbidden" });
        return;
      }
      if (role === "supervisor") {
        const myStudents = await db.select().from(usersTable).where(eq(usersTable.supervisorId, userId));
        const studentIds = myStudents.map((s) => s.id);
        if (!patient.studentId || !studentIds.includes(patient.studentId)) {
          res.status(403).json({ error: "Forbidden" });
          return;
        }
      }
    }

    const messages = await db
      .select()
      .from(chatMessagesTable)
      .where(eq(chatMessagesTable.patientId, patientId))
      .orderBy(chatMessagesTable.createdAt);

    res.json(messages.map((m) => ({
      id: m.id,
      patientId: m.patientId,
      senderId: m.senderId,
      senderType: m.senderType,
      senderName: m.senderName,
      content: m.content,
      createdAt: m.createdAt.toISOString(),
    })));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /chat/:patientId — send a message
router.post("/chat/:patientId", requireAuth, async (req, res) => {
  try {
    const patientId = parseInt(req.params.patientId);
    const { content } = req.body;
    if (!content?.trim()) {
      res.status(400).json({ error: "Message content required" });
      return;
    }

    let senderId: number;
    let senderType: string;
    let senderName: string;

    if (req.session.patientAccountId) {
      // Patient sending
      if (req.session.patientId !== patientId) {
        res.status(403).json({ error: "Forbidden" });
        return;
      }
      const [patient] = await db.select().from(patientsTable).where(eq(patientsTable.id, patientId));
      senderId = req.session.patientAccountId;
      senderType = "patient";
      senderName = patient?.name ?? "Patient";
    } else {
      // Staff sending — only assigned student therapist
      const [patient] = await db.select().from(patientsTable).where(eq(patientsTable.id, patientId));
      if (!patient) {
        res.status(404).json({ error: "Patient not found" });
        return;
      }
      const role = req.session.userRole!;
      const userId = req.session.userId!;
      if (role === "student" && patient.studentId !== userId) {
        res.status(403).json({ error: "Only the assigned therapist can chat with this patient" });
        return;
      }
      const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId));
      senderId = userId;
      senderType = "staff";
      senderName = user?.name ?? "Therapist";
    }

    const [message] = await db
      .insert(chatMessagesTable)
      .values({ patientId, senderId, senderType, senderName, content: content.trim() })
      .returning();

    res.status(201).json({
      id: message.id,
      patientId: message.patientId,
      senderId: message.senderId,
      senderType: message.senderType,
      senderName: message.senderName,
      content: message.content,
      createdAt: message.createdAt.toISOString(),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
