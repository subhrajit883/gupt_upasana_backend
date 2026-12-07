
import { Router } from "express";
import { protect, adminOnly } from "../middleware/authMiddleware.js";

import {
  getPopups,
  getPopupsByPage,
  createPopup,
  updatePopup,
  deletePopup,
  togglePopupStatus,
} from "../controllers/popUpController.js";

const router = Router();

// Public routes
router.get("/page/:pageName", getPopupsByPage);

// Admin routes
router.get("/", protect, adminOnly, getPopups);
router.post("/", protect, adminOnly, createPopup);
router.put("/:id", protect, adminOnly, updatePopup);
router.delete("/:id", protect, adminOnly, deletePopup);
router.patch("/:id/toggle", protect, adminOnly, togglePopupStatus);

export default router;
