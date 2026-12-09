import { Router } from "express";
import { protectAdmin, adminOnly } from "../middleware/authMiddleware.js";
import {
  getBlogCategories,
  getActiveBlogCategories,
  getBlogCategoryById,
  createBlogCategory,
  updateBlogCategory,
  deleteBlogCategory,
  toggleBlogCategoryStatus,
} from "../controllers/blogCategoryController.js";

const router = Router();

router.get("/", getActiveBlogCategories);
router.get("/all", protectAdmin, adminOnly, getBlogCategories);
router.get("/:id", getBlogCategoryById);
router.post("/", protectAdmin, adminOnly, createBlogCategory);
router.patch("/:id", protectAdmin, adminOnly, updateBlogCategory);
router.patch("/:id/toggle", protectAdmin, adminOnly, toggleBlogCategoryStatus);
router.delete("/:id", protectAdmin, adminOnly, deleteBlogCategory);

export default router;
