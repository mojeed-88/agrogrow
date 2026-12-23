const router = require("express").Router();
const mongoose = require("mongoose");
const auth = require("../middleware/auth");
const Expense = require("../models/Expense");
router.use(auth);

router.post("/", async (req, res, next) => {
  try {
    const { category, description, amount, date, crop } = req.body;
    const numericAmount = Number(amount);
    if (!category || !description || amount === undefined || !Number.isFinite(numericAmount) || numericAmount < 0) {
      return res.status(400).json({ message: "Provide a valid category, description and non-negative amount." });
    }
    const expense = await Expense.create({ user: req.userId, category, description, amount: numericAmount, date: date || Date.now(), crop });
    return res.status(201).json({ message: "Expense recorded", expense });
  } catch (error) { return next(error); }
});

router.get("/", async (req, res, next) => {
  try {
    const filter = { user: req.userId };
    if (req.query.crop) filter.crop = String(req.query.crop);
    if (req.query.from || req.query.to) {
      filter.date = {};
      if (req.query.from) filter.date.$gte = new Date(req.query.from);
      if (req.query.to) filter.date.$lte = new Date(req.query.to);
      if (Object.values(filter.date).some((date) => Number.isNaN(date.getTime()))) return res.status(400).json({ message: "Date filter must use a valid date." });
    }
    const expenses = await Expense.find(filter).sort({ date: -1, createdAt: -1 });
    const total = expenses.reduce((sum, item) => sum + item.amount, 0);
    return res.json({ count: expenses.length, total, expenses });
  } catch (error) { return next(error); }
});

router.get("/summary", async (req, res, next) => {
  try {
    const summary = await Expense.aggregate([
      { $match: { user: new mongoose.Types.ObjectId(req.userId) } },
      { $group: { _id: "$category", total: { $sum: "$amount" }, count: { $sum: 1 } } },
      { $sort: { total: -1 } }
    ]);
    return res.json({ summary, grandTotal: summary.reduce((sum, item) => sum + item.total, 0) });
  } catch (error) { return next(error); }
});

router.delete("/:id", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "Invalid expense ID." });
    const deleted = await Expense.findOneAndDelete({ _id: req.params.id, user: req.userId });
    if (!deleted) return res.status(404).json({ message: "Expense not found." });
    return res.json({ message: "Expense deleted" });
  } catch (error) { return next(error); }
});
module.exports = router;
