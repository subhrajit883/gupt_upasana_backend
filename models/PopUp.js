
import mongoose from "mongoose";

export const popupPageOptions = [
  "home",
  "about",
  "puja",
  "bookvisit",
  "seva",
  "donate",
  "all",
];

const popupItemSchema = new mongoose.Schema(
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

    pageName: {
      type: [
        {
          type: String,
          enum: popupPageOptions,
          lowercase: true,
          trim: true,
        },
      ],
      required: true,
      validate: {
        validator: (value) => Array.isArray(value) && value.length > 0,
        message: "At least one page name is required.",
      },
    },

    url: {
      type: String,
      trim: true,
      default: "",
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { _id: true }
);

const popupSchema = new mongoose.Schema(
  {
    popups: {
      type: [popupItemSchema],
      default: [],
    },
  },
  { timestamps: true }
);

const Popup = mongoose.model("Popup", popupSchema);

export default Popup;
