
import mongoose from "mongoose";


const blogSchema = new mongoose.Schema(
  {
    photo: {
      url: {
        type: String,
        required: true,
        trim: true,
      },
      publicId: {
        type: String,
        default: "",
        trim: true,
      },
    },

    title: {
      type: String,
      required: true,
      trim: true,
    },

    category:{
      type: mongoose.Schema.Types.ObjectId,
      ref: "BlogCategory",
      required: true,
    },

    content: {
      type: String,
      required: true,
      trim: true,
    },

    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);


const Blog = mongoose.model("Blog", blogSchema);

export default Blog;
