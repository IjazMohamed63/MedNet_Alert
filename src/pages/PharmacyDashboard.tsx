import React, { useState } from "react";
import { Routes, Route, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  Home,
  Package,
  QrCode,
  BarChart3,
  Settings,
  LogOut,
  Menu,
  X,
  Brain,
  TrendingUp,
  ClipboardList,
} from "lucide-react";
import PharmacyMedicines from "../components/PharmacyMedicines";
import BillGeneration from "../components/BillGeneration";
import PharmacyDashboardHome from "../components/PharmacyDashboardHome";
import PredictDemandSidebar from "../components/PredictDemandSidebar";
import SalesAnalytics from "../components/SalesAnalytics";
import PharmacySettings from "../components/PharmacySettings";
import PharmacyOrders from "../components/PharmacyOrders";
import NotificationDropdown from "../components/NotificationDropdown";

const PharmacyDashboard: React.FC = () => {
  const { pharmacy, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [predictDemandOpen, setPredictDemandOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const menuItems = [
    { icon: Home, label: "Dashboard", path: "/pharmacy-dashboard" },
    {
      icon: Package,
      label: "Medicine Inventory",
      path: "/pharmacy-dashboard/medicines",
    },
    {
      icon: QrCode,
      label: "Bill Generation",
      path: "/pharmacy-dashboard/bills",
    },
    {
      icon: TrendingUp,
      label: "Sales Analytics",
      path: "/pharmacy-dashboard/sales",
    },
    {
      icon: ClipboardList,
      label: "Incoming Orders",
      path: "/pharmacy-dashboard/orders",
    },
    {
      icon: BarChart3,
      label: "Predict_Demand",
      path: "/pharmacy-dashboard/analytics",
    },
    { icon: Settings, label: "Settings", path: "/pharmacy-dashboard/settings" },
  ];

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Sidebar */}
      <div
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-white shadow-lg transform ${sidebarOpen ? "translate-x-0" : "-translate-x-full"} transition-transform duration-300 ease-in-out lg:translate-x-0 lg:static lg:inset-0`}
      >
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b">
            <h2 className="text-xl font-bold text-gray-800">SmartMedTrack</h2>
            <button
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden p-2 rounded-md hover:bg-gray-100"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Pharmacy Info */}
          <div className="p-6 border-b">
            <div className="flex items-center space-x-3">
              <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-teal-600 rounded-full flex items-center justify-center">
                <span className="text-white font-bold text-lg">
                  {pharmacy?.name?.charAt(0)}
                </span>
              </div>
              <div>
                <p className="font-semibold text-gray-800">{pharmacy?.name}</p>
                <p className="text-sm text-gray-600">{pharmacy?.email}</p>
              </div>
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex-1 p-4">
            <ul className="space-y-2">
              {menuItems.map((item, index) => (
                <li key={index}>
                  <button
                    onClick={() => {
                      navigate(item.path);
                      setSidebarOpen(false);
                    }}
                    className="w-full flex items-center space-x-3 px-4 py-3 text-gray-700 rounded-lg hover:bg-green-50 hover:text-green-600 transition-colors"
                  >
                    <item.icon className="w-5 h-5" />
                    <span>{item.label}</span>
                  </button>
                </li>
              ))}
            </ul>
          </nav>

          {/* Logout */}
          <div className="p-4 border-t">
            <button
              onClick={handleLogout}
              className="w-full flex items-center space-x-3 px-4 py-3 text-red-600 rounded-lg hover:bg-red-50 transition-colors"
            >
              <LogOut className="w-5 h-5" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 lg:ml-0">
        {/* Top Bar */}
        <header className="bg-white shadow-sm border-b px-6 py-4">
          <div className="flex items-center justify-between">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-md hover:bg-gray-100"
            >
              <Menu className="w-6 h-6" />
            </button>

            <h1 className="text-2xl font-bold text-gray-800">
              {pharmacy?.name} Dashboard
            </h1>

            <div className="flex items-center space-x-3">
              <button
                onClick={() => setPredictDemandOpen(true)}
                className="flex items-center space-x-2 px-4 py-2 bg-gradient-to-r from-purple-500 to-indigo-600 text-white rounded-lg hover:shadow-lg transition-shadow"
                title="AI Demand Predictions"
              >
                <Brain className="w-5 h-5" />
                <span className="hidden sm:inline text-sm font-semibold">
                  Predict
                </span>
              </button>
              <NotificationDropdown role="pharmacy" />
              <div className="text-sm text-gray-600">
                Pharmacy Management System
              </div>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="p-6">
          <Routes>
            <Route path="/" element={<PharmacyDashboardHome />} />
            <Route path="/medicines" element={<PharmacyMedicines />} />
            <Route path="/bills" element={<BillGeneration />} />
            <Route path="/sales" element={<SalesAnalytics />} />
            <Route path="/orders" element={<PharmacyOrders />} />
            <Route
              path="/analytics"
              element={
                <div className="w-full h-[calc(100vh-120px)] bg-white rounded-xl shadow-lg overflow-hidden border border-gray-100">
                  <iframe 
                    src="/src/pages/index.html" 
                    className="w-full h-full border-0" 
                    title="MedNet Alert Analytics" 
                  />
                </div>
              }
            />
            <Route path="/settings" element={<PharmacySettings />} />
          </Routes>
        </main>
      </div>

      {/* Predict Demand Sidebar */}
      <PredictDemandSidebar
        open={predictDemandOpen}
        onClose={() => setPredictDemandOpen(false)}
      />

      {/* Overlay for mobile */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}
    </div>
  );
};

export default PharmacyDashboard;
