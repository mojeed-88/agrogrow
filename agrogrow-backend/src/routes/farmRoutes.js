const router = require("express").Router();
const auth = require("../middleware/auth");
const User = require("../models/User");
router.use(auth);

router.get("/", async (req, res, next) => {
  try {
    const user = await User.findById(req.userId).select("name farm");
    if (!user) return res.status(404).json({ message: "User not found." });
    return res.json({ farm: user.farm || {}, owner: user.name });
  } catch (error) { return next(error); }
});

router.put("/", async (req, res, next) => {
  try {
    const allowed = ["name", "location", "state", "sizeHectares", "crops"];
    const update = {};
    for (const key of allowed) {
      if (req.body[key] !== undefined) update[`farm.${key}`] = req.body[key];
    }
    if (Object.keys(update).length === 0) return res.status(400).json({ message: "Provide at least one farm field to update." });
    if (update["farm.sizeHectares"] !== undefined && (!Number.isFinite(Number(update["farm.sizeHectares"])) || Number(update["farm.sizeHectares"]) < 0)) {
      return res.status(400).json({ message: "Farm size must be zero or greater." });
    }
    const user = await User.findByIdAndUpdate(req.userId, { $set: update }, { new: true, runValidators: true }).select("farm");
    if (!user) return res.status(404).json({ message: "User not found." });
    return res.json({ message: "Farm profile updated", farm: user.farm });
  } catch (error) { return next(error); }
});
module.exports = router;
