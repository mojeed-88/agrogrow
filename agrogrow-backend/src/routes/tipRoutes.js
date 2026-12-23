const router = require("express").Router();

// Demonstration starter tips. Review agricultural guidance with a qualified local expert before production use.
const tips = [
  { id: 1, crop: "maize", language: "english", title: "Prepare the soil", body: "Prepare well-drained soil and remove competing weeds before planting." },
  { id: 2, crop: "cassava", language: "english", title: "Choose healthy stems", body: "Use healthy, mature stem cuttings from vigorous plants." },
  { id: 3, crop: "poultry", language: "english", title: "Keep housing clean", body: "Keep poultry housing clean, dry and well ventilated." },
  { id: 4, crop: "maize", language: "pidgin", title: "Check your farm", body: "Check your maize farm often so you fit notice problem early." },
  { id: 5, crop: "cassava", language: "yoruba", title: "Yan eso tó dára", body: "Lo eso gígé tó ní ìlera fún gbíngbin." }
];

router.get("/", (req, res) => {
  let results = tips;
  if (req.query.crop) results = results.filter((tip) => tip.crop === String(req.query.crop).toLowerCase());
  if (req.query.language) results = results.filter((tip) => tip.language === String(req.query.language).toLowerCase());
  return res.json({ count: results.length, tips: results });
});
router.get("/:id", (req, res) => {
  const tip = tips.find((item) => item.id === Number(req.params.id));
  if (!tip) return res.status(404).json({ message: "Tip not found." });
  return res.json({ tip });
});
module.exports = router;
