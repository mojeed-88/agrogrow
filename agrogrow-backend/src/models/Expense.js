const mongoose = require("mongoose");

const expenseSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  category: { type: String, enum: ["seeds", "fertilizer", "labour", "equipment", "transport", "feed", "medicine", "other"], required: true },
  description: { type: String, trim: true, required: true, maxlength: 300 },
  amount: { type: Number, min: 0, required: true },
  date: { type: Date, default: Date.now },
  crop: { type: String, trim: true, maxlength: 80 }
}, { timestamps: true });

module.exports = mongoose.model("Expense", expenseSchema);
