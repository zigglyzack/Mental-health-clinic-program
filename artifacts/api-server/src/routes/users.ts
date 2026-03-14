import { Router } from "express";
import bcrypt from "bcryptjs";
import { db } from "@workspace/db";
import { usersTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import { requireRole } from "../middlewares/auth";

const router = Router();

function formatUser(user: typeof usersTable.$inferSelect, supervisorName?: string | null) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    supervisorId: user.supervisorId ?? null,
    supervisorName: supervisorName ?? null,
    createdAt: user.createdAt.toISOString(),
  };
}

router.get("/supervisors", async (req, res) => {
  try {
    const supervisors = await db.select().from(usersTable).where(eq(usersTable.role, "supervisor"));
    res.json(supervisors.map((u) => formatUser(u)));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/students", async (req, res) => {
  try {
    const students = await db.select().from(usersTable).where(eq(usersTable.role, "student"));
    const allUsers = await db.select().from(usersTable);
    const userMap = new Map(allUsers.map((u) => [u.id, u]));
    res.json(
      students.map((u) => {
        const supervisor = u.supervisorId ? userMap.get(u.supervisorId) : null;
        return formatUser(u, supervisor?.name);
      })
    );
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/", requireRole("admin"), async (req, res) => {
  try {
    const allUsers = await db.select().from(usersTable);
    const userMap = new Map(allUsers.map((u) => [u.id, u]));
    res.json(
      allUsers.map((u) => {
        const supervisor = u.supervisorId ? userMap.get(u.supervisorId) : null;
        return formatUser(u, supervisor?.name);
      })
    );
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/", requireRole("admin"), async (req, res) => {
  try {
    const { name, email, password, role, supervisorId } = req.body;
    if (!name || !email || !password || !role) {
      res.status(400).json({ error: "Missing required fields" });
      return;
    }

    const existing = await db.select().from(usersTable).where(eq(usersTable.email, email));
    if (existing.length > 0) {
      res.status(400).json({ error: "Email already in use" });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const [user] = await db
      .insert(usersTable)
      .values({ name, email, passwordHash, role, supervisorId: supervisorId || null })
      .returning();

    let supervisorName: string | null = null;
    if (user.supervisorId) {
      const [sup] = await db.select().from(usersTable).where(eq(usersTable.id, user.supervisorId));
      supervisorName = sup?.name ?? null;
    }

    res.status(201).json(formatUser(user, supervisorName));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/:id", requireRole("admin"), async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, id));
    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    let supervisorName: string | null = null;
    if (user.supervisorId) {
      const [sup] = await db.select().from(usersTable).where(eq(usersTable.id, user.supervisorId));
      supervisorName = sup?.name ?? null;
    }

    res.json(formatUser(user, supervisorName));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.put("/:id", requireRole("admin"), async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const { name, email, role, supervisorId } = req.body;

    const [user] = await db
      .update(usersTable)
      .set({
        ...(name && { name }),
        ...(email && { email }),
        ...(role && { role }),
        supervisorId: supervisorId !== undefined ? supervisorId || null : undefined,
      })
      .where(eq(usersTable.id, id))
      .returning();

    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    let supervisorName: string | null = null;
    if (user.supervisorId) {
      const [sup] = await db.select().from(usersTable).where(eq(usersTable.id, user.supervisorId));
      supervisorName = sup?.name ?? null;
    }

    res.json(formatUser(user, supervisorName));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/:id", requireRole("admin"), async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    await db.delete(usersTable).where(eq(usersTable.id, id));
    res.json({ message: "User deleted" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
