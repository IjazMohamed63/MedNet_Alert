import React from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import HomePage from "./pages/HomePage";
import UserLogin from "./pages/UserLogin";
import PharmacyLogin from "./pages/PharmacyLogin";
import UserDashboard from "./pages/UserDashboard";
import PharmacyDashboard from "./pages/PharmacyDashboard";
import FeaturesPage from "./pages/FeaturesPage";
import AboutPage from "./pages/AboutPage";
import ContactPage from "./pages/ContactPage";
import { AuthProvider } from "./context/AuthContext";

function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-green-50">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/user-login" element={<UserLogin />} />
            <Route path="/pharmacy-login" element={<PharmacyLogin />} />
            <Route path="/user-dashboard/*" element={<UserDashboard />} />
            <Route
              path="/pharmacy-dashboard/*"
              element={<PharmacyDashboard />}
            />
            <Route path="/features" element={<FeaturesPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/contact" element={<ContactPage />} />
          </Routes>
          <Toaster position="top-right" />
        </div>
      </Router>
    </AuthProvider>
  );
}

export default App;
