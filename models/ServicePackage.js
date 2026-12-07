import mongoose from "mongoose";
import { isServicePackageActive } from "../utils/servicePackageAvailability.js";

export const regularPujaFrequencies = ["daily", "weekly", "monthly", "half_yearly", "yearly"];

const serviceAmountSchema = new mongoose.Schema({
  amount: { type: Number, required: true, min: 1 },
  label: { type: String, trim: true },
  frequency: { type: String, enum: regularPujaFrequencies },
  serviceSubCategory: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "ServiceSubCategory",
    required: true,
  },
});

const utubeEmbedSchema = new mongoose.Schema(
  {
    url: {
      type: String,
      required: true,
      trim: true,
    },
  },
  { _id: true }
);


const serviceImageSchema = new mongoose.Schema({
  url: { type: String, trim: true },
  publicId: { type: String, trim: true },
}, { _id: false });

const categoryImageSchema = new mongoose.Schema({
  serviceSubCategory: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "ServiceSubCategory",
    required: true,
  },
  url: { type: String, required: true, trim: true },
  publicId: { type: String, trim: true },
}, { _id: false });

const servicePackageSchema = new mongoose.Schema({
  serviceName: { type: String, required: true, unique: true, trim: true },
  category: { type: String, enum: ["static", "dynamic"], default: "static", required: true },
  serviceCategory: {
    type: String,
    required: true,
    trim: true,
  },
  serviceDescription: { type: String, trim: true },
  serviceImg: {
    type: [serviceImageSchema],
    validate: [images => images.length <= 5, "A maximum of 5 service images are allowed"],
  },
  categoryImg: {
    type: [categoryImageSchema],
    default: [],
    validate: [
      images => new Set(images.map(image => image.serviceSubCategory.toString())).size === images.length,
      "Only one category image is allowed per subcategory",
    ],
  },
  UtubeEmbed: {
  type: [utubeEmbedSchema],
  default: [],
},
  status: { type: String, enum: ["draft", "published", "archived"], default: "published" },
  order: {
    type: Number,
    unique: true,
    sparse: true,
    min: 0,
  },
  serviceAmounts: { type: [serviceAmountSchema], validate: [items => items.length > 0, "Add at least one service amount"] },
  serviceBenefits: [{ type: String, trim: true }],
  serviceRules: [{ type: String, trim: true }],
  startDate: { type: Date },
  endDate: { type: Date },
  active: { type: Boolean, default: true },
}, { timestamps: true });

servicePackageSchema.pre("validate", function () {
  if (this.category === "dynamic") {
    if (!this.startDate || !this.endDate || this.startDate >= this.endDate) {
      this.invalidate("startDate", "Dynamic service package requires startDate before endDate");
    }
    this.active = isServicePackageActive(this);
  }

  if (this.serviceCategory !== "regular_puja") return;

  const amounts = this.serviceAmounts;
  if (amounts.some(option => !option.frequency)) {
    this.invalidate("serviceAmounts", "Every regular puja amount must specify a frequency");
  }
  const subCategoryFrequencyPairs = amounts
    .map(option => {
      const subCategoryId = option.serviceSubCategory?.toString();
      return subCategoryId && option.frequency
        ? `${subCategoryId}:${option.frequency}`
        : "";
    })
    .filter(Boolean);
  if (new Set(subCategoryFrequencyPairs).size !== subCategoryFrequencyPairs.length) {
    this.invalidate("serviceAmounts", "Regular puja subcategory and frequency combinations must be unique");
  }
});

export default mongoose.model("ServicePackage", servicePackageSchema);
