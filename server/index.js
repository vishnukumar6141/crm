const express = require("express");
const cors = require("cors");
const path = require("path");

const app = express();
app.use(cors());
app.use(express.json());

const STATUSES = ["New", "Contacted", "Qualified", "Won", "Lost"];
const FIELDS = ["name", "company", "email", "phone", "status", "notes"];

// Data is kept in memory. Sample contacts are re-created on every start.
let nextId = 1;
const seed = (name, company, email, phone, status, notes) => ({
  _id: String(nextId++), name, company, email, phone, status, notes,
});
let contacts = [
  seed("Priya Sharma", "Zenith Textiles", "priya@zenith.in", "98400 11223", "Qualified", "Wants a demo next week."),
  seed("Arjun Mehta", "BlueWave Logistics", "arjun@bluewave.com", "98410 55667", "Contacted", "Sent pricing deck."),
  seed("Kavya Nair", "Greenleaf Foods", "kavya@greenleaf.co", "98420 33445", "New", ""),
  seed("Rahul Verma", "Orbit Systems", "rahul@orbit.io", "98430 77889", "Won", "Signed annual plan."),
  seed("Sneha Iyer", "Pixel Studio", "sneha@pixel.studio", "98440 99001", "Lost", "Went with a competitor."),
];

const pick = (body) => {
  const out = {};
  FIELDS.forEach((f) => {
    if (body[f] !== undefined) out[f] = String(body[f]).trim();
  });
  return out;
};

app.get("/api/contacts", (req, res) => res.json(contacts));

app.post("/api/contacts", (req, res) => {
  const data = pick(req.body);
  if (!data.name) return res.status(400).json({ error: "Name is required" });
  if (!STATUSES.includes(data.status)) data.status = "New";
  const c = { _id: String(nextId++), company: "", email: "", phone: "", notes: "", ...data };
  contacts.unshift(c);
  res.json(c);
});

app.put("/api/contacts/:id", (req, res) => {
  const c = contacts.find((x) => x._id === req.params.id);
  if (!c) return res.status(404).json({ error: "Not found" });
  const data = pick(req.body);
  if (data.name === "") return res.status(400).json({ error: "Name is required" });
  if (data.status && !STATUSES.includes(data.status)) delete data.status;
  Object.assign(c, data);
  res.json(c);
});

app.delete("/api/contacts/:id", (req, res) => {
  contacts = contacts.filter((x) => x._id !== req.params.id);
  res.json({ ok: true });
});

app.use(express.static(path.join(__dirname, "..", "client", "dist")));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log("CRM running on port " + PORT));
