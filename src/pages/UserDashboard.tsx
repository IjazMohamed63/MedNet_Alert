import React, { useState } from "react";
import { Routes, Route, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { useAuth } from "../context/AuthContext";
import {
  Home,
  Pill,
  MapPin,
  Bell,
  Settings,
  LogOut,
  Menu,
  X,
  MessageCircle,
  ShoppingCart,
  BarChart3,
  CalendarCheck,
} from "lucide-react";
import MyMedicines from "../components/MyMedicines";
import NearbyPharmacies from "../components/NearbyPharmacies";
import Dashboard from "../components/Dashboard";
import NotificationSidebar from "../components/NotificationSidebar";
import ReminderChatbot from "../components/ReminderChatbot";
import PatientOrdering from "../components/PatientOrdering";
import PatientSettings from "../components/PatientSettings";
import PatientAnalytics from "../components/PatientAnalytics";
import TodaySchedule from "../components/TodaySchedule";
import NotificationDropdown from "../components/NotificationDropdown";

const UserDashboard: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [chatbotOpen, setChatbotOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const menuItems = [
    { icon: Home, label: "Dashboard", path: "/user-dashboard" },
    { icon: Pill, label: "My Medicines", path: "/user-dashboard/medicines" },
    {
      icon: MapPin,
      label: "Nearby Pharmacies",
      path: "/user-dashboard/pharmacies",
    },
    {
      icon: ShoppingCart,
      label: "Order Medicines",
      path: "/user-dashboard/order",
    },
    {
      icon: CalendarCheck,
      label: "Today's Schedule",
      path: "/user-dashboard/today",
    },
    {
      icon: Bell,
      label: "Notifications",
      path: "/user-dashboard/notifications",
    },
    {
      icon: BarChart3,
      label: "Analytics",
      path: "/user-dashboard/analytics",
    },
    { icon: Settings, label: "Settings", path: "/user-dashboard/settings" },
  ];

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Sidebar */}
      <div
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-white shadow-lg transform ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        } transition-transform duration-300 ease-in-out lg:translate-x-0 lg:static lg:inset-0`}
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

          {/* User Info */}
          <div className="p-6 border-b">
            <div className="flex items-center space-x-3">
              <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
                <span className="text-white font-bold text-lg">
                  {user?.name?.charAt(0)}
                </span>
              </div>
              <div>
                <p className="font-semibold text-gray-800">{user?.name}</p>
                <p className="text-sm text-gray-600">{user?.email}</p>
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
                    className="w-full flex items-center space-x-3 px-4 py-3 text-gray-700 rounded-lg hover:bg-blue-50 hover:text-blue-600 transition-colors"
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
              Welcome, {user?.name}
            </h1>

            <div className="flex items-center space-x-4">
              <button
                onClick={() => setChatbotOpen(true)}
                className="p-2 rounded-md hover:bg-gray-100"
                aria-label="Chat with Agent"
              >
                <MessageCircle className="w-6 h-6 text-gray-600 hover:text-blue-600 transition-colors" />
              </button>
              <NotificationDropdown role="user" />
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="p-6">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/medicines" element={<MyMedicines />} />
            <Route path="/pharmacies" element={<NearbyPharmacies />} />
            <Route path="/order" element={<PatientOrdering />} />
            <Route path="/today" element={<TodaySchedule />} />
            <Route path="/analytics" element={<PatientAnalytics />} />
            <Route
              path="/notifications"
              element={
                <NotificationSidebar
                  open={true}
                  onClose={() => navigate("/user-dashboard")}
                />
              }
            />
            <Route
              path="/settings"
              element={<PatientSettings />}
            />
          </Routes>
        </main>
      </div>

      {/* Overlay for mobile */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Chatbot */}
      <ReminderChatbot
        isOpen={chatbotOpen}
        onClose={() => setChatbotOpen(false)}
      />
    </div>
  );
};

export default UserDashboard;
