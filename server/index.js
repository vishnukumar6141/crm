require("dotenv").config();
const dns = require("dns");
if (!process.env.RENDER) dns.setServers(["8.8.8.8", "1.1.1.1"]);
const express = require("express");
const cors = require("cors");
const path = require("path");
const mongoose = require("mongoose");

const app = express();
app.use(cors());
app.use(express.json());

const STATUSES = ["New", "Contacted", "Qualified", "Won", "Lost"];
const FIELDS = ["name", "company", "email", "phone", "status", "notes"];

const Contact = mongoose.model(
  "Contact",
  new mongoose.Schema(
    {
      name: { type: String, required: true, trim: true },
      company: { type: String, default: "", trim: true },
      email: { type: String, default: "", trim: true },
      phone: { type: String, default: "", trim: true },
      status: { type: String, enum: STATUSES, default: "New" },
      notes: { type: String, default: "", trim: true },
    },
    { timestamps: true }
  )
);

const pick = (body) => {
  const out = {};
  FIELDS.forEach((f) => {
    if (body[f] !== undefined) out[f] = String(body[f]).trim();
  });
  return out;
};

app.get("/api/contacts", async (req, res) => {
  res.json(await Contact.find().sort({ createdAt: -1 }));
});

app.post("/api/contacts", async (req, res) => {
  const data = pick(req.body);
  if (!data.name) return res.status(400).json({ error: "Name is required" });
  res.json(await Contact.create(data));
});

app.put("/api/contacts/:id", async (req, res) => {
  const data = pick(req.body);
  if (data.name === "") return res.status(400).json({ error: "Name is required" });
  const contact = await Contact.findByIdAndUpdate(req.params.id, data, {
    new: true,
    runValidators: true,
  });
  if (!contact) return res.status(404).json({ error: "Not found" });
  res.json(contact);
});

app.delete("/api/contacts/:id", async (req, res) => {
  await Contact.findByIdAndDelete(req.params.id);
  res.json({ ok: true });
});

// Serve the built React app from the same server
app.use(express.static(path.join(__dirname, "..", "client", "dist")));

// Error handler (invalid ids, validation errors, anything unexpected)
app.use((err, req, res, next) => {
  if (err.name === "CastError") return res.status(404).json({ error: "Not found" });
  if (err.name === "ValidationError") return res.status(400).json({ error: err.message });
  console.error(err);
  res.status(500).json({ error: "Server error" });
});

// Add a few sample contacts the first time, so the app is not empty
async function seedIfEmpty() {
  if ((await Contact.countDocuments()) > 0) return;
  await Contact.insertMany([
    { name: "Priya Sharma", company: "Zenith Textiles", email: "priya@zenith.in", phone: "98400 11223", status: "Qualified", notes: "Wants a demo next week." },
    { name: "Arjun Mehta", company: "BlueWave Logistics", email: "arjun@bluewave.com", phone: "98410 55667", status: "Contacted", notes: "Sent pricing deck." },
    { name: "Kavya Nair", company: "Greenleaf Foods", email: "kavya@greenleaf.co", phone: "98420 33445", status: "New" },
    { name: "Rahul Verma", company: "Orbit Systems", email: "rahul@orbit.io", phone: "98430 77889", status: "Won", notes: "Signed annual plan." },
    { name: "Sneha Iyer", company: "Pixel Studio", email: "sneha@pixel.studio", phone: "98440 99001", status: "Lost", notes: "Went with a competitor." },
  ]);
}

async function start() {
  if (!process.env.MONGO_URI) {
    console.error("MONGO_URI is missing. Add it to the .env file (or Render environment variables).");
    process.exit(1);
  }
  await mongoose.connect(process.env.MONGO_URI);
  console.log("MongoDB connected");
  await seedIfEmpty();
  const PORT = process.env.PORT || 5000;
  app.listen(PORT, () => console.log("CRM running on port " + PORT));
}

start().catch((err) => {
  console.error("Could not start:", err.message);
  process.exit(1);
});