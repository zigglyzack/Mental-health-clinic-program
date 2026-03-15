import { Router } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import usersRouter from "./users";
import patientsRouter from "./patients";
import sessionsRouter from "./sessions";
import appointmentsRouter from "./appointments";
import chatRouter from "./chat";
import appointmentRequestsRouter from "./appointment-requests";
import patientAccountsRouter from "./patient-accounts";

const router = Router();

router.use("/", healthRouter);
router.use("/auth", authRouter);
router.use("/users", usersRouter);
router.use("/patients", patientsRouter);
router.use("/", sessionsRouter);
router.use("/", appointmentsRouter);
router.use("/", chatRouter);
router.use("/", appointmentRequestsRouter);
router.use("/", patientAccountsRouter);

export default router;
