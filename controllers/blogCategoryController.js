
import mongoose from "mongoose";
import BlogCategory from "../models/BlogCategories.js";
import Blog from "../models/Blog.js";

function badRequest(message) {
  const error = new Error(message);
  error.statusCode = 400;
  return error;
}

// Validate category name
function validateCategoryName(name) {
  if (typeof name !== "string" || !name.trim()) {
    throw badRequest("Category name is required.");
  }

  return name.trim();
}

// Get all blog categories
export const getBlogCategories = async (req, res, next) => {
  try {
    const categories = await BlogCategory.find().sort({
      createdAt: -1,
    });

    res.status(200).json({
      success: true,
      count: categories.length,
      data: categories,
    });
  } catch (error) {
    next(error);
  }
};

// Get active blog categories
export const getActiveBlogCategories = async (req, res, next) => {
  try {
    const categories = await BlogCategory.find({
      isActive: true,
    }).sort({
      name: 1,
    });

    res.status(200).json({
      success: true,
      count: categories.length,
      data: categories,
    });
  } catch (error) {
    next(error);
  }
};

// Get single blog category
export const getBlogCategoryById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw badRequest("Invalid category ID.");
    }

    const category = await BlogCategory.findById(id);

    if (!category) {
      return res.status(404).json({
        success: false,
        message: "Blog category not found.",
      });
    }

    res.status(200).json({
      success: true,
      data: category,
    });
  } catch (error) {
    next(error);
  }
};

// Create blog category
export const createBlogCategory = async (req, res, next) => {
  try {
    const { name, isActive } = req.body;

    const categoryName = validateCategoryName(name);

    if (
      isActive !== undefined &&
      typeof isActive !== "boolean"
    ) {
      throw badRequest("isActive must be a boolean.");
    }

    // Check duplicate category name (case-insensitive)
    const existingCategory = await BlogCategory.findOne({
      name: {
        $regex: `^${categoryName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`,
        $options: "i",
      },
    });

    if (existingCategory) {
      throw badRequest("A category with this name already exists.");
    }

    const category = await BlogCategory.create({
      name: categoryName,
      isActive,
    });

    res.status(201).json({
      success: true,
      message: "Blog category created successfully.",
      data: category,
    });
  } catch (error) {
    next(error);
  }
};

// Update blog category
export const updateBlogCategory = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, isActive } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw badRequest("Invalid category ID.");
    }

    const category = await BlogCategory.findById(id);

    if (!category) {
      return res.status(404).json({
        success: false,
        message: "Blog category not found.",
      });
    }

    if (name !== undefined) {
      const categoryName = validateCategoryName(name);

      // Check duplicate name excluding current category
      const existingCategory = await BlogCategory.findOne({
        _id: { $ne: id },
        name: {
          $regex: `^${categoryName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`,
          $options: "i",
        },
      });

      if (existingCategory) {
        throw badRequest("A category with this name already exists.");
      }

      category.name = categoryName;
    }

    if (isActive !== undefined) {
      if (typeof isActive !== "boolean") {
        throw badRequest("isActive must be a boolean.");
      }

      category.isActive = isActive;
    }

    await category.save();

    res.status(200).json({
      success: true,
      message: "Blog category updated successfully.",
      data: category,
    });
  } catch (error) {
    next(error);
  }
};

// Delete blog category
export const deleteBlogCategory = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw badRequest("Invalid category ID.");
    }

    const category = await BlogCategory.findById(id);

    if (!category) {
      return res.status(404).json({
        success: false,
        message: "Blog category not found.",
      });
    }

    const inUse = await Blog.exists({ category: id });
    if (inUse) {
      return res.status(409).json({
        success: false,
        message: "Cannot delete a blog category that is used by a blog.",
      });
    }

    await category.deleteOne();

    res.status(200).json({
      success: true,
      message: "Blog category deleted successfully.",
    });
  } catch (error) {
    next(error);
  }
};

// Toggle category active status
export const toggleBlogCategoryStatus = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw badRequest("Invalid category ID.");
    }

    const category = await BlogCategory.findById(id);

    if (!category) {
      return res.status(404).json({
        success: false,
        message: "Blog category not found.",
      });
    }

    category.isActive = !category.isActive;

    await category.save();

    res.status(200).json({
      success: true,
      message: `Category ${
        category.isActive ? "activated" : "deactivated"
      } successfully.`,
      data: category,
    });
  } catch (error) {
    next(error);
  }
};
