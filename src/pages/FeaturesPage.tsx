import { motion } from "framer-motion";
import {
  Users,
  Bell,
  MapPin,
  Lock,
  LayoutDashboard,
  Building2,
  ShoppingCart,
  QrCode,
  ClipboardList,
  ArrowLeft,
} from "lucide-react";

import { useNavigate } from "react-router-dom";

const patientFeatures = [
  {
    icon: <Users className="w-8 h-8 text-blue-500" />,
    title: "Medicine Tracking",
    desc: "Track your medicines and dosages easily.",
  },
  {
    icon: <Bell className="w-8 h-8 text-green-500" />,
    title: "Smart Reminders",
    desc: "Receive reminders for medication times and refills.",
  },
  {
    icon: <MapPin className="w-8 h-8 text-purple-500" />,
    title: "Nearby Pharmacies",
    desc: "Find nearby pharmacies using location services.",
  },
  {
    icon: <ClipboardList className="w-8 h-8 text-yellow-500" />,
    title: "Medicine History",
    desc: "View and manage your medicine history.",
  },
  {
    icon: <Lock className="w-8 h-8 text-pink-500" />,
    title: "Secure Login",
    desc: "Secure login and registration for privacy.",
  },
  {
    icon: <LayoutDashboard className="w-8 h-8 text-indigo-500" />,
    title: "Personal Dashboard",
    desc: "Personalized dashboard for medicine management.",
  },
];

const pharmacyFeatures = [
  {
    icon: <Building2 className="w-8 h-8 text-green-500" />,
    title: "Inventory Management",
    desc: "Manage pharmacy inventory and medicine stock.",
  },
  {
    icon: <QrCode className="w-8 h-8 text-blue-500" />,
    title: "QR Bill Generation",
    desc: "Generate QR bills for fast and easy transactions.",
  },
  {
    icon: <ShoppingCart className="w-8 h-8 text-purple-500" />,
    title: "Customer Connection",
    desc: "Connect with customers and manage orders.",
  },
  {
    icon: <LayoutDashboard className="w-8 h-8 text-yellow-500" />,
    title: "Pharmacy Dashboard",
    desc: "Access a dedicated pharmacy dashboard.",
  },
  {
    icon: <Bell className="w-8 h-8 text-pink-500" />,
    title: "Notifications",
    desc: "Receive notifications for low stock and new orders.",
  },
  {
    icon: <Lock className="w-8 h-8 text-indigo-500" />,
    title: "Secure Login",
    desc: "Secure login and registration for pharmacy staff.",
  },
];

const FeaturesPage: React.FC = () => {
  const navigate = useNavigate();
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-green-50 py-10 px-4 relative">
      {/* Navigation Bar */}
      <nav className="fixed top-0 left-0 w-full bg-white/70 backdrop-blur-md border-b border-white/30 z-40 flex items-center justify-between px-8 py-4 shadow-sm">
        <div className="flex items-center space-x-2">
          <span className="text-xl font-bold text-green-700 flex items-center gap-2">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="w-7 h-7 text-green-600"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 21C12 21 4 13.5 4 8.5C4 5.42 6.42 3 9.5 3C11.24 3 12.91 3.81 14 5.08C15.09 3.81 16.76 3 18.5 3C21.58 3 24 5.42 24 8.5C24 13.5 16 21 16 21H12Z"
              />
            </svg>
            SmartMedTrack
          </span>
        </div>
        <div className="flex items-center space-x-8">
          <a
            href="/features"
            className="text-green-700 font-bold border-b-2 border-green-600"
          >
            Features
          </a>
          <a
            href="/about"
            className="text-gray-700 hover:text-green-600 font-medium transition-colors"
          >
            About
          </a>
          <a
            href="/contact"
            className="text-gray-700 hover:text-green-600 font-medium transition-colors"
          >
            Contact
          </a>
        </div>
      </nav>
      {/* Floating Back Button */}
      <button
        onClick={() => navigate("/")}
        className="fixed top-24 left-8 z-50 shadow-lg rounded-full bg-white hover:bg-gray-100 transition p-3 focus:outline-none"
        aria-label="Back to Home"
      >
        <ArrowLeft className="w-6 h-6 text-green-600" />
      </button>
      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7 }}
        className="max-w-5xl mx-auto bg-white/80 rounded-3xl shadow-2xl p-10 border border-white/60 backdrop-blur-md mt-28"
      >
        <h1 className="text-4xl font-extrabold text-center text-green-700 mb-12 drop-shadow-lg tracking-tight">
          App Features
        </h1>
        <div className="grid md:grid-cols-2 gap-12">
          {/* Patient Features */}
          <div>
            <div className="flex items-center mb-6">
              <Users className="w-10 h-10 text-blue-500 mr-3" />
              <h2 className="text-2xl font-bold text-blue-700">For Patients</h2>
            </div>
            <div className="grid gap-6">
              {patientFeatures.map((f, i) => (
                <motion.div
                  key={f.title}
                  initial={{ opacity: 0, x: -30 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.1 * i, duration: 0.5 }}
                  className="flex items-center bg-blue-50/60 rounded-xl p-5 shadow hover:shadow-lg transition-shadow"
                >
                  <div className="mr-4">{f.icon}</div>
                  <div>
                    <div className="font-semibold text-lg text-blue-900">
                      {f.title}
                    </div>
                    <div className="text-gray-700 text-sm">{f.desc}</div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
          {/* Pharmacy Features */}
          <div>
            <div className="flex items-center mb-6">
              <Building2 className="w-10 h-10 text-green-500 mr-3" />
              <h2 className="text-2xl font-bold text-green-700">
                For Pharmacies
              </h2>
            </div>
            <div className="grid gap-6">
              {pharmacyFeatures.map((f, i) => (
                <motion.div
                  key={f.title}
                  initial={{ opacity: 0, x: 30 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.1 * i, duration: 0.5 }}
                  className="flex items-center bg-green-50/60 rounded-xl p-5 shadow hover:shadow-lg transition-shadow"
                >
                  <div className="mr-4">{f.icon}</div>
                  <div>
                    <div className="font-semibold text-lg text-green-900">
                      {f.title}
                    </div>
                    <div className="text-gray-700 text-sm">{f.desc}</div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default FeaturesPage;
