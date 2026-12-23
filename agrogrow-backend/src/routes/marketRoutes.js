const router = require("express").Router();
const mongoose = require("mongoose");
const auth = require("../middleware/auth");
const Listing = require("../models/Listing");

// Public read endpoint: visitors can browse currently available produce.
router.get("/", async (req, res, next) => {
  try {
    const filter = { status: "available" };
    if (req.query.crop) filter.crop = new RegExp(String(req.query.crop).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    if (req.query.location) filter.location = new RegExp(String(req.query.location).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    const listings = await Listing.find(filter).populate("seller", "name").sort({ createdAt: -1 }).limit(100);
    return res.json({ count: listings.length, listings });
  } catch (error) { return next(error); }
});

router.post("/", auth, async (req, res, next) => {
  try {
    const { title, crop, quantity, unit, pricePerUnit, location, description } = req.body;
    const qty = Number(quantity);
    const price = Number(pricePerUnit);
    if (!title || !crop || quantity === undefined || !Number.isFinite(qty) || qty < 0 || pricePerUnit === undefined || !Number.isFinite(price) || price < 0 || !location) {
      return res.status(400).json({ message: "Provide a title, crop, valid quantity, valid price and location." });
    }
    const listing = await Listing.create({ seller: req.userId, title, crop, quantity: qty, unit, pricePerUnit: price, location, description });
    return res.status(201).json({ message: "Product listed", listing });
  } catch (error) { return next(error); }
});

router.patch("/:id/status", auth, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "Invalid listing ID." });
    if (!["available", "sold"].includes(req.body.status)) return res.status(400).json({ message: "Status must be available or sold." });
    const listing = await Listing.findOneAndUpdate({ _id: req.params.id, seller: req.userId }, { status: req.body.status }, { new: true, runValidators: true });
    if (!listing) return res.status(404).json({ message: "Your listing was not found." });
    return res.json({ listing });
  } catch (error) { return next(error); }
});

router.delete("/:id", auth, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "Invalid listing ID." });
    const listing = await Listing.findOneAndDelete({ _id: req.params.id, seller: req.userId });
    if (!listing) return res.status(404).json({ message: "Your listing was not found." });
    return res.json({ message: "Listing deleted" });
  } catch (error) { return next(error); }
});
module.exports = router;
