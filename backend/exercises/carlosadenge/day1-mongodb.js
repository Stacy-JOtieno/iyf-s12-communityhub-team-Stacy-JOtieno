// Day 1 — Connect to MongoDB (Carlos Adenge)
require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");

const app = express();
const PORT = 3111;

app.use(express.json());

// Simple test schema
const testSchema = new mongoose.Schema({
  message: String,
  createdAt: { type: Date, default: Date.now },
});
const Test = mongoose.model("Test", testSchema);

// Write + read test route
app.get("/api/test-db", async (req, res) => {
  try {
    const doc = await Test.create({ message: "Hello from Carlos — Day 1" });
    const all = await Test.find().sort({ createdAt: -1 }).limit(5);
    res.json({
      status: "OK",
      justCreated: doc,
      recent: all,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get("/", (req, res) => {
  res.send("Day 1 MongoDB practice — Carlos Adenge");
});

async function start() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error("Missing MONGODB_URI in .env");
    process.exit(1);
  }

  await mongoose.connect(uri);
  console.log("MongoDB connected");

  app.listen(PORT, () => {
    console.log(`Day 1 server: http://localhost:${PORT}`);
    console.log(`Test route:  http://localhost:${PORT}/api/test-db`);
  });
}

start().catch((err) => {
  console.error(err);
  process.exit(1);
});
