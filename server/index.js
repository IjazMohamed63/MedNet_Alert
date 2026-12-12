import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import QRCode from "qrcode";
import cron from "node-cron";
import nlp from "compromise";
import { GoogleGenerativeAI } from "@google/generative-ai";
import dotenv from "dotenv";

dotenv.config();
const genAI = new GoogleGenerativeAI(
  process.env.GEMINI_API_KEY,
);

const app = express();
const PORT = process.env.PORT || 5035;
const JWT_SECRET = process.env.JWT_SECRET;
const MONGODB_URI = process.env.MONGODB_URI;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static("dist"));

// MongoDB Connection
mongoose
  .connect(MONGODB_URI)
  .then(() => console.log("Connected to MongoDB"))
  .catch((err) => console.error("MongoDB connection error:", err));

// User Schema
const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  phone: { type: String, required: true },
  password: { type: String, required: true },
  location: {
    latitude: Number,
    longitude: Number,
    address: String,
  },
  medicines: [
    {
      name: String,
      dosage: String,
      frequency: Number, // times per day
      quantity: Number,
      startDate: Date,
      duration: Number, // days
      remaining: Number,
      nextRefill: Date,
    },
  ],
  reminders: [
    {
      medicineId: mongoose.Schema.Types.ObjectId,
      scheduledTime: Date, // e.g., time of day
      isActive: { type: Boolean, default: true },
      lastTaken: Date,
      snoozeCount: { type: Number, default: 0 },
      missedCount: { type: Number, default: 0 },
      customMessage: String,
    },
  ],
  adherenceHistory: [
    {
      medicineId: mongoose.Schema.Types.ObjectId,
      scheduledTime: Date,
      action: { type: String, enum: ["taken", "missed", "snoozed"] },
      timestamp: { type: Date, default: Date.now },
    },
  ],
  notifications: [
    {
      message: String,
      type: { type: String, enum: ["info", "success", "warning", "error"] },
      read: { type: Boolean, default: false },
      date: { type: Date, default: Date.now }
    }
  ],
  createdAt: { type: Date, default: Date.now },
});

// Pharmacy Schema
const pharmacySchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  phone: { type: String, required: true },
  password: { type: String, required: true },
  licenseNumber: { type: String, required: true, unique: true },
  location: {
    latitude: Number,
    longitude: Number,
    address: String,
  },
  medicines: [
    {
      name: String,
      price: Number,
      stock: Number,
      category: String,
      manufacturer: String,
    },
  ],
  bills: [
    {
      billId: String,
      customerInfo: Object,
      items: Array,
      total: Number,
      qrCode: String,
      date: { type: Date, default: Date.now },
      paid: { type: Boolean, default: false },
    },
  ],
  notifications: [
    {
      message: String,
      type: { type: String, enum: ["info", "success", "warning", "error"] },
      read: { type: Boolean, default: false },
      date: { type: Date, default: Date.now }
    }
  ],
  createdAt: { type: Date, default: Date.now },
});

// Sales Schema for recording all pharmacy sales
const salesSchema = new mongoose.Schema({
  date: { type: Date, default: Date.now },
  pharmacyId: { type: mongoose.Schema.Types.ObjectId, ref: "Pharmacy" },
  pharmacyName: String,
  pharmacyLocation: String,
  medicineId: String,
  medicineName: { type: String, required: true },
  category: String,
  manufacturer: String,
  quantitySold: { type: Number, required: true },
  price: Number,
  stockBefore: Number,
  stockAfter: Number,
  billId: String,
  customerInfo: Object,
  total: Number,
  paid: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
});

const User = mongoose.model("User", userSchema);
const Pharmacy = mongoose.model("Pharmacy", pharmacySchema);
const Sale = mongoose.model("Sale", salesSchema);

// Order Schema for Patient ordering from Pharmacy
const orderSchema = new mongoose.Schema({
  patientId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  patientName: { type: String, required: true },
  pharmacyId: { type: mongoose.Schema.Types.ObjectId, ref: "Pharmacy", required: true },
  pharmacyName: { type: String, required: true },
  items: [
    {
      medicineId: { type: mongoose.Schema.Types.ObjectId },
      name: { type: String, required: true },
      quantity: { type: Number, required: true },
      price: { type: Number, required: true },
    }
  ],
  totalAmount: { type: Number, required: true },
  status: { type: String, enum: ['Pending', 'Accepted', 'Rejected', 'Completed'], default: 'Pending' },
  createdAt: { type: Date, default: Date.now },
});

const Order = mongoose.model("Order", orderSchema);

