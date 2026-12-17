import express from "express";
import {
  getDashboard,
  getQuizPerformance,
  recordActiveTime,
} from "../controllers/progressController.js";
import protect from "../middleware/auth.js";

const router = express.Router();

router.use(protect);

router.get("/dashboard", getDashboard);
router.get("/quiz-performance", getQuizPerformance);
router.post("/active-time", recordActiveTime);

export default router;
