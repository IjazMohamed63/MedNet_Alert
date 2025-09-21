import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  Plus,
  Trash2,
  QrCode,
  User,
  Phone,
  Mail,
  ShoppingCart,
  Check,
  Download,
} from "lucide-react";
import axios from "axios";
import toast from "react-hot-toast";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { useAuth } from "../context/AuthContext";

// Download bill as PDF (fixed version)
const downloadBill = (bill: Bill | null, pharmacyNameFromAuth?: string) => {
  if (!bill) {
    alert("No bill data available to download.");
    return;
  }
  if (!bill.items || !Array.isArray(bill.items) || bill.items.length === 0) {
    alert("No items in bill to download.");
    return;
  }
  try {
    const doc = new jsPDF();
    const pharmacyName = pharmacyNameFromAuth || "SmartMedTrack Pharmacy";
    const pageWidth = doc.internal.pageSize.getWidth();
    doc.setFontSize(20);
    doc.text(pharmacyName, pageWidth / 2, 18, { align: "center" });

    // Always use current date/time for download
    doc.setFontSize(11);
    const currentDate = new Date().toLocaleString();
    doc.text(`Date: ${currentDate}`, pageWidth / 2, 26, { align: "center" });

    doc.setFontSize(14);
    doc.text("Pharmacy Bill", pageWidth / 2, 34, { align: "center" });

    doc.setFontSize(10);
    doc.text(`Bill ID: ${bill.billId || "-"}`, 14, 44);
    doc.text(`Customer: ${bill.customerInfo?.name || "-"}`, 14, 50);
    doc.text(`Phone: ${bill.customerInfo?.phone || "-"}`, pageWidth - 14, 44, {
      align: "right",
    });
    doc.text(`Email: ${bill.customerInfo?.email || "-"}`, pageWidth - 14, 50, {
      align: "right",
    });

    autoTable(doc, {
      startY: 56,
      head: [["Product", "Qty", "Rate", "Amount"]],
      body: bill.items.map((item) => [
        item.name,
        String(item.quantity),
        "Rs. " + item.price,
        "Rs. " + item.price * item.quantity,
      ]),
      styles: { fontSize: 10 },
      headStyles: { fillColor: [99, 102, 241] },
    });

    const tableHeight = 56 + bill.items.length * 8 + 10;
    const totalY = tableHeight;
    doc.setFontSize(12);
    doc.text("Total: Rs. " + (bill.total || 0), pageWidth - 14, totalY, {
      align: "right",
    });

    const quote =
      "Your health, our priority. Thank you for trusting our pharmacy!";
    doc.setFontSize(11);
    const pageHeight = doc.internal.pageSize.getHeight();
    doc.text(quote, pageWidth / 2, pageHeight - 18, { align: "center" });

    doc.save(`pharmacy_bill_${bill.billId || "unknown"}.pdf`);
  } catch (error) {
    alert("Failed to generate PDF. Please try again. See console for details.");
    console.error("PDF Download Error:", error);
    console.error("Bill object:", bill);
  }
};

interface Medicine {
  _id?: string;
  name: string;
  price: number;
  stock: number;
  category: string;
  manufacturer: string;
}

interface BillItem {
  name: string;
  price: number;
  quantity: number;
}

interface Bill {
  billId: string;
  customerInfo: {
    name: string;
    phone: string;
    email: string;
  };
  items: BillItem[];
  total: number;
  qrCode: string;
  date: string;
}

