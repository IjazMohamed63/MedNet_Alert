import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  Package,
  TrendingUp,
  DollarSign,
  Users,
  AlertTriangle,
  CheckCircle,
} from "lucide-react";
import axios from "axios";

interface Medicine {
  name: string;
  price: number;
  stock: number;
  category: string;
}

const PharmacyDashboardHome: React.FC = () => {
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchMedicines();
  }, []);

  const fetchMedicines = async () => {
    try {
      const response = await axios.get(
        "http://localhost:5035/api/pharmacy/medicines",
      );
      setMedicines(response.data);
    } catch (error) {
      console.error("Error fetching medicines:", error);
    } finally {
      setLoading(false);
    }
  };

  const totalValue = medicines.reduce(
    (sum, med) => sum + med.price * med.stock,
    0,
  );
  const lowStockCount = medicines.filter(
    (med) => med.stock <= 10 && med.stock > 0,
  ).length;
  const outOfStockCount = medicines.filter((med) => med.stock === 0).length;
  const inStockCount = medicines.filter((med) => med.stock > 10).length;

  const statsCards = [
    {
      title: "Total Medicines",
      value: medicines.length,
      icon: Package,
      color: "from-blue-500 to-blue-600",
      bgColor: "bg-blue-100",
      textColor: "text-blue-600",
    },
    {
      title: "Inventory Value",
      value: `₹${totalValue.toLocaleString()}`,
      icon: DollarSign,
      color: "from-green-500 to-green-600",
      bgColor: "bg-green-100",
      textColor: "text-green-600",
    },
    {
      title: "Low Stock Items",
      value: lowStockCount,
      icon: AlertTriangle,
      color: "from-yellow-500 to-yellow-600",
      bgColor: "bg-yellow-100",
      textColor: "text-yellow-600",
    },
    {
      title: "Out of Stock",
      value: outOfStockCount,
      icon: AlertTriangle,
      color: "from-red-500 to-red-600",
      bgColor: "bg-red-100",
      textColor: "text-red-600",
    },
  ];

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-gradient-to-r from-green-500 to-teal-600 rounded-xl p-6 text-white"
      >
        <h2 className="text-3xl font-bold mb-2">Pharmacy Dashboard</h2>
        <p className="text-green-100">
          Manage your pharmacy operations efficiently
        </p>
      </motion.div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statsCards.map((stat, index) => (
          <motion.div
            key={index}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            className="bg-white rounded-xl p-6 shadow-lg border border-gray-100 hover:shadow-xl transition-shadow"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm font-medium">
                  {stat.title}
                </p>
                <p className="text-2xl font-bold text-gray-800 mt-1">
                  {stat.value}
                </p>
              </div>
              <div
                className={`w-12 h-12 ${stat.bgColor} rounded-full flex items-center justify-center`}
              >
                <stat.icon className={`w-6 h-6 ${stat.textColor}`} />
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Quick Actions */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="grid grid-cols-1 md:grid-cols-3 gap-6"
      >
        <div className="bg-white rounded-xl p-6 shadow-lg border border-gray-100">
          <div className="text-center">
            <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Package className="w-8 h-8 text-blue-600" />
            </div>
            <h3 className="text-lg font-bold text-gray-800 mb-2">
              Manage Inventory
            </h3>
            <p className="text-gray-600 text-sm mb-4">
              Add, update, and track your medicine stock
            </p>
            <button className="bg-gradient-to-r from-blue-500 to-blue-600 text-white px-6 py-2 rounded-lg hover:from-blue-600 hover:to-blue-700 transition-colors">
              Go to Inventory
            </button>
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-lg border border-gray-100">
          <div className="text-center">
            <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <TrendingUp className="w-8 h-8 text-purple-600" />
            </div>
            <h3 className="text-lg font-bold text-gray-800 mb-2">
              Generate Bills
            </h3>
            <p className="text-gray-600 text-sm mb-4">
              Create QR-enabled bills for customers
            </p>
            <button className="bg-gradient-to-r from-purple-500 to-purple-600 text-white px-6 py-2 rounded-lg hover:from-purple-600 hover:to-purple-700 transition-colors">
              Generate Bill
            </button>
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-lg border border-gray-100">
          <div className="text-center">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Users className="w-8 h-8 text-green-600" />
            </div>
            <h3 className="text-lg font-bold text-gray-800 mb-2">
              Customer Service
            </h3>
            <p className="text-gray-600 text-sm mb-4">
              Assist customers with their medicine needs
            </p>
            <button className="bg-gradient-to-r from-green-500 to-green-600 text-white px-6 py-2 rounded-lg hover:from-green-600 hover:to-green-700 transition-colors">
              View Orders
            </button>
          </div>
        </div>
      </motion.div>

      {/* Recent Activity & Stock Status */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Stock Alerts */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="bg-white rounded-xl shadow-lg border border-gray-100"
        >
          <div className="p-6 border-b border-gray-100">
            <h3 className="text-xl font-bold text-gray-800">Stock Alerts</h3>
          </div>
          <div className="p-6">
            {medicines.filter((med) => med.stock <= 10).length === 0 ? (
              <div className="text-center py-8">
                <CheckCircle className="w-16 h-16 text-green-400 mx-auto mb-4" />
                <p className="text-gray-500">All medicines are well stocked!</p>
              </div>
            ) : (
              <div className="space-y-3">
                {medicines
                  .filter((med) => med.stock <= 10)
                  .slice(0, 5)
                  .map((medicine, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                    >
                      <div>
                        <div className="font-semibold text-gray-800">
                          {medicine.name}
                        </div>
                        <div className="text-sm text-gray-600">
                          {medicine.category}
                        </div>
                      </div>
                      <div className="text-right">
                        <div
                          className={`font-semibold ${medicine.stock === 0 ? "text-red-600" : "text-yellow-600"}`}
                        >
                          {medicine.stock === 0
                            ? "Out of Stock"
                            : `${medicine.stock} left`}
                        </div>
                        <div className="text-sm text-gray-500">
                          ₹{medicine.price}
                        </div>
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>
        </motion.div>

        {/* Top Categories */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="bg-white rounded-xl shadow-lg border border-gray-100"
        >
          <div className="p-6 border-b border-gray-100">
            <h3 className="text-xl font-bold text-gray-800">
              Medicine Categories
            </h3>
          </div>
          <div className="p-6">
            {Array.from(new Set(medicines.map((med) => med.category))).map(
              (category, index) => {
                const categoryMedicines = medicines.filter(
                  (med) => med.category === category,
                );
                const categoryValue = categoryMedicines.reduce(
                  (sum, med) => sum + med.price * med.stock,
                  0,
                );

                return (
                  <div
                    key={index}
                    className="flex items-center justify-between p-3 bg-gray-50 rounded-lg mb-3"
                  >
                    <div>
                      <div className="font-semibold text-gray-800">
                        {category}
                      </div>
                      <div className="text-sm text-gray-600">
                        {categoryMedicines.length} medicines
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-semibold text-green-600">
                        ₹{categoryValue.toLocaleString()}
                      </div>
                      <div className="text-sm text-gray-500">Total Value</div>
                    </div>
                  </div>
                );
              },
            )}
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default PharmacyDashboardHome;
