import { db } from "@workspace/db";
import { usersTable, patientsTable, sessionsTable } from "@workspace/db/schema";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";

async function seed() {
  const existing = await db.select().from(usersTable).where(eq(usersTable.email, "admin@clinic.edu"));
  if (existing.length > 0) {
    console.log("Database already seeded.");
    process.exit(0);
  }

  const adminHash = await bcrypt.hash("admin123", 10);
  const supervisorHash = await bcrypt.hash("supervisor123", 10);
  const studentHash = await bcrypt.hash("student123", 10);

  const [admin] = await db
    .insert(usersTable)
    .values({ name: "Dr. Admin Manager", email: "admin@clinic.edu", passwordHash: adminHash, role: "admin" })
    .returning();

  const [supervisor] = await db
    .insert(usersTable)
    .values({ name: "Dr. Sarah Johnson", email: "supervisor@clinic.edu", passwordHash: supervisorHash, role: "supervisor" })
    .returning();

  const [student] = await db
    .insert(usersTable)
    .values({ name: "Alex Thompson", email: "student@clinic.edu", passwordHash: studentHash, role: "student", supervisorId: supervisor.id })
    .returning();

  const [patient1] = await db
    .insert(patientsTable)
    .values({ name: "Emily Chen", age: 20, phone: "555-0101", studentId: student.id, supervisorId: supervisor.id })
    .returning();

  const [patient2] = await db
    .insert(patientsTable)
    .values({ name: "Marcus Rivera", age: 22, phone: "555-0102", studentId: student.id, supervisorId: supervisor.id })
    .returning();

  await db.insert(sessionsTable).values({
    patientId: patient1.id,
    sessionDate: "2026-03-01",
    notes: "Initial intake session. Patient reports anxiety and academic stress. Discussed coping strategies and breathing exercises.",
    nextSessionDate: "2026-03-15",
  });

  await db.insert(sessionsTable).values({
    patientId: patient1.id,
    sessionDate: "2026-03-15",
    notes: "Follow-up session. Patient showing improvement. Practiced mindfulness techniques and reviewed homework assignments.",
    nextSessionDate: "2026-03-29",
    supervisionComment: "Good session notes. Consider exploring family dynamics and social support network in the next session.",
  });

  await db.insert(sessionsTable).values({
    patientId: patient2.id,
    sessionDate: "2026-03-05",
    notes: "First session. Patient dealing with social anxiety and isolation. Identified triggers and started CBT framework.",
    nextSessionDate: "2026-03-19",
  });

  await db.insert(sessionsTable).values({
    patientId: patient2.id,
    sessionDate: "2026-03-19",
    notes: "Second session. Patient engaged well with CBT exercises. Social confidence slowly improving.",
    nextSessionDate: "2026-04-02",
    supervisionComment: "Solid progress. Encourage journaling between sessions.",
  });

  console.log("✅ Database seeded successfully!");
  console.log("Admin:      admin@clinic.edu      / admin123");
  console.log("Supervisor: supervisor@clinic.edu  / supervisor123");
  console.log("Student:    student@clinic.edu     / student123");
  process.exit(0);
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