// NLP Function for parsing reminder text
const parseReminderText = (text) => {
  const doc = nlp(text);
  const medicine = doc.match("#Noun").out("array")[0] || "unknown";
  const timeMatch =
    doc.match("#Time").out("array")[0] ||
    doc.match(/\b\d{1,2}(?::\d{2})?\s*(?:am|pm)?\b/i)?.[0] ||
    null;
  const frequency = doc.has("daily")
    ? "daily"
    : doc.has("weekly")
      ? "weekly"
      : "once";
  return { medicine, time: timeMatch, frequency };
};

// Gemini AI chatbot function
const callGeminiAPI = async (userMessage, context = "") => {
  try {
    const model = genAI.getGenerativeModel({ model: "gemini-pro" });
    const systemPrompt = `You are a helpful medication reminder assistant. You help users manage their medicines and reminders. 
    ${context}
    Be helpful, clear, and concise. Always confirm actions.`;

    const result = await model.generateContent(
      systemPrompt + "\n\nUser: " + userMessage,
    );
    const response = await result.response;
    return response.text();
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "I apologize, I couldn't process that request at the moment. Please try again.";
  }
};

const parseMedicineFromText = (text) => {
  const lower = text.toLowerCase();

  const dosageMatch = lower.match(/(\d+(?:\.\d+)?\s*(?:mg|mcg|g|iu))/i);
  const quantityMatch = lower.match(
    /(\d+)\s*(tablets|capsules|pills|pcs|pieces)/i,
  );
  const durationMatch = lower.match(
    /(\d+)\s*(days|day|weeks|week|months|month)/i,
  );
  const frequencyMatch = lower.match(
    /(once daily|twice daily|three times daily|three times a day|\d+\s*times (?:a|per) day|\d+\s*times)/i,
  );
  const nameMatch = lower.match(
    /(?:add|take|new)\s+([a-zA-Z\s]+?)\s+(?:\d+(?:\.\d+)?\s*(?:mg|mcg|g|iu))/i,
  );

  const parseFrequency = (frequencyText) => {
    if (!frequencyText) return 1;
    const text = frequencyText.toLowerCase();
    if (text.includes("once")) return 1;
    if (text.includes("twice")) return 2;
    if (text.includes("three")) return 3;
    const digits = text.match(/(\d+)/);
    return digits ? Number(digits[1]) : 1;
  };

  return {
    name: nameMatch ? nameMatch[1].trim() : "Unknown",
    dosage: dosageMatch ? dosageMatch[1].trim() : "Not specified",
    frequency: parseFrequency(frequencyMatch ? frequencyMatch[1] : ""),
    quantity: quantityMatch ? Number(quantityMatch[1]) : 0,
    duration: durationMatch ? Number(durationMatch[1]) : 30,
  };
};

// Parse medicine data from Gemini response
const parseMedicineFromGemini = async (userMessage) => {
  try {
    const model = genAI.getGenerativeModel({ model: "gemini-pro" });
    const prompt = `Extract medicine details from this text: "${userMessage}"
    Return ONLY a JSON object with these fields (if found): {"name": "", "dosage": "", "frequency": 1, "quantity": 0, "duration": 0}
    If any field is missing, use empty string or 0.
    Return ONLY the JSON, nothing else.`;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text().trim();

    const jsonMatch = text.match(/\{[^}]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      if (parsed.name) return parsed;
    }
  } catch (error) {
    console.error("Gemini parsing error:", error);
  }

  // Fallback to local parsing if Gemini fails or returns invalid output
  return parseMedicineFromText(userMessage);
};

// Auth Middleware
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];

  if (!token) {
    return res.sendStatus(401);
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) return res.sendStatus(403);
    req.user = user;
    next();
  });
};

// User Routes
app.post("/api/user/register", async (req, res) => {
  try {
    const { name, email, phone, password, location } = req.body;

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: "User already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = new User({
      name,
      email,
      phone,
      password: hashedPassword,
      location,
    });

    await user.save();

    const token = jwt.sign({ id: user._id, type: "user" }, JWT_SECRET);
    res.status(201).json({ token, user: { id: user._id, name, email, phone } });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
});
app.get("/", (req, res) => {
  res.send("Server is working!");
});

app.post("/api/user/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ message: "Invalid credentials" });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: "Invalid credentials" });
    }

    const token = jwt.sign({ id: user._id, type: "user" }, JWT_SECRET);
    res.json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
      },
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

