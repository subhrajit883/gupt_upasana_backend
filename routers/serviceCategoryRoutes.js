import { Router } from "express";
import { adminOnly, protectAdmin } from "../middleware/authMiddleware.js";
import {
  createServiceCategory,
  deleteServiceCategory,
  listServiceCategories,
  updateServiceCategory,
} from "../controllers/serviceCategoryController.js";

const router = Router();

router.get("/", listServiceCategories);
router.post("/", protectAdmin, adminOnly, createServiceCategory);
router.patch("/:id", protectAdmin, adminOnly, updateServiceCategory);
router.delete("/:id", protectAdmin, adminOnly, deleteServiceCategory);

export default router;
