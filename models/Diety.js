import mongoose from "mongoose";

const dietySchema = new mongoose.Schema(
  {
    dietyImg: {
      url: { type: String, required: true, trim: true },
      publicId: { type: String, default: "", trim: true },
    },
    dietyDescription: { type: String, required: true, trim: true },
    dietyName: { type: String, required: true, trim: true },
  },
  { timestamps: true, versionKey: false },
);

export default mongoose.model("Diety", dietySchema);
