const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254 },
  password: { type: String, required: true, select: false },
  phone: { type: String, trim: true, maxlength: 30 },
  farm: {
    name: { type: String, trim: true, maxlength: 120 },
    location: { type: String, trim: true, maxlength: 120 },
    state: { type: String, trim: true, maxlength: 80 },
    sizeHectares: { type: Number, min: 0 },
    crops: [{ type: String, trim: true, maxlength: 60 }]
  },
  subscription: {
    plan: { type: String, enum: ["free", "pro"], default: "free" },
    status: { type: String, enum: ["active", "trial", "expired"], default: "active" },
    trialEndsAt: Date
  }
}, { timestamps: true });

module.exports = mongoose.model("User", userSchema);
