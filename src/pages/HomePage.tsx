import React from "react";
import { useNavigate, Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Users, Building2, Shield, MapPin, Pill, Heart } from "lucide-react";

const HomePage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen relative overflow-hidden">
      {/* Background */}
      <div
        className="absolute inset-0 bg-gradient-to-br from-blue-600 via-purple-600 to-green-500"
        style={{
          backgroundImage: `url('https://images.pexels.com/photos/1170979/pexels-photo-1170979.jpeg?auto=compress&cs=tinysrgb&w=1920&h=1080&fit=crop')`,
          backgroundSize: "cover",
          backgroundPosition: "center",
          backgroundBlendMode: "overlay",
        }}
      />
      {/* Overlay for better text visibility */}
      <div className="absolute inset-0 bg-black/60 z-0" />

      {/* Content */}
      <div className="relative z-10 min-h-screen flex flex-col">
        {/* Header */}
        <motion.header
          initial={{ y: -100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.8 }}
          className="bg-white/10 backdrop-blur-md border-b border-white/20"
        >
          <div className="container mx-auto px-4 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Heart className="w-8 h-8 text-white" />
                <h1 className="text-2xl font-bold text-white">SmartMedTrack</h1>
              </div>

              <nav className="hidden md:flex items-center space-x-8">
                <Link
                  to="/features"
                  className="text-white/90 hover:text-white transition-colors"
                >
                  Features
                </Link>
                <Link
                  to="/about"
                  className="text-white/90 hover:text-white transition-colors"
                >
                  About
                </Link>
                <Link
                  to="/contact"
                  className="text-white/90 hover:text-white transition-colors"
                >
                  Contact
                </Link>
              </nav>
            </div>
          </div>
        </motion.header>

        {/* Main Content */}
        <div className="flex-1 flex items-center justify-center">
          <div className="container mx-auto px-4 py-12">
            <div className="text-center mb-16">
              <motion.h1
                initial={{ y: 50, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.8, delay: 0.2 }}
                className="text-5xl md:text-7xl font-bold text-white mb-6 drop-shadow-2xl"
                style={{
                  textShadow: "0 4px 24px rgba(0,0,0,0.7), 0 1px 0 #222",
                }}
              >
                Smart Medicine
                <span
                  className="bg-gradient-to-r from-green-400 to-blue-400 bg-clip-text text-transparent block drop-shadow-2xl"
                  style={{
                    textShadow:
                      "0 4px 24px rgba(255, 255, 255, 0.7), 0 1px 0 #ffffffff",
                  }}
                >
                  Tracking System
                </span>
              </motion.h1>

              <motion.p
                initial={{ y: 30, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.8, delay: 0.4 }}
                className="text-xl text-white mb-12 max-w-3xl mx-auto drop-shadow-xl"
                style={{ textShadow: "0 2px 12px rgba(0,0,0,0.7)" }}
              >
                Revolutionizing healthcare management with{" "}
                <span className="font-bold text-green-200">
                  AI-powered medicine tracking
                </span>
                ,
                <span className="font-bold text-blue-200">
                  {" "}
                  smart notifications
                </span>
                , and{" "}
                <span className="font-bold text-purple-200">
                  seamless pharmacy integration
                </span>
                .
              </motion.p>
            </div>

            {/* Login Options */}
            <div className="flex flex-col md:flex-row gap-8 justify-center items-center mb-16">
              <motion.div
                initial={{ x: -100, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                transition={{ duration: 0.8, delay: 0.6 }}
                className="group cursor-pointer"
                onClick={() => navigate("/user-login")}
              >
                <div className="bg-white/60 backdrop-blur-md rounded-3xl p-8 border border-white/40 shadow-2xl hover:bg-white/80 transition-all duration-300 group-hover:scale-105 group-hover:shadow-2xl">
                  <div className="text-center">
                    <div className="w-24 h-24 bg-gradient-to-br from-blue-400 to-purple-500 rounded-full flex items-center justify-center mx-auto mb-6 group-hover:scale-110 transition-transform shadow-lg">
                      <Users className="w-12 h-12 text-white" />
                    </div>
                    <h3 className="text-2xl font-bold text-gray-900 mb-4 drop-shadow">
                      I'm a Patient
                    </h3>
                    <p className="text-gray-700 mb-6 font-medium">
                      Track your medicines, get reminders, and find nearby
                      pharmacies
                    </p>
                    <div className="bg-blue-500 hover:bg-blue-600 rounded-xl px-6 py-3 text-white font-semibold shadow-md transition-colors">
                      Get Started →
                    </div>
                  </div>
                </div>
              </motion.div>

              <motion.div
                initial={{ x: 100, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                transition={{ duration: 0.8, delay: 0.8 }}
                className="group cursor-pointer"
                onClick={() => navigate("/pharmacy-login")}
              >
                <div className="bg-white/60 backdrop-blur-md rounded-3xl p-8 border border-white/40 shadow-2xl hover:bg-white/80 transition-all duration-300 group-hover:scale-105 group-hover:shadow-2xl">
                  <div className="text-center">
                    <div className="w-24 h-24 bg-gradient-to-br from-green-400 to-teal-500 rounded-full flex items-center justify-center mx-auto mb-6 group-hover:scale-110 transition-transform shadow-lg">
                      <Building2 className="w-12 h-12 text-white" />
                    </div>
                    <h3 className="text-2xl font-bold text-gray-900 mb-4 drop-shadow">
                      I'm a Pharmacy
                    </h3>
                    <p className="text-gray-700 mb-6 font-medium">
                      Manage inventory, generate QR bills, and connect with
                      customers
                    </p>
                    <div className="bg-green-500 hover:bg-green-600 rounded-xl px-6 py-3 text-white font-semibold shadow-md transition-colors">
                      Get Started →
                    </div>
                  </div>
                </div>
              </motion.div>
            </div>

            {/* Features Grid */}
            <motion.div
              initial={{ y: 100, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ duration: 0.8, delay: 1 }}
              className="grid md:grid-cols-3 gap-6"
            >
              <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/20">
                <Shield className="w-12 h-12 text-green-400 mb-4" />
                <h3 className="text-xl font-bold text-white mb-2">
                  AI-Powered Tracking
                </h3>
                <p className="text-white/80">
                  Smart algorithms track your medicine intake and predict refill
                  needs
                </p>
              </div>

              <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/20">
                <MapPin className="w-12 h-12 text-blue-400 mb-4" />
                <h3 className="text-xl font-bold text-white mb-2">
                  Location Services
                </h3>
                <p className="text-white/80">
                  Find nearby pharmacies with real-time stock information
                </p>
              </div>

              <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/20">
                <Pill className="w-12 h-12 text-purple-400 mb-4" />
                <h3 className="text-xl font-bold text-white mb-2">
                  QR Code Integration
                </h3>
                <p className="text-white/80">
                  Seamless bill generation and payment processing
                </p>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HomePage;
