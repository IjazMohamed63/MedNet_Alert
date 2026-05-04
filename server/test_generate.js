import mongoose from "mongoose";
import jwt from "jsonwebtoken";
import axios from "axios";

const JWT_SECRET = "smartmedtrack_secret_key_2024";
const MONGODB_URI = "mongodb://localhost:27017/smartmedtrack";

async function test() {
  await mongoose.connect(MONGODB_URI);
  const db = mongoose.connection.db;
  const pharmacy = await db.collection('pharmacies').findOne();
  if (!pharmacy) {
    console.log("No pharmacy found");
    return;
  }
  
  // Refill Dolo stock so we can buy it
  await db.collection('pharmacies').updateOne({_id: pharmacy._id, "medicines.name": "Dolo"}, {$set: {"medicines.$.stock": 100}});

  const token = jwt.sign({ id: pharmacy._id, role: "pharmacy" }, JWT_SECRET, { expiresIn: "24h" });
  
  console.log("Got token, testing generate-bill...");
  try {
    const res = await axios.post('http://localhost:5035/api/pharmacy/generate-bill', {
      customerInfo: { name: "Test User", phone: "123456" },
      items: [
        { name: "Dolo", price: 10, quantity: 2 }
      ]
    }, {
      headers: { Authorization: `Bearer ${token}` }
    });
    console.log("Generate bill success!", res.data.bill.billId);
  } catch (error) {
    console.error("API error:", error.response ? error.response.data : error.message);
  }
  
  mongoose.disconnect();
}

test();
