import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import {
  TrendingUp,
  DollarSign,
  ShoppingCart,
  Package,
  Calendar,
  Download,
  Filter,
} from "lucide-react";
import axios from "axios";
import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext";

interface SalesAnalytics {
  summary: {
    totalRevenue: string;
    totalQuantitySold: number;
    totalSales: number;
    averageOrderValue: string;
  };
  topMedicines: Array<{
    medicineName: string;
    category: string;
    manufacturer: string;
    quantity: number;
    revenue: number;
    count: number;
  }>;
  salesByCategory: Array<{
    category: string;
    quantity: number;
    revenue: number;
  }>;
  dailySalesTrend: Array<{
    date: string;
    quantity: number;
    revenue: number;
    count: number;
  }>;
}

interface Sale {
  _id: string;
  date: string;
  medicineName: string;
  category: string;
  manufacturer: string;
  quantitySold: number;
  price: number;
  stockBefore: number;
  stockAfter: number;
  billId: string;
  total: number;
}

const SalesAnalytics: React.FC = () => {
  const [analytics, setAnalytics] = useState<SalesAnalytics | null>(null);
  const [sales, setSales] = useState<Sale[]>([]);
  const [loading, setLoading] = useState(true);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [filteredView, setFilteredView] = useState("all");
  const { pharmacy } = useAuth();

  const COLORS = [
    "#3B82F6",
    "#10B981",
    "#F59E0B",
    "#EF4444",
    "#8B5CF6",
    "#EC4899",
    "#14B8A6",
    "#F97316",
  ];

  useEffect(() => {
    fetchAnalytics();
    fetchSales();
  }, []);

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      const query = new URLSearchParams();
      if (startDate) query.append("startDate", startDate);
      if (endDate) query.append("endDate", endDate);

      const response = await axios.get(
        `http://localhost:5035/api/pharmacy/sales-analytics?${query.toString()}`,
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("pharmacyToken")}`,
          },
        },
      );

      setAnalytics(response.data);
    } catch (error) {
      console.error("Error fetching analytics:", error);
      toast.error("Failed to load sales analytics");
    } finally {
      setLoading(false);
    }
  };

  const fetchSales = async () => {
    try {
      const response = await axios.get(
        "http://localhost:5035/api/pharmacy/sales",
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("pharmacyToken")}`,
          },
        },
      );
      setSales(response.data);
    } catch (error) {
      console.error("Error fetching sales:", error);
    }
  };

  const handleExport = async () => {
    try {
      const response = await axios.get(
        "http://localhost:5035/api/pharmacy/export-sales",
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("pharmacyToken")}`,
          },
          responseType: "blob",
        },
      );

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute(
        "download",
        `sales_${new Date().toISOString().split("T")[0]}.csv`,
      );
      document.body.appendChild(link);
      link.click();
      link?.remove();
      toast.success("Sales data exported successfully");
    } catch (error) {
      console.error("Error exporting sales:", error);
      toast.error("Failed to export sales data");
    }
  };

  function handleFilterApply() {
        fetchAnalytics();
    }

  if (loading) {
    return (
      <div className="flex justify-center items-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (!analytics) {
    return (
      <div className="text-center py-12 text-gray-500">
        <p>No sales data available yet</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-gradient-to-r from-blue-500 to-cyan-600 rounded-xl p-6 text-white"
      >
        <h2 className="text-3xl font-bold mb-2">Sales Analytics</h2>
        <p className="text-blue-100">Track your pharmacy sales performance</p>
      </motion.div>

      {/* Filter Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-xl shadow-lg p-6 border border-gray-100"
      >
        <div className="flex items-center justify-between gap-4 mb-4">
          <h3 className="text-lg font-semibold text-gray-800 flex items-center">
            <Filter className="w-5 h-5 mr-2" />
            Date Filter
          </h3>
          <button
            onClick={handleFilterApply}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Apply Filter
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Start Date
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              End Date
            </label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div className="flex items-end">
            <button
              onClick={handleExport}
              className="w-full px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center justify-center gap-2"
            >
              <Download className="w-4 h-4" />
              Export CSV
            </button>
          </div>
        </div>
      </motion.div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0 }}
          className="bg-white rounded-xl shadow-lg p-6 border-l-4 border-blue-500"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm mb-1">Total Revenue</p>
              <p className="text-2xl font-bold text-gray-800">
                ₹{analytics.summary.totalRevenue}
              </p>
            </div>
            <div className="bg-blue-100 p-3 rounded-full">
              <DollarSign className="w-6 h-6 text-blue-600" />
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-white rounded-xl shadow-lg p-6 border-l-4 border-green-500"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm mb-1">Total Sales</p>
              <p className="text-2xl font-bold text-gray-800">
                {analytics.summary.totalSales}
              </p>
            </div>
            <div className="bg-green-100 p-3 rounded-full">
              <ShoppingCart className="w-6 h-6 text-green-600" />
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-white rounded-xl shadow-lg p-6 border-l-4 border-orange-500"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm mb-1">Qty Sold</p>
              <p className="text-2xl font-bold text-gray-800">
                {analytics.summary.totalQuantitySold}
              </p>
            </div>
            <div className="bg-orange-100 p-3 rounded-full">
              <Package className="w-6 h-6 text-orange-600" />
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-white rounded-xl shadow-lg p-6 border-l-4 border-purple-500"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm mb-1">Avg Order Value</p>
              <p className="text-2xl font-bold text-gray-800">
                ₹{analytics.summary.averageOrderValue}
              </p>
            </div>
            <div className="bg-purple-100 p-3 rounded-full">
              <TrendingUp className="w-6 h-6 text-purple-600" />
            </div>
          </div>
        </motion.div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Daily Sales Trend */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-xl shadow-lg p-6 border border-gray-100"
        >
          <h3 className="text-lg font-semibold text-gray-800 mb-4">
            Daily Sales Trend
          </h3>
          {analytics.dailySalesTrend.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={analytics.dailySalesTrend}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="revenue"
                  stroke="#3B82F6"
                  name="Revenue (₹)"
                />
                <Line
                  type="monotone"
                  dataKey="quantity"
                  stroke="#10B981"
                  name="Quantity"
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-gray-500 text-center py-8">
              No sales data available
            </p>
          )}
        </motion.div>

        {/* Sales by Category */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-xl shadow-lg p-6 border border-gray-100"
        >
          <h3 className="text-lg font-semibold text-gray-800 mb-4">
            Sales by Category
          </h3>
          {analytics.salesByCategory.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={analytics.salesByCategory}
                  dataKey="quantity"
                  nameKey="category"
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  label
                >
                  {analytics.salesByCategory.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={COLORS[index % COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-gray-500 text-center py-8">
              No category data available
            </p>
          )}
        </motion.div>
      </div>

      {/* Top Selling Medicines */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-xl shadow-lg p-6 border border-gray-100"
      >
        <h3 className="text-lg font-semibold text-gray-800 mb-4">
          Top 10 Selling Medicines
        </h3>
        {analytics.topMedicines.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b-2 border-gray-200">
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">
                    Medicine
                  </th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">
                    Category
                  </th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">
                    Quantity
                  </th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">
                    Revenue
                  </th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">
                    Transactions
                  </th>
                </tr>
              </thead>
              <tbody>
                {analytics.topMedicines.map((medicine, index) => (
                  <tr
                    key={index}
                    className="border-b border-gray-100 hover:bg-gray-50"
                  >
                    <td className="py-3 px-4 text-gray-800 font-medium">
                      {medicine.medicineName}
                    </td>
                    <td className="py-3 px-4 text-gray-600">
                      <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm">
                        {medicine.category}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-gray-800 font-semibold">
                      {medicine.quantity}
                    </td>
                    <td className="py-3 px-4 text-green-600 font-semibold">
                      ₹{medicine.revenue.toFixed(2)}
                    </td>
                    <td className="py-3 px-4 text-gray-600">
                      {medicine.count}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-gray-500 text-center py-8">
            No sales records available
          </p>
        )}
      </motion.div>

      {/* Recent Sales */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-xl shadow-lg p-6 border border-gray-100"
      >
        <h3 className="text-lg font-semibold text-gray-800 mb-4">
          Recent Sales Records
        </h3>
        {sales.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b-2 border-gray-200">
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">
                    Date
                  </th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">
                    Medicine
                  </th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">
                    Qty
                  </th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">
                    Price
                  </th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">
                    Total
                  </th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">
                    Bill ID
                  </th>
                </tr>
              </thead>
              <tbody>
                {sales.slice(0, 10).map((sale, index) => (
                  <tr
                    key={index}
                    className="border-b border-gray-100 hover:bg-gray-50"
                  >
                    <td className="py-3 px-4 text-gray-800">
                      {new Date(sale.date).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-4 text-gray-800">
                      {sale.medicineName}
                    </td>
                    <td className="py-3 px-4 text-gray-800">
                      {sale.quantitySold}
                    </td>
                    <td className="py-3 px-4 text-gray-800">₹{sale.price}</td>
                    <td className="py-3 px-4 text-green-600 font-semibold">
                      ₹{sale.total.toFixed(2)}
                    </td>
                    <td className="py-3 px-4 text-blue-600 font-mono text-xs">
                      {sale.billId}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-gray-500 text-center py-8">
            No sales records available
          </p>
        )}
      </motion.div>
    </div>
  );
};

export default SalesAnalytics;
