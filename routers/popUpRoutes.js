
import { Router } from "express";
import { adminOnly, protectAdmin } from "../middleware/authMiddleware.js";
import upload from "../middleware/uploadMiddleware.js";

import {
  getPopups,
  getPopupsByPage,
  createPopup,
  updatePopup,
  deletePopup,
  togglePopupStatus,
} from "../controllers/popUpController.js";

const router = Router();
const popupImageUpload = upload.fields([
  { name: "popupPhoto", maxCount: 1 },
  { name: "photo", maxCount: 1 },
  { name: "image", maxCount: 1 },
]);

// Public routes
router.get("/page/:pageName", getPopupsByPage);

// Admin routes


router.get("/",  getPopups);
router.post("/", protectAdmin, adminOnly, popupImageUpload, createPopup);
router.patch("/:id", protectAdmin, adminOnly, popupImageUpload, updatePopup);
router.put("/:id", protectAdmin, adminOnly, popupImageUpload, updatePopup);
router.delete("/:id", protectAdmin, adminOnly, deletePopup);
router.patch("/:id/toggle", protectAdmin, adminOnly, togglePopupStatus);

export default router;
