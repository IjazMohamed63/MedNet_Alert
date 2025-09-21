import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import QRCode from "qrcode";

const app = express();
const PORT = process.env.PORT || 5035;
const JWT_SECRET = "smartmedtrack_secret_key_2024";
const MONGODB_URI = "mongodb://localhost:27017/smartmedtrack";

// Middleware
app.use(cors());
app.use(express.json());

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
  createdAt: { type: Date, default: Date.now },
});

const User = mongoose.model("User", userSchema);
const Pharmacy = mongoose.model("Pharmacy", pharmacySchema);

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

// Search medicines in nearby pharmacies
app.post("/api/search-medicines", authenticateToken, async (req, res) => {
  try {
    const { medicineName, userLocation } = req.body;

    const pharmacies = await Pharmacy.find({
      "medicines.name": { $regex: medicineName, $options: "i" },
    });

    const results = pharmacies.map((pharmacy) => {
      const medicine = pharmacy.medicines.find((med) =>
        med.name.toLowerCase().includes(medicineName.toLowerCase())
      );

      // Calculate distance (simplified)
      const distance = calculateDistance(
        userLocation.latitude,
        userLocation.longitude,
        pharmacy.location.latitude,
        pharmacy.location.longitude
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
        parseFloat(a.pharmacy.distance) - parseFloat(b.pharmacy.distance)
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

    // Reduce stock for each medicine in the bill
    let stockError = null;
    items.forEach((item) => {
      const medicine = pharmacy.medicines.find((med) => med.name === item.name);
      if (medicine) {
        if (medicine.stock < item.quantity) {
          stockError = `Not enough stock for ${item.name}`;
        } else {
          medicine.stock -= item.quantity;
        }
      } else {
        stockError = `Medicine ${item.name} not found`;
      }
    });
    if (stockError) {
      return res.status(400).json({ message: stockError });
    }

    const billId = "BILL" + Date.now();
    const total = items.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0
    );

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

    // Update stock
    bill.items.forEach((item) => {
      const medicine = pharmacy.medicines.find((med) => med.name === item.name);
      if (medicine) {
        medicine.stock -= item.quantity;
      }
    });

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

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
