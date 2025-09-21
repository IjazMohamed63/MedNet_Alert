import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Pill, Clock, AlertTriangle, CheckCircle } from "lucide-react";
import axios from "axios";

interface Medicine {
  _id: string;
  name: string;
  dosage: string;
  frequency: number;
  quantity: number;
  remaining: number;
  nextRefill: string;
  startDate?: string; // Added for dynamic calculation
}

const Dashboard: React.FC = () => {
  // Always calculate remaining dynamically based on startDate, quantity, frequency, and today
  const getDynamicRemaining = (medicine: Medicine) => {
    if (!medicine.startDate) return medicine.remaining;
    const now = new Date();
    const start = new Date(medicine.startDate);
    const daysPassed = Math.floor(
      (now.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)
    );
    const taken = daysPassed * medicine.frequency;
    return Math.max(0, medicine.quantity - taken);
  };
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchMedicines();
  }, []);

  const fetchMedicines = async () => {
    try {
      const response = await axios.get(
        "http://localhost:5035/api/user/medicines"
      );
      setMedicines(response.data);
    } catch (error) {
      console.error("Error fetching medicines:", error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (remaining: number, total: number) => {
    const percentage = (remaining / total) * 100;
    if (percentage > 50) return "text-green-600 bg-green-100";
    if (percentage > 20) return "text-yellow-600 bg-yellow-100";
    return "text-red-600 bg-red-100";
  };

  const getStatusIcon = (remaining: number, total: number) => {
    const percentage = (remaining / total) * 100;
    if (percentage > 50) return <CheckCircle className="w-5 h-5" />;
    if (percentage > 20) return <Clock className="w-5 h-5" />;
    return <AlertTriangle className="w-5 h-5" />;
  };

  // (Removed unused getStockStatus)

  // --- Use the same logic as MyMedicines for stock status ---
  const calculateDaysRemaining = (remaining: number, frequency: number) => {
    if (frequency === 0) return 0;
    return Math.floor(remaining / frequency);
  };

  // Use dynamic remaining for all stock status calculations
  const goodStockCount = medicines.filter((med) => {
    const remaining = getDynamicRemaining(med);
    const daysLeft = calculateDaysRemaining(remaining, med.frequency);
    return daysLeft > 3;
  }).length;

  const lowStockCount = medicines.filter((med) => {
    const remaining = getDynamicRemaining(med);
    const daysLeft = calculateDaysRemaining(remaining, med.frequency);
    return daysLeft > 0 && daysLeft <= 3;
  }).length;

  const criticalStockCount = medicines.filter((med) => {
    const remaining = getDynamicRemaining(med);
    const daysLeft = calculateDaysRemaining(remaining, med.frequency);
    return daysLeft <= 0;
  }).length;

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-gradient-to-r from-blue-500 to-purple-600 rounded-xl p-6 text-white"
      >
        <h2 className="text-3xl font-bold mb-2">Health Dashboard</h2>
        <p className="text-blue-100">
          Monitor your medicine intake and stay healthy
        </p>
      </motion.div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-white rounded-xl p-6 shadow-lg border border-gray-100"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm">Total Medicines</p>
              <p className="text-2xl font-bold text-gray-800">
                {medicines.length}
              </p>
            </div>
            <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
              <Pill className="w-6 h-6 text-blue-600" />
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-white rounded-xl p-6 shadow-lg border border-gray-100"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm">Low Stock</p>
              <p className="text-2xl font-bold text-yellow-600">
                {lowStockCount}
              </p>
            </div>
            <div className="w-12 h-12 bg-yellow-100 rounded-full flex items-center justify-center">
              <AlertTriangle className="w-6 h-6 text-yellow-600" />
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-white rounded-xl p-6 shadow-lg border border-gray-100"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm">Critical</p>
              <p className="text-2xl font-bold text-red-600">
                {criticalStockCount}
              </p>
            </div>
            <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center">
              <Clock className="w-6 h-6 text-red-600" />
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="bg-white rounded-xl p-6 shadow-lg border border-gray-100"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm">Well Stocked</p>
              <p className="text-2xl font-bold text-green-600">
                {goodStockCount}
              </p>
            </div>
            <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
              <CheckCircle className="w-6 h-6 text-green-600" />
            </div>
          </div>
        </motion.div>
      </div>

      {/* Recent Medicines */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
        className="bg-white rounded-xl shadow-lg border border-gray-100"
      >
        <div className="p-6 border-b border-gray-100">
          <h3 className="text-xl font-bold text-gray-800">
            Medicine Status Overview
          </h3>
        </div>

        <div className="p-6">
          {medicines.length === 0 ? (
            <div className="text-center py-8">
              <Pill className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500 text-lg">No medicines added yet</p>
              <p className="text-gray-400">
                Start by adding your first medicine
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {medicines.map((medicine, index) => {
                const remaining = getDynamicRemaining(medicine);
                return (
                  <motion.div
                    key={medicine._id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.1 }}
                    className="flex items-center justify-between p-4 bg-gray-50 rounded-lg"
                  >
                    <div className="flex items-center space-x-4">
                      <div
                        className={`p-2 rounded-full ${getStatusColor(
                          remaining,
                          medicine.quantity
                        )}`}
                      >
                        {getStatusIcon(remaining, medicine.quantity)}
                      </div>
                      <div>
                        <h4 className="font-semibold text-gray-800">
                          {medicine.name}
                        </h4>
                        <p className="text-sm text-gray-600">
                          {medicine.dosage}
                        </p>
                      </div>
                    </div>

                    <div className="text-right">
                      <p className="font-semibold text-gray-800">
                        {remaining}/{medicine.quantity} left
                      </p>
                      <p className="text-sm text-gray-600">
                        {medicine.frequency}x daily
                      </p>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
};

export default Dashboard;
