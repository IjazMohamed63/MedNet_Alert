import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Plus, Pill, Clock, AlertTriangle, Edit, Trash2, ShoppingCart } from "lucide-react";
import axios from "axios";
import toast from "react-hot-toast";
import { useNavigate } from "react-router-dom";

interface Medicine {
  _id: string;
  name: string;
  dosage: string;
  frequency: number;
  quantity: number;
  remaining: number;
  duration: number;
  startDate: string;
  nextRefill: string;
}

const MyMedicines: React.FC = () => {
  const navigate = useNavigate();
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [refillMedicineId, setRefillMedicineId] = useState<string | null>(null);
  const [refillAmount, setRefillAmount] = useState<string>("");
  const [newMedicine, setNewMedicine] = useState({
    name: "",
    dosage: "",
    frequency: 1,
    quantity: 0,
    duration: 0,
  });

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
      toast.error("Failed to load medicines");
    } finally {
      setLoading(false);
    }
  };

  const handleAddMedicine = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await axios.post("http://localhost:5035/api/user/medicines", newMedicine);
      toast.success("Medicine added successfully");
      setNewMedicine({
        name: "",
        dosage: "",
        frequency: 1,
        quantity: 0,
        duration: 0,
      });
      setShowAddForm(false);
      fetchMedicines();
    } catch (error) {
      console.error("Error adding medicine:", error);
      toast.error("Failed to add medicine");
    }
  };

  const submitRefill = async () => {
    if (!refillMedicineId) return;
    
    const amount = parseInt(refillAmount);
    if (isNaN(amount) || amount <= 0) {
      toast.error("Please enter a valid number greater than 0");
      return;
    }
    
    try {
      await axios.patch(`http://localhost:5035/api/user/medicines/${refillMedicineId}/refill`, { amount });
      toast.success(`Successfully added ${amount} units`);
      setRefillMedicineId(null);
      fetchMedicines();
    } catch (error) {
      console.error("Error refilling medicine:", error);
      toast.error("Failed to refill medicine");
    }
  };

  const handleDeleteMedicine = async (id: string) => {
    if (window.confirm("Are you sure you want to delete this medicine card?")) {
      try {
        await axios.delete(`http://localhost:5035/api/user/medicines/${id}`);
        toast.success("Medicine deleted successfully");
        fetchMedicines();
      } catch (error) {
        console.error("Error deleting medicine:", error);
        toast.error("Failed to delete medicine");
      }
    }
  };

  const calculateDaysRemaining = (remaining: number, frequency: number) => {
    return Math.floor(remaining / frequency);
  };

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

  // Update getStatusColor and getStatusText to use days left
  const getStatusColor = (daysLeft: number) => {
    if (daysLeft > 3) return "bg-green-100 text-green-800";
    if (daysLeft > 0) return "bg-yellow-100 text-yellow-800";
    return "bg-red-100 text-red-800";
  };

  const getStatusText = (daysLeft: number) => {
    if (daysLeft > 3) return "Good Stock";
    if (daysLeft > 0) return "Low Stock";
    return "Critical";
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
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-gray-800">My Medicines</h2>
          <p className="text-gray-600">Track and manage your medicine intake</p>
        </div>
        <button
          onClick={() => setShowAddForm(true)}
          className="bg-gradient-to-r from-blue-500 to-purple-600 text-white px-6 py-3 rounded-lg font-semibold hover:from-blue-600 hover:to-purple-700 transition-all duration-300 flex items-center space-x-2"
        >
          <Plus className="w-5 h-5" />
          <span>Add Medicine</span>
        </button>
      </div>

      {/* Add Medicine Modal */}
      {showAddForm && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white rounded-xl p-8 max-w-md w-full"
          >
            <h3 className="text-2xl font-bold text-gray-800 mb-6">
              Add New Medicine
            </h3>

            <form onSubmit={handleAddMedicine} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Medicine Name
                </label>
                <input
                  type="text"
                  required
                  value={newMedicine.name}
                  onChange={(e) =>
                    setNewMedicine({ ...newMedicine, name: e.target.value })
                  }
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="e.g., Paracetamol"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Dosage
                </label>
                <input
                  type="text"
                  required
                  value={newMedicine.dosage}
                  onChange={(e) =>
                    setNewMedicine({ ...newMedicine, dosage: e.target.value })
                  }
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="e.g., 500mg"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Times per Day
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="6"
                    required
                    value={newMedicine.frequency}
                    onChange={(e) =>
                      setNewMedicine({
                        ...newMedicine,
                        frequency: parseInt(e.target.value),
                      })
                    }
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Total Quantity
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={newMedicine.quantity}
                    onChange={(e) =>
                      setNewMedicine({
                        ...newMedicine,
                        quantity: parseInt(e.target.value),
                      })
                    }
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Duration (Days)
                </label>
                <input
                  type="number"
                  min="1"
                  required
                  value={newMedicine.duration}
                  onChange={(e) =>
                    setNewMedicine({
                      ...newMedicine,
                      duration: parseInt(e.target.value),
                    })
                  }
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <div className="flex space-x-4 pt-4">
                <button
                  type="submit"
                  className="flex-1 bg-gradient-to-r from-blue-500 to-purple-600 text-white py-3 rounded-lg font-semibold hover:from-blue-600 hover:to-purple-700 transition-all duration-300"
                >
                  Add Medicine
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="flex-1 bg-gray-300 text-gray-700 py-3 rounded-lg font-semibold hover:bg-gray-400 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}

      {/* Summary */}
      <div className="flex gap-6 mb-4">
        <div className="flex items-center gap-2 bg-green-100 text-green-800 px-4 py-2 rounded-lg font-semibold">
          <span>Good Stock:</span>
          <span>{goodStockCount}</span>
        </div>
        <div className="flex items-center gap-2 bg-yellow-100 text-yellow-800 px-4 py-2 rounded-lg font-semibold">
          <span>Low Stock:</span>
          <span>{lowStockCount}</span>
        </div>
        <div className="flex items-center gap-2 bg-red-100 text-red-800 px-4 py-2 rounded-lg font-semibold">
          <span>Critical:</span>
          <span>{criticalStockCount}</span>
        </div>
      </div>

      {/* Medicines Grid */}
      {medicines.length === 0 ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-center py-16"
        >
          <Pill className="w-24 h-24 text-gray-300 mx-auto mb-6" />
          <h3 className="text-2xl font-bold text-gray-600 mb-4">
            No medicines added yet
          </h3>
          <p className="text-gray-500 mb-8">
            Start tracking your medicines by adding your first one
          </p>
          <button
            onClick={() => setShowAddForm(true)}
            className="bg-gradient-to-r from-blue-500 to-purple-600 text-white px-8 py-4 rounded-lg font-semibold hover:from-blue-600 hover:to-purple-700 transition-all duration-300"
          >
            Add Your First Medicine
          </button>
        </motion.div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {medicines.map((medicine, index) => {
            const remaining = getDynamicRemaining(medicine);
            const daysLeft = calculateDaysRemaining(
              remaining,
              medicine.frequency
            );
            const refillDate = (() => {
              const daysLeft = calculateDaysRemaining(
                getDynamicRemaining(medicine),
                medicine.frequency
              );
              const now = new Date();
              now.setHours(0, 0, 0, 0);
              const refill = new Date(
                now.getTime() + daysLeft * 24 * 60 * 60 * 1000
              );
              return refill.toLocaleDateString();
            })();
            return (
              <motion.div
                key={medicine._id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="bg-white rounded-xl shadow-lg border border-gray-100 overflow-hidden"
              >
                <div className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center space-x-3">
                      <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
                        <Pill className="w-6 h-6 text-white" />
                      </div>
                      <div>
                        <h3 className="font-bold text-gray-800 text-lg">
                          {medicine.name}
                        </h3>
                        <p className="text-gray-600">{medicine.dosage}</p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => {
                          setRefillMedicineId(medicine._id);
                          setRefillAmount("");
                        }}
                        className="p-2 text-indigo-600 bg-indigo-50 rounded-full hover:bg-indigo-100 transition-colors"
                        title="Add Refill"
                      >
                        <ShoppingCart className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteMedicine(medicine._id)}
                        className="p-2 text-red-600 bg-red-50 rounded-full hover:bg-red-100 transition-colors"
                        title="Delete Medicine"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-gray-600">Frequency:</span>
                      <span className="font-semibold">
                        {medicine.frequency}x per day
                      </span>
                    </div>

                    <div className="flex items-center justify-between mb-2">
                      <span className="text-gray-600">Remaining:</span>
                      <span className="font-semibold">
                        {remaining}/{medicine.quantity}
                      </span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-gray-600">Days left:</span>
                      <span className="font-semibold text-blue-600">
                        {daysLeft} days
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between mt-6 pt-4 border-t border-gray-100">
                    <div className="flex items-center text-gray-500 text-sm">
                      <span
                        className={`px-2 py-0.5 rounded-full text-xs font-semibold mr-2 ${getStatusColor(daysLeft)}`}
                      >
                        {getStatusText(daysLeft)}
                      </span>
                      <Clock className="w-4 h-4 mr-1" />
                      <span>Refill: {refillDate}</span>
                    </div>

                    {daysLeft <= 3 ? (
                      <div className="flex items-center text-red-500 text-sm">
                        <AlertTriangle className="w-4 h-4 mr-1" />
                        <span>
                          {daysLeft === 0
                            ? "Please refill, no more medicine left!"
                            : "Low Stock!"}
                        </span>
                      </div>
                    ) : null}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Refill Modal */}
      {refillMedicineId && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-xl shadow-xl w-full max-w-md p-6"
          >
            <h3 className="text-xl font-bold text-gray-800 mb-4">Refill Medicine</h3>
            <p className="text-gray-600 mb-4">How many pills/units did you buy?</p>
            <input
              type="number"
              value={refillAmount}
              onChange={(e) => setRefillAmount(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent mb-6"
              placeholder="e.g. 30"
              autoFocus
              onKeyDown={(e) => {
                if (e.key === 'Enter') submitRefill();
              }}
            />
            <div className="flex space-x-4">
              <button
                onClick={() => setRefillMedicineId(null)}
                className="flex-1 py-3 px-4 bg-gray-100 text-gray-700 rounded-lg font-semibold hover:bg-gray-200 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={submitRefill}
                className="flex-1 py-3 px-4 bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-lg font-semibold hover:from-blue-600 hover:to-purple-700 transition-colors"
              >
                Confirm
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
};

export default MyMedicines;