const BillGeneration: React.FC = () => {
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [billItems, setBillItems] = useState<BillItem[]>([]);
  const [customerInfo, setCustomerInfo] = useState({
    name: "John Doe",
    phone: "+1-555-0123",
    email: "john.doe@example.com",
  });
  const [generatedBill, setGeneratedBill] = useState<Bill | null>(null);
  const [loading, setLoading] = useState(false);
  const [paymentProcessed, setPaymentProcessed] = useState(false);
  const { pharmacy } = useAuth();

  useEffect(() => {
    fetchMedicines();
  }, []);

  const fetchMedicines = async () => {
    try {
      const response = await axios.get(
        "http://localhost:5035/api/pharmacy/medicines"
      );
      setMedicines(response.data);
    } catch (error) {
      console.error("Error fetching medicines:", error);
      toast.error("Failed to load medicines");
    }
  };

  const addMedicineToCart = (medicine: Medicine) => {
    const existingItem = billItems.find((item) => item.name === medicine.name);

    if (existingItem) {
      if (existingItem.quantity >= medicine.stock) {
        toast.error("Cannot add more than available stock");
        return;
      }
      setBillItems(
        billItems.map((item) =>
          item.name === medicine.name
            ? { ...item, quantity: item.quantity + 1 }
            : item
        )
      );
    } else {
      setBillItems([
        ...billItems,
        {
          name: medicine.name,
          price: medicine.price,
          quantity: 1,
        },
      ]);
    }
    toast.success(`Added ${medicine.name} to bill`);
  };

  const updateQuantity = (medicineName: string, newQuantity: number) => {
    const medicine = medicines.find((m) => m.name === medicineName);
    if (medicine && newQuantity > medicine.stock) {
      toast.error("Cannot exceed available stock");
      return;
    }
    if (newQuantity <= 0) {
      removeMedicine(medicineName);
      return;
    }

    setBillItems(
      billItems.map((item) =>
        item.name === medicineName ? { ...item, quantity: newQuantity } : item
      )
    );
  };

  const removeMedicine = (medicineName: string) => {
    setBillItems(billItems.filter((item) => item.name !== medicineName));
    toast.success("Removed from bill");
  };

  const calculateTotal = () => {
    return billItems.reduce(
      (total, item) => total + item.price * item.quantity,
      0
    );
  };

  const generateBill = async () => {
    if (billItems.length === 0) {
      toast.error("Please add at least one medicine to the bill");
      return;
    }

    if (!customerInfo.name || !customerInfo.phone) {
      toast.error("Please enter customer name and phone");
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post(
        "http://localhost:5035/api/pharmacy/generate-bill",
        {
          customerInfo,
          items: billItems,
        }
      );

      setGeneratedBill(response.data.bill);
      toast.success("Bill generated successfully with QR code");
    } catch (error) {
      console.error("Error generating bill:", error);
      toast.error("Failed to generate bill");
    } finally {
      setLoading(false);
    }
  };

  const simulatePayment = async () => {
    if (!generatedBill) return;

    setLoading(true);
    try {
      // Simulate QR code scanning and payment
      await axios.post("http://localhost:5035/api/process-payment", {
        billData: JSON.stringify({
          billId: generatedBill.billId,
          pharmacyName: "Demo Pharmacy", // This would come from auth context
          customerInfo: generatedBill.customerInfo,
          items: generatedBill.items,
          total: generatedBill.total,
          date: new Date(),
        }),
      });

      setPaymentProcessed(true);
      toast.success("Payment processed successfully! Stock updated.");

      // Reset form
      setTimeout(() => {
        setBillItems([]);
        setGeneratedBill(null);
        setPaymentProcessed(false);
        setCustomerInfo({
          name: "John Doe",
          phone: "+1-555-0123",
          email: "john.doe@example.com",
        });
        fetchMedicines(); // Refresh to show updated stock
      }, 3000);
    } catch (error) {
      console.error("Error processing payment:", error);
      toast.error("Payment processing failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-purple-500 to-pink-600 rounded-xl p-6 text-white">
        <h2 className="text-3xl font-bold mb-2">
          Bill Generation & QR Payment
        </h2>
        <p className="text-purple-100">
          Generate bills with QR codes for seamless customer payments
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Side - Medicine Selection */}
        <div className="space-y-6">
          {/* Customer Information */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-xl shadow-lg p-6 border border-gray-100"
          >
            <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center">
              <User className="w-6 h-6 mr-2" />
              Customer Information
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Customer Name
                </label>
                <input
                  type="text"
                  value={customerInfo.name}
                  onChange={(e) =>
                    setCustomerInfo({ ...customerInfo, name: e.target.value })
                  }
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  placeholder="Enter customer name"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Phone Number
                </label>
                <input
                  type="tel"
                  value={customerInfo.phone}
                  onChange={(e) =>
                    setCustomerInfo({ ...customerInfo, phone: e.target.value })
                  }
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  placeholder="Enter phone number"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Email (Optional)
                </label>
                <input
                  type="email"
                  value={customerInfo.email}
                  onChange={(e) =>
                    setCustomerInfo({ ...customerInfo, email: e.target.value })
                  }
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  placeholder="Enter email address"
                />
              </div>
            </div>
          </motion.div>

          {/* Available Medicines */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-white rounded-xl shadow-lg p-6 border border-gray-100"
          >
            <h3 className="text-xl font-bold text-gray-800 mb-4">
              Available Medicines
            </h3>

            <div className="max-h-96 overflow-y-auto space-y-3">
              {medicines.map((medicine, index) => (
                <div
                  key={medicine._id || index}
                  className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                >
                  <div className="flex-1">
                    <div className="font-semibold text-gray-800">
                      {medicine.name}
                    </div>
                    <div className="text-sm text-gray-600">
                      ₹{medicine.price} • Stock: {medicine.stock}
                    </div>
                    <div className="text-xs text-gray-500">
                      {medicine.category}
                    </div>
                  </div>

                  <button
                    onClick={() => addMedicineToCart(medicine)}
                    disabled={medicine.stock === 0}
                    className="bg-gradient-to-r from-purple-500 to-pink-600 text-white px-4 py-2 rounded-lg hover:from-purple-600 hover:to-pink-700 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add</span>
                  </button>
                </div>
              ))}
            </div>
          </motion.div>
        </div>

        {/* Right Side - Bill Cart */}
        <div className="space-y-6">
          {/* Cart Items */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-white rounded-xl shadow-lg p-6 border border-gray-100"
          >
            <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center">
              <ShoppingCart className="w-6 h-6 mr-2" />
              Bill Items
            </h3>

            {billItems.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <ShoppingCart className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                <p>No items added to bill</p>
              </div>
            ) : (
              <div className="space-y-3">
                {billItems.map((item, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between p-4 bg-gray-50 rounded-lg"
                  >
                    <div className="flex-1">
                      <div className="font-semibold text-gray-800">
                        {item.name}
                      </div>
                      <div className="text-sm text-gray-600">
                        ₹{item.price} each
                      </div>
                    </div>

                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() =>
                          updateQuantity(item.name, item.quantity - 1)
                        }
                        className="w-8 h-8 bg-gray-200 text-gray-600 rounded-full hover:bg-gray-300 transition-colors"
                      >
                        -
                      </button>

                      <span className="w-12 text-center font-semibold">
                        {item.quantity}
                      </span>

                      <button
                        onClick={() =>
                          updateQuantity(item.name, item.quantity + 1)
                        }
                        className="w-8 h-8 bg-gray-200 text-gray-600 rounded-full hover:bg-gray-300 transition-colors"
                      >
                        +
                      </button>

                      <button
                        onClick={() => removeMedicine(item.name)}
                        className="ml-2 p-2 text-red-500 hover:bg-red-50 rounded-full transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}

                {/* Total */}
                <div className="border-t pt-4 mt-4">
                  <div className="flex justify-between items-center text-xl font-bold">
                    <span>Total:</span>
                    <span className="text-green-600">₹{calculateTotal()}</span>
                  </div>
                </div>
              </div>
            )}
          </motion.div>

          {/* Generate Bill Button */}
          {!generatedBill && (
            <button
              onClick={generateBill}
              disabled={loading || billItems.length === 0}
              className="w-full bg-gradient-to-r from-purple-500 to-pink-600 text-white py-4 rounded-lg font-semibold hover:from-purple-600 hover:to-pink-700 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
            >
              <QrCode className="w-5 h-5" />
              <span>{loading ? "Generating..." : "Generate Bill with QR"}</span>
            </button>
          )}

          {/* Generated Bill with QR */}
          {generatedBill && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-xl shadow-lg p-6 border border-gray-100"
            >
              <h3 className="text-xl font-bold text-gray-800 mb-4">
                Generated Bill
              </h3>
              <div className="text-center mb-6">
                <img
                  src={generatedBill.qrCode}
                  alt="QR Code"
                  className="w-48 h-48 mx-auto mb-4 border rounded-lg"
                />
                <p className="text-sm text-gray-600">
                  Customer can scan this QR code to pay
                </p>
                <p className="text-xs text-gray-500 mt-2">
                  Bill ID: {generatedBill.billId}
                </p>
                <button
                  onClick={() => downloadBill(generatedBill, pharmacy?.name)}
                  className="mt-4 bg-gradient-to-r from-blue-500 to-blue-700 text-white px-4 py-2 rounded-lg flex items-center justify-center mx-auto space-x-2 hover:from-blue-600 hover:to-blue-800"
                >
                  <Download className="w-4 h-4 mr-2" />
                  <span>Download Bill (PDF)</span>
                </button>
              </div>
              {!paymentProcessed ? (
                <button
                  onClick={simulatePayment}
                  disabled={loading}
                  className="w-full bg-gradient-to-r from-green-500 to-teal-600 text-white py-3 rounded-lg font-semibold hover:from-green-600 hover:to-teal-700 transition-all duration-300 disabled:opacity-50"
                >
                  {loading ? "Processing..." : "Simulate QR Payment"}
                </button>
              ) : (
                <div className="text-center">
                  <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Check className="w-8 h-8 text-green-600" />
                  </div>
                  <p className="text-green-600 font-semibold text-lg">
                    Payment Successful!
                  </p>
                  <p className="text-gray-600 text-sm">
                    Stock has been updated automatically
                  </p>
                </div>
              )}
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
};

export default BillGeneration;
