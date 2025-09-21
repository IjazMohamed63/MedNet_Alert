// seedPharmacy.js
import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const MONGODB_URI = "mongodb://localhost:27017/smartmedtrack";

const pharmacySchema = new mongoose.Schema({
  name: String,
  email: String,
  phone: String,
  password: String,
  licenseNumber: { type: String, required: true, unique: true },
  location: {
    latitude: Number,
    longitude: Number,
    address: String,
  },
  medicines: Array,
  bills: Array,
  createdAt: { type: Date, default: Date.now },
});

const Pharmacy = mongoose.model("Pharmacy", pharmacySchema);

async function seed() {
  await mongoose.connect(MONGODB_URI);

  const hashedPassword = await bcrypt.hash("pharmacy123", 10);

  const betaPharmacy = new Pharmacy({
    name: "Beta Pharmacy",
    email: "beta_pharmacy_unique@example.com",
    phone: "+91 9000000020",
    password: hashedPassword,
    licenseNumber: "BETA123456",
    location: {
      latitude: 9.8857, // Madurai Thiruparankundram
      longitude: 78.0731,
      address: "Madurai, Thiruparankundram",
    },
    medicines: [
      {
        name: "Paracetamol 500mg",
        price: 25,
        stock: 100,
        category: "Pain Relief",
        manufacturer: "ABC Pharma",
      },
      {
        name: "Ibuprofen 400mg",
        price: 30,
        stock: 80,
        category: "Pain Relief",
        manufacturer: "Beta Labs",
      },
    ],
    bills: [],
  });

  await betaPharmacy.save();
  console.log("Beta pharmacies added!");
  await mongoose.disconnect();
}

seed().catch(console.error);