// Pharmacy Routes
app.post("/api/pharmacy/register", async (req, res) => {
  try {
    const { name, email, phone, password, location, licenseNumber } = req.body;
    // Log incoming request body for debugging
    console.log("Pharmacy Register Request Body:", req.body);

    // Validate required fields
    if (!name || !email || !phone || !password || !licenseNumber) {
      return res.status(400).json({
        message:
          "All fields (name, email, phone, password, licenseNumber) are required.",
      });
    }

    const existingPharmacy = await Pharmacy.findOne({
      $or: [{ email }, { licenseNumber }],
    });
    if (existingPharmacy) {
      return res
        .status(400)
        .json({ message: "Pharmacy already exists (email or license number)" });
    }

    // Provide default location if not provided or incomplete
    const defaultLocation = {
      latitude: 0,
      longitude: 0,
      address: "",
    };
    let pharmacyLocation = location || defaultLocation;
    // If location is present but missing fields, fill them
    if (location) {
      pharmacyLocation = {
        latitude: location.latitude || 0,
        longitude: location.longitude || 0,
        address: location.address || "",
      };
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const pharmacy = new Pharmacy({
      name,
      email,
      phone,
      password: hashedPassword,
      licenseNumber,
      location: pharmacyLocation,
      medicines: [
        {
          name: "Paracetamol 500mg",
          price: 25,
          stock: 100,
          category: "Pain Relief",
          manufacturer: "ABC Pharma",
        },
        {
          name: "Amoxicillin 250mg",
          price: 45,
          stock: 75,
          category: "Antibiotic",
          manufacturer: "XYZ Labs",
        },
        {
          name: "Omeprazole 20mg",
          price: 35,
          stock: 50,
          category: "Gastric",
          manufacturer: "MediCorp",
        },
        {
          name: "Cetirizine 10mg",
          price: 15,
          stock: 80,
          category: "Allergy",
          manufacturer: "HealthPlus",
        },
        {
          name: "Metformin 500mg",
          price: 30,
          stock: 60,
          category: "Diabetes",
          manufacturer: "DiabCare",
        },
      ],
    });

    await pharmacy.save();

    const token = jwt.sign({ id: pharmacy._id, type: "pharmacy" }, JWT_SECRET);
    res
      .status(201)
      .json({ token, pharmacy: { id: pharmacy._id, name, email, phone } });
  } catch (error) {
    // Log the full error for debugging
    console.error("Pharmacy Register Error:", error);
    res.status(500).json({
      message: "Server error",
      error: error.message,
      stack: error.stack,
    });
  }
});

app.post("/api/pharmacy/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    const pharmacy = await Pharmacy.findOne({ email });
    if (!pharmacy) {
      return res.status(400).json({ message: "Invalid credentials" });
    }

    const isMatch = await bcrypt.compare(password, pharmacy.password);
    if (!isMatch) {
      return res.status(400).json({ message: "Invalid credentials" });
    }

    const token = jwt.sign({ id: pharmacy._id, type: "pharmacy" }, JWT_SECRET);
    res.json({
      token,
      pharmacy: {
        id: pharmacy._id,
        name: pharmacy.name,
        email: pharmacy.email,
        phone: pharmacy.phone,
      },
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

// Medicine Routes
app.post("/api/user/medicines", authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    const { name, dosage, frequency, quantity, duration } = req.body;

    const medicine = {
      name,
      dosage,
      frequency,
      quantity,
      startDate: new Date(),
      duration,
      remaining: quantity,
      nextRefill: new Date(Date.now() + duration * 24 * 60 * 60 * 1000),
    };

    user.medicines.push(medicine);
    await user.save();

    res.json({
      message: "Medicine added successfully",
      medicines: user.medicines,
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

app.get("/api/user/medicines", authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    res.json(user.medicines);
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

app.delete("/api/user/medicines/:id", authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    user.medicines = user.medicines.filter(med => med._id.toString() !== req.params.id);
    await user.save();
    res.json({ message: "Medicine deleted successfully", medicines: user.medicines });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

app.patch("/api/user/medicines/:id/refill", authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    const medicine = user.medicines.id(req.params.id);
    if (!medicine) {
      return res.status(404).json({ message: "Medicine not found" });
    }
    
    const { amount } = req.body;
    
    // Calculate current remaining so negative balances don't eat the new pills
    const now = new Date();
    const start = new Date(medicine.startDate);
    const daysPassed = Math.floor((now.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
    const taken = daysPassed * medicine.frequency;
    const remaining = Math.max(0, medicine.quantity - taken);
    
    medicine.quantity = remaining + amount;
    medicine.startDate = now;
    medicine.remaining = medicine.quantity;
    
    await user.save();
    res.json({ message: "Medicine refilled successfully", medicines: user.medicines });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

// Reminder Routes
app.post("/api/user/reminders", authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    const { medicineId, scheduledTime, customMessage } = req.body;

    const reminder = {
      medicineId,
      scheduledTime: new Date(scheduledTime),
      customMessage,
    };

    user.reminders.push(reminder);
    await user.save();

    res.json({
      message: "Reminder added successfully",
      reminders: user.reminders,
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

app.get("/api/user/reminders", authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    res.json(user.reminders);
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

app.post(
  "/api/user/reminders/:id/action",
  authenticateToken,
  async (req, res) => {
    try {
      const user = await User.findById(req.user.id);
      const reminder = user.reminders.id(req.params.id);
      const { action } = req.body; // 'taken', 'snoozed', 'missed'

      if (action === "taken") {
        reminder.lastTaken = new Date();
      } else if (action === "snoozed") {
        reminder.snoozeCount += 1;
        // Snooze for 15 minutes
        reminder.scheduledTime = new Date(Date.now() + 15 * 60 * 1000);
      } else if (action === "missed") {
        reminder.missedCount += 1;
      }

      user.adherenceHistory.push({
        medicineId: reminder.medicineId,
        scheduledTime: reminder.scheduledTime,
        action,
      });

      await user.save();
      res.json({ message: "Action logged successfully" });
    } catch (error) {
      res.status(500).json({ message: "Server error", error: error.message });
    }
  },
);

app.post("/api/user/parse-reminder", authenticateToken, async (req, res) => {
  try {
    const { text } = req.body;
    const parsed = parseReminderText(text);
    res.json(parsed);
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

app.post(
  "/api/user/chatbot-add-reminder",
  authenticateToken,
  async (req, res) => {
    try {
      const { text } = req.body;
      const user = await User.findById(req.user.id);
      if (!user) {
        return res.status(404).json({ message: "User not found." });
      }

      const parsed = parseReminderText(text);
      const timeString = parsed.time;
      if (!timeString) {
        return res.status(400).json({
          message: "Please specify a reminder time such as '8 PM' or '20:00'.",
        });
      }

      const scheduledTime = new Date(timeString);
      if (isNaN(scheduledTime.getTime())) {
        return res.status(400).json({
          message:
            "Could not understand the reminder time. Use a valid format like '8 PM' or '20:00'.",
        });
      }

      let medicineId;
      let medicineName = parsed.medicine;
      const lowerMedicine = medicineName.toLowerCase();
      const knownMedicine = user.medicines.find((m) =>
        m.name.toLowerCase().includes(lowerMedicine),
      );

      if (knownMedicine) {
        medicineId = knownMedicine._id;
        medicineName = knownMedicine.name;
      } else if (user.medicines.length > 0) {
        medicineId = user.medicines[0]._id;
        medicineName = user.medicines[0].name;
      }

      if (!medicineId) {
        return res.status(400).json({
          message:
            "No medicine found to attach the reminder to. Please add a medicine first or specify the medicine name.",
        });
      }

      const reminder = {
        medicineId,
        scheduledTime,
        customMessage: `Reminder to take ${medicineName}`,
      };

      user.reminders.push(reminder);
      await user.save();

      res.json({
        message: `Reminder set for ${medicineName} at ${scheduledTime.toLocaleTimeString()}.`,
        reminder,
      });
    } catch (error) {
      res.status(500).json({ message: "Server error", error: error.message });
    }
  },
);

app.get("/api/user/due-reminders", authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    const now = new Date();
    const dueReminders = user.reminders.filter(
      (r) =>
        r.isActive &&
        new Date(r.scheduledTime) <= now &&
        (!r.lastTaken || new Date(r.lastTaken) < new Date(r.scheduledTime)),
    );
    res.json(dueReminders);
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

app.get("/api/user/adherence-history", authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    res.json(user.adherenceHistory);
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

app.post("/api/user/adherence", authenticateToken, async (req, res) => {
  try {
    const { medicineId, action, scheduledTime } = req.body;
    const user = await User.findById(req.user.id);
    
    // Add to history
    user.adherenceHistory.push({
      medicineId,
      action,
      scheduledTime: new Date(scheduledTime),
      timestamp: new Date()
    });

    // If taken, reduce the remaining count
    if (action === "taken") {
      const medicine = user.medicines.id(medicineId);
      if (medicine && medicine.remaining > 0) {
        medicine.remaining -= 1;
      }
    }

    await user.save();
    res.json({ message: "Adherence logged successfully" });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

app.get(
  "/api/user/reminder-suggestions",
  authenticateToken,
  async (req, res) => {
    try {
      const user = await User.findById(req.user.id);
      // Simple ML: Suggest time based on successful takes
      const successfulTimes = user.adherenceHistory
        .filter((h) => h.action === "taken")
        .map((h) => new Date(h.scheduledTime).getHours());
      const avgHour =
        successfulTimes.length > 0
          ? successfulTimes.reduce((a, b) => a + b) / successfulTimes.length
          : 8;
      res.json({ suggestedHour: Math.round(avgHour) });
    } catch (error) {
      res.status(500).json({ message: "Server error", error: error.message });
    }
  },
);

// Gemini Chatbot endpoint
app.post("/api/user/gemini-chat", authenticateToken, async (req, res) => {
  try {
    const { message } = req.body;
    const user = await User.findById(req.user.id);
    const medicinesList = user.medicines.map((m) => m.name).join(", ");
    const context = `User's current medicines: ${medicinesList || "None yet"}`;

    const response = await callGeminiAPI(message, context);
    res.json({ response });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

// Add medicine via chatbot
app.post(
  "/api/user/chatbot-add-medicine",
  authenticateToken,
  async (req, res) => {
    try {
      const { message } = req.body;
      const user = await User.findById(req.user.id);

      // Parse medicine data from message
      const medicineData = await parseMedicineFromGemini(message);

      if (!medicineData || !medicineData.name) {
        return res.status(400).json({
          message:
            "Could not extract medicine details. Please provide: medicine name, dosage, frequency, quantity, and duration.",
        });
      }

      const medicine = {
        name: medicineData.name,
        dosage: medicineData.dosage || "Not specified",
        frequency: medicineData.frequency || 1,
        quantity: medicineData.quantity || 0,
        startDate: new Date(),
        duration: medicineData.duration || 30,
        remaining: medicineData.quantity || 0,
        nextRefill: new Date(
          Date.now() + (medicineData.duration || 30) * 24 * 60 * 60 * 1000,
        ),
      };

      user.medicines.push(medicine);
      await user.save();

      // Generate AI response
      const aiResponse = `I've added ${medicine.name} (${medicine.dosage}) to your medicines. Frequency: ${medicine.frequency}x per day, Quantity: ${medicine.quantity}, Duration: ${medicine.duration} days.`;

      res.json({
        message: aiResponse,
        medicine: user.medicines[user.medicines.length - 1],
        medicines: user.medicines,
      });
    } catch (error) {
      res.status(500).json({ message: "Server error", error: error.message });
    }
  },
);

// Pharmacy Medicine Routes
app.get("/api/pharmacy/medicines", authenticateToken, async (req, res) => {
  try {
    const pharmacy = await Pharmacy.findById(req.user.id);
    res.json(pharmacy.medicines);
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

app.post("/api/pharmacy/medicines", authenticateToken, async (req, res) => {
  try {
    const pharmacy = await Pharmacy.findById(req.user.id);
    const { name, price, stock, category, manufacturer } = req.body;

    pharmacy.medicines.push({ name, price, stock, category, manufacturer });
    await pharmacy.save();

    res.json({
      message: "Medicine added successfully",
      medicines: pharmacy.medicines,
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

app.delete("/api/pharmacy/medicines/:id", authenticateToken, async (req, res) => {
  try {
    const pharmacy = await Pharmacy.findById(req.user.id);
    pharmacy.medicines = pharmacy.medicines.filter(med => med._id.toString() !== req.params.id);
    await pharmacy.save();
    res.json({ message: "Medicine deleted successfully", medicines: pharmacy.medicines });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

app.patch("/api/pharmacy/medicines/:id/stock", authenticateToken, async (req, res) => {
  try {
    const pharmacy = await Pharmacy.findById(req.user.id);
    const medicine = pharmacy.medicines.id(req.params.id);
    if (!medicine) {
      return res.status(404).json({ message: "Medicine not found" });
    }
    
    const { amount } = req.body;
    medicine.stock += amount;
    
    await pharmacy.save();
    res.json({ message: "Stock updated successfully", medicines: pharmacy.medicines });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

// Search medicines in nearby pharmacies
app.post("/api/search-medicines", authenticateToken, async (req, res) => {
  try {
    const { medicineName, userLocation } = req.body;

    const pharmacies = await Pharmacy.find({
      "medicines.name": { $regex: medicineName, $options: "i" },
    });

    const results = pharmacies.map((pharmacy) => {
      const medicine = pharmacy.medicines.find((med) =>
        med.name.toLowerCase().includes(medicineName.toLowerCase()),
      );

      // Calculate distance (simplified)
      const distance = calculateDistance(
        userLocation.latitude,
        userLocation.longitude,
        pharmacy.location.latitude,
        pharmacy.location.longitude,
      );

      return {
        pharmacy: {
          id: pharmacy._id,
          name: pharmacy.name,
          location: pharmacy.location,
          distance: distance.toFixed(2),
        },
        medicine: {
          name: medicine.name,
          price: medicine.price,
          stock: medicine.stock,
          availability:
            medicine.stock > 0
              ? medicine.stock > 10
                ? "Available"
                : "Low Stock"
              : "Out of Stock",
        },
      };
    });

    results.sort(
      (a, b) =>
        parseFloat(a.pharmacy.distance) - parseFloat(b.pharmacy.distance),
    );

    res.json(results);
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

// Generate Bill with QR
app.post("/api/pharmacy/generate-bill", authenticateToken, async (req, res) => {
  try {
    const pharmacy = await Pharmacy.findById(req.user.id);
    const { customerInfo, items } = req.body;

    const billId = "BILL" + Date.now();
    const total = items.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0,
    );

    // Reduce stock for each medicine in the bill and record Sale
    let stockError = null;
    const salesToSave = [];

    for (const item of items) {
      const medicine = pharmacy.medicines.find((med) => med.name === item.name);
      if (medicine) {
        if (medicine.stock < item.quantity) {
          stockError = `Not enough stock for ${item.name}`;
          break;
        } else {
          const stockBefore = medicine.stock;
          medicine.stock -= item.quantity;
          const stockAfter = medicine.stock;

          const sale = new Sale({
            date: new Date(),
            pharmacyId: pharmacy._id,
            pharmacyName: pharmacy.name,
            pharmacyLocation: pharmacy.location?.address || "Unknown",
            medicineId: medicine._id?.toString() || item.name,
            medicineName: item.name,
            category: medicine.category || "Unknown",
            manufacturer: medicine.manufacturer || "Unknown",
            quantitySold: item.quantity,
            price: item.price,
            stockBefore: stockBefore,
            stockAfter: stockAfter,
            billId: billId,
            customerInfo: customerInfo,
            total: item.price * item.quantity,
            paid: false,
          });
          salesToSave.push(sale);
        }
      } else {
        stockError = `Medicine ${item.name} not found`;
        break;
      }
    }

    if (stockError) {
      return res.status(400).json({ message: stockError });
    }

    for (const sale of salesToSave) {
      await sale.save();
    }

    const billData = {
      billId,
      pharmacyName: pharmacy.name,
      customerInfo,
      items,
      total,
      date: new Date(),
    };

    const qrCode = await QRCode.toDataURL(JSON.stringify(billData));

    const bill = {
      billId,
      customerInfo,
      items,
      total,
      qrCode,
      paid: false,
    };

    pharmacy.bills.push(bill);
    await pharmacy.save();

    res.json({ bill: { ...bill, qrCode } });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

// Process QR Payment
app.post("/api/process-payment", async (req, res) => {
  try {
    const { billData } = req.body;
    const bill = JSON.parse(billData);

    const pharmacy = await Pharmacy.findOne({ name: bill.pharmacyName });
    if (!pharmacy) {
      return res.status(404).json({ message: "Pharmacy not found" });
    }

    // Update sales as paid
    await Sale.updateMany({ billId: bill.billId }, { $set: { paid: true } });

    // Mark bill as paid
    const pharmacyBill = pharmacy.bills.find((b) => b.billId === bill.billId);
    if (pharmacyBill) {
      pharmacyBill.paid = true;
    }

    await pharmacy.save();

    res.json({ message: "Payment processed successfully" });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

// AI Medicine Suggestions
app.post("/api/ai-suggestions", async (req, res) => {
  try {
    const { medicineName } = req.body;

    // Simple AI suggestion logic (can be enhanced with real AI)
    const suggestions = {
      paracetamol: ["Ibuprofen", "Aspirin", "Diclofenac"],
      amoxicillin: ["Azithromycin", "Ciprofloxacin", "Doxycycline"],
      omeprazole: ["Pantoprazole", "Esomeprazole", "Lansoprazole"],
      cetirizine: ["Loratadine", "Fexofenadine", "Diphenhydramine"],
      metformin: ["Glipizide", "Glyburide", "Pioglitazone"],
    };

    const alternatives = suggestions[medicineName.toLowerCase()] || [
      "No alternatives found",
    ];

    res.json({ alternatives });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

// Helper function to calculate distance
function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 6371; // Earth's radius in kilometers
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

// Get all sales for a pharmacy
app.get("/api/pharmacy/sales", authenticateToken, async (req, res) => {
  try {
    const pharmacy = await Pharmacy.findById(req.user.id);
    if (!pharmacy) {
      return res.status(404).json({ message: "Pharmacy not found" });
    }

    const sales = await Sale.find({ pharmacyId: pharmacy._id }).sort({
      date: -1,
    });
    res.json(sales);
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

// Get sales analytics and statistics
app.get(
  "/api/pharmacy/sales-analytics",
  authenticateToken,
  async (req, res) => {
    try {
      const pharmacy = await Pharmacy.findById(req.user.id);
      if (!pharmacy) {
        return res.status(404).json({ message: "Pharmacy not found" });
      }

      const { startDate, endDate } = req.query;
      const query = { pharmacyId: pharmacy._id };

      // Filter by date range if provided
      if (startDate || endDate) {
        query.date = {};
        if (startDate) query.date.$gte = new Date(startDate);
        if (endDate) query.date.$lte = new Date(endDate);
      }

      const sales = await Sale.find(query);

      // Calculate summary statistics
      const totalRevenue = sales.reduce(
        (sum, sale) => sum + (sale.total || 0),
        0,
      );
      const totalQuantitySold = sales.reduce(
        (sum, sale) => sum + sale.quantitySold,
        0,
      );
      const totalSales = sales.length;

      // Top selling medicines
      const medicineStats = {};
      sales.forEach((sale) => {
        if (!medicineStats[sale.medicineName]) {
          medicineStats[sale.medicineName] = {
            medicineName: sale.medicineName,
            category: sale.category,
            manufacturer: sale.manufacturer,
            quantity: 0,
            revenue: 0,
            count: 0,
          };
        }
        medicineStats[sale.medicineName].quantity += sale.quantitySold;
        medicineStats[sale.medicineName].revenue += sale.total || 0;
        medicineStats[sale.medicineName].count += 1;
      });

      const topMedicines = Object.values(medicineStats)
        .sort((a, b) => b.quantity - a.quantity)
        .slice(0, 10);

      // Sales by category
      const categoryStats = {};
      sales.forEach((sale) => {
        if (!categoryStats[sale.category]) {
          categoryStats[sale.category] = {
            category: sale.category,
            quantity: 0,
            revenue: 0,
          };
        }
        categoryStats[sale.category].quantity += sale.quantitySold;
        categoryStats[sale.category].revenue += sale.total || 0;
      });

      const salesByCategory = Object.values(categoryStats);

      // Daily sales trend
      const dailySalesMap = {};
      sales.forEach((sale) => {
        const dateKey = new Date(sale.date).toISOString().split("T")[0];
        if (!dailySalesMap[dateKey]) {
          dailySalesMap[dateKey] = {
            date: dateKey,
            quantity: 0,
            revenue: 0,
            count: 0,
          };
        }
        dailySalesMap[dateKey].quantity += sale.quantitySold;
        dailySalesMap[dateKey].revenue += sale.total || 0;
        dailySalesMap[dateKey].count += 1;
      });

      const dailySalesTrend = Object.values(dailySalesMap).sort(
        (a, b) => new Date(a.date) - new Date(b.date),
      );

      // Average order value
      const avgOrderValue = totalSales > 0 ? totalRevenue / totalSales : 0;

      res.json({
        summary: {
          totalRevenue: totalRevenue.toFixed(2),
          totalQuantitySold,
          totalSales,
          averageOrderValue: avgOrderValue.toFixed(2),
        },
        topMedicines,
        salesByCategory,
        dailySalesTrend,
        totalRecords: sales.length,
      });
    } catch (error) {
      res.status(500).json({ message: "Server error", error: error.message });
    }
  },
);

// Export sales data as CSV
app.get("/api/pharmacy/export-sales", authenticateToken, async (req, res) => {
  try {
    const pharmacy = await Pharmacy.findById(req.user.id);
    if (!pharmacy) {
      return res.status(404).json({ message: "Pharmacy not found" });
    }

    const sales = await Sale.find({ pharmacyId: pharmacy._id }).sort({
      date: -1,
    });

    // Create CSV content
    const headers = [
      "Date",
      "PharmacyID",
      "MedicineName",
      "Category",
      "Manufacturer",
      "QuantitySold",
      "Price",
      "StockBefore",
      "StockAfter",
      "Location",
      "BillID",
    ];

    const rows = sales.map((sale) => [
      new Date(sale.date).toISOString().split("T")[0],
      sale.pharmacyId.toString(),
      sale.medicineName,
      sale.category,
      sale.manufacturer,
      sale.quantitySold,
      sale.price,
      sale.stockBefore,
      sale.stockAfter,
      sale.pharmacyLocation,
      sale.billId,
    ]);

    const csvContent = [headers, ...rows]
      .map((row) => row.join(","))
      .join("\n");

    res.setHeader("Content-Type", "text/csv");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="sales_${new Date().toISOString().split("T")[0]}.csv"`,
    );
    res.send(csvContent);
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

// Reminder scheduling (server-side cron for logging missed reminders)
cron.schedule("* * * * *", async () => {
  // Every minute
  try {
    const now = new Date();
    const users = await User.find({ "reminders.isActive": true });

    for (const user of users) {
      for (const reminder of user.reminders) {
        if (
          reminder.isActive &&
          new Date(reminder.scheduledTime) <= now &&
          (!reminder.lastTaken ||
            new Date(reminder.lastTaken) < new Date(reminder.scheduledTime))
        ) {
          // Log missed reminder
          user.adherenceHistory.push({
            medicineId: reminder.medicineId,
            scheduledTime: reminder.scheduledTime,
            action: "missed",
          });
          reminder.missedCount += 1;
          await user.save();
        }
      }
    }
  } catch (error) {
    console.error("Cron job error:", error);
  }
});

// --- ORDERING ROUTES ---

// Get all pharmacies for patient to browse
app.get("/api/pharmacies", authenticateToken, async (req, res) => {
  try {
    const pharmacies = await Pharmacy.find({}, "name location email phone medicines").lean();
    res.json(pharmacies);
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

// Patient places an order
app.post("/api/user/order", authenticateToken, async (req, res) => {
  try {
    const { pharmacyId, items } = req.body;
    const user = await User.findById(req.user.id);
    const pharmacy = await Pharmacy.findById(pharmacyId);

    if (!pharmacy) {
      return res.status(404).json({ message: "Pharmacy not found" });
    }

    let totalAmount = 0;
    let stockError = null;

    // Check stock for all items
    for (const item of items) {
      const medicine = pharmacy.medicines.id(item.medicineId) || pharmacy.medicines.find(m => m.name === item.name);
      if (!medicine) {
        stockError = `Medicine ${item.name} not found in pharmacy`;
        break;
      }
      if (medicine.stock < item.quantity) {
        stockError = `Not enough stock for ${item.name}. Available: ${medicine.stock}`;
        break;
      }
      totalAmount += medicine.price * item.quantity;
    }

    if (stockError) {
      return res.status(400).json({ message: stockError });
    }

    // Deduct stock
    for (const item of items) {
      const medicine = pharmacy.medicines.id(item.medicineId) || pharmacy.medicines.find(m => m.name === item.name);
      medicine.stock -= item.quantity;
    }
    await pharmacy.save();

    // Create Order
    const order = new Order({
      patientId: user._id,
      patientName: user.name,
      pharmacyId: pharmacy._id,
      pharmacyName: pharmacy.name,
      items,
      totalAmount,
      status: 'Pending',
    });
    await order.save();

    // Push notification to Pharmacy
    pharmacy.notifications.push({
      message: `New order received from ${user.name}`,
      type: "info",
    });
    await pharmacy.save();

    res.status(201).json({ message: "Order placed successfully", order });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

// Get all pharmacies for patient to browse
app.get("/api/pharmacies", authenticateToken, async (req, res) => {
  try {
    const pharmacies = await Pharmacy.find({}, "name location email phone medicines").lean();
    res.json(pharmacies);
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

// Patient fetches their orders
app.get("/api/user/orders", authenticateToken, async (req, res) => {
  try {
    const orders = await Order.find({ patientId: req.user.id }).sort({ createdAt: -1 });
    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

// Pharmacy fetches incoming orders
app.get("/api/pharmacy/orders", authenticateToken, async (req, res) => {
  try {
    const orders = await Order.find({ pharmacyId: req.user.id }).sort({ createdAt: -1 });
    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

// Pharmacy updates order status
app.patch("/api/pharmacy/orders/:id/status", authenticateToken, async (req, res) => {
  try {
    const { status } = req.body;
    const order = await Order.findOne({ _id: req.params.id, pharmacyId: req.user.id });

    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    // If rejecting, restore the stock
    if (status === 'Rejected' && order.status !== 'Rejected') {
      const pharmacy = await Pharmacy.findById(order.pharmacyId);
      if (pharmacy) {
        for (const item of order.items) {
          const medicine = pharmacy.medicines.id(item.medicineId) || pharmacy.medicines.find(m => m.name === item.name);
          if (medicine) {
            medicine.stock += item.quantity;
          }
        }
        await pharmacy.save();
      }
    }

    order.status = status;
    await order.save();

    // Push notification to Patient
    const user = await User.findById(order.patientId);
    if (user) {
      user.notifications.push({
        message: `Your order has been ${status} by ${order.pharmacyName}`,
        type: status === "Accepted" || status === "Completed" ? "success" : status === "Rejected" ? "error" : "info",
      });
      await user.save();
    }

    res.json({ message: "Order status updated", order });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

// Get User Notifications
app.get("/api/user/notifications", authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    const sortedNotifs = user.notifications.sort((a, b) => new Date(b.date) - new Date(a.date));
    res.json(sortedNotifs);
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

// Mark User Notifications as Read
app.patch("/api/user/notifications/read", authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    user.notifications.forEach((n) => (n.read = true));
    await user.save();
    res.json({ message: "Notifications marked as read" });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

// Get Pharmacy Notifications
app.get("/api/pharmacy/notifications", authenticateToken, async (req, res) => {
  try {
    const pharmacy = await Pharmacy.findById(req.user.id);
    const sortedNotifs = pharmacy.notifications.sort((a, b) => new Date(b.date) - new Date(a.date));
    res.json(sortedNotifs);
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

// Mark Pharmacy Notifications as Read
app.patch("/api/pharmacy/notifications/read", authenticateToken, async (req, res) => {
  try {
    const pharmacy = await Pharmacy.findById(req.user.id);
    pharmacy.notifications.forEach((n) => (n.read = true));
    await pharmacy.save();
    res.json({ message: "Notifications marked as read" });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

// Page refresh on any frontend route
app.get(/^\/(?!api\/).*/, (req, res) => res.sendFile("index.html", { root: "dist" }));

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
