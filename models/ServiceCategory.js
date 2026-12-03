import mongoose from "mongoose";

const serviceCategorySchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true, trim: true },
}, { versionKey: false });

export default mongoose.model("ServiceCategory", serviceCategorySchema);
