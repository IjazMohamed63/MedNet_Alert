import mongoose from "mongoose";

const MONGODB_URI = "mongodb://localhost:27017/smartmedtrack";

mongoose.connect(MONGODB_URI).then(async () => {
  const db = mongoose.connection.db;
  const sales = await db.collection('sales').find().toArray();
  console.log("SALES:", sales);
  mongoose.disconnect();
});
