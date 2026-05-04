import mongoose from "mongoose";

const MONGODB_URI = "mongodb://localhost:27017/smartmedtrack";

mongoose.connect(MONGODB_URI).then(async () => {
  const db = mongoose.connection.db;
  const pharmacies = await db.collection('pharmacies').find().toArray();
  for (const p of pharmacies) {
    console.log("Pharmacy:", p.name, "Bills:", p.bills.length);
    console.log("Medicines:", p.medicines.map(m => `${m.name}: ${m.stock}`).join(", "));
    console.log("Bills details:", p.bills.slice(-1)); // print last bill
  }
  mongoose.disconnect();
});
