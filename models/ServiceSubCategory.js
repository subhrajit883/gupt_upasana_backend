import mongoose from "mongoose";

const serviceSubCategorySchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  serviceCategory: { type: String, required: true, trim: true },
}, { timestamps: true });

serviceSubCategorySchema.index({ serviceCategory: 1, name: 1 }, { unique: true });

export default mongoose.model("ServiceSubCategory", serviceSubCategorySchema);
