import { Router } from "express";
import { adminOnly, protectAdmin } from "../middleware/authMiddleware.js";
import upload from "../middleware/uploadMiddleware.js";
import {
  createDiety,
  deleteDiety,
  getDieties,
  getDietyById,
  updateDiety,
} from "../controllers/dietyController.js";

const router = Router();

router.get("/", getDieties);
router.get("/:id", getDietyById);
router.post("/", protectAdmin, adminOnly, upload.single("dietyImg"), createDiety);
router.patch("/:id", protectAdmin, adminOnly, upload.single("dietyImg"), updateDiety);
router.delete("/:id", protectAdmin, adminOnly, deleteDiety);

export default router;
