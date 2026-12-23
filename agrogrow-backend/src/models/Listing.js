const mongoose = require("mongoose");

const listingSchema = new mongoose.Schema({
  seller: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  title: { type: String, required: true, trim: true, maxlength: 120 },
  crop: { type: String, required: true, trim: true, maxlength: 80 },
  quantity: { type: Number, required: true, min: 0 },
  unit: { type: String, enum: ["kg", "tonnes", "bags", "crates", "pieces"], default: "kg" },
  pricePerUnit: { type: Number, required: true, min: 0 },
  location: { type: String, required: true, trim: true, maxlength: 160 },
  description: { type: String, trim: true, maxlength: 1000 },
  status: { type: String, enum: ["available", "sold"], default: "available" }
}, { timestamps: true });

module.exports = mongoose.model("Listing", listingSchema);
