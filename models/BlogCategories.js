
import mongoose from "mongoose";

const blogCategorySchema = new mongoose.Schema(
  {
    name: {
        type: String,
        required: true,
        trim: true,
        unique: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);


const BlogCategory = mongoose.model("BlogCategory", blogCategorySchema);

export default BlogCategory;
