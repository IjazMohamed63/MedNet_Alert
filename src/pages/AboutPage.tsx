import React from "react";
import {
  Heart,
  Users,
  Building2,
  ShieldCheck,
  Mail,
  User,
  ArrowRight,
  ArrowLeft,
} from "lucide-react";
import { motion } from "framer-motion";
import { useNavigate, Link } from "react-router-dom";

const creators = [
  {
    name: "Ijaz Mohamed",
    role: "Full Stack Developer",
    bio: "Passionate about building digital health solutions that make a difference.",
    linkedIn:
      "https://www.linkedin.com/in/ijaz-mohamed?utm_source=share&utm_campaign=share_via&utm_content=profile&utm_medium=android_app",
    avatar: <User className="w-10 h-10 text-green-600" />,
  },
  {
    name: "Dharbanesh",
    role: "Full Stack Developer",
    bio: "Passionate about building digital health solutions that make a difference.",
    linkedIn:
      "https://www.linkedin.com/in/dhanavel-sekar-695445290?utm_source=share&utm_campaign=share_via&utm_content=profile&utm_medium=android_app",
    avatar: <User className="w-10 h-10 text-green-600" />,
  },
  {
    name: "Muthu Subramanian",
    role: "Full Stack Developer",
    bio: "Passionate about building digital health solutions that make a difference.",
    linkedIn:
      "https://www.linkedin.com/in/muthusubramaniansl?utm_source=share&utm_campaign=share_via&utm_content=profile&utm_medium=android_app",
    avatar: <User className="w-10 h-10 text-green-600" />,
  },
  // Add more team members if needed
];

const AboutPage: React.FC = () => {
  const navigate = useNavigate();
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-green-50 py-10 px-4 relative">
      {/* Navigation Bar */}
      <nav className="fixed top-0 left-0 w-full bg-white/70 backdrop-blur-md border-b border-white/30 z-40 flex items-center justify-between px-8 py-4 shadow-sm">
        <div className="flex items-center space-x-2">
          <Heart className="w-7 h-7 text-green-600" />
          <span className="text-xl font-bold text-green-700">
            SmartMedTrack
          </span>
        </div>
        <div className="flex items-center space-x-8">
          <Link
            to="/features"
            className="text-gray-700 hover:text-green-600 font-medium transition-colors"
          >
            Features
          </Link>
          <Link
            to="/about"
            className="text-green-700 font-bold border-b-2 border-green-600"
          >
            About
          </Link>
          <Link
            to="/contact"
            className="text-gray-700 hover:text-green-600 font-medium transition-colors"
          >
            Contact
          </Link>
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
        className="max-w-3xl mx-auto bg-white/80 rounded-3xl shadow-2xl p-10 border border-white/60 backdrop-blur-md mt-28"
      >
        {/* App Purpose & Mission */}
        <h1 className="text-4xl font-extrabold text-center text-green-700 mb-6 drop-shadow-lg tracking-tight">
          About SmartMedTrack
        </h1>
        <p className="text-lg text-gray-700 text-center mb-8">
          SmartMedTrack is dedicated to revolutionizing healthcare management by
          empowering patients and pharmacies with seamless medicine tracking,
          smart notifications, and digital pharmacy integration. Our mission is
          to make medicine management simple, safe, and accessible for everyone.
        </p>
        {/* Key Features Overview */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-blue-700 mb-4 text-center">
            Key Features
          </h2>
          <ul className="grid grid-cols-1 md:grid-cols-2 gap-4 text-gray-800">
            <li className="flex items-center gap-2">
              <Users className="w-6 h-6 text-blue-500" /> Medicine tracking &
              reminders
            </li>
            <li className="flex items-center gap-2">
              <Building2 className="w-6 h-6 text-green-500" /> Pharmacy
              inventory management
            </li>
            <li className="flex items-center gap-2">
              <ShieldCheck className="w-6 h-6 text-purple-500" /> Secure login &
              privacy
            </li>
            <li className="flex items-center gap-2">
              <Mail className="w-6 h-6 text-pink-500" /> Smart notifications
            </li>
          </ul>
        </div>
        {/* Who It's For */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-green-700 mb-2 text-center">
            Who It's For
          </h2>
          <div className="flex flex-col md:flex-row gap-6 justify-center">
            <div className="bg-blue-50/60 rounded-xl p-6 flex-1 shadow">
              <h3 className="text-lg font-bold text-blue-700 mb-2">Patients</h3>
              <ul className="text-gray-700 text-sm list-disc pl-4">
                <li>Track medicines and dosages</li>
                <li>Get reminders and refill alerts</li>
                <li>Find nearby pharmacies</li>
                <li>Manage medicine history</li>
              </ul>
            </div>
            <div className="bg-green-50/60 rounded-xl p-6 flex-1 shadow">
              <h3 className="text-lg font-bold text-green-700 mb-2">
                Pharmacies
              </h3>
              <ul className="text-gray-700 text-sm list-disc pl-4">
                <li>Inventory and stock management</li>
                <li>QR bill generation</li>
                <li>Customer order management</li>
                <li>Dedicated dashboard</li>
              </ul>
            </div>
          </div>
        </div>
        {/* How It Works */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-blue-700 mb-4 text-center">
            How It Works
          </h2>
          <ol className="list-decimal pl-6 text-gray-700 space-y-2">
            <li>Register as a patient or pharmacy</li>
            <li>Set up your profile and preferences</li>
            <li>Track medicines, receive reminders, or manage inventory</li>
            <li>Connect with pharmacies or patients for seamless healthcare</li>
          </ol>
          {/* Optionally, you can add a diagram or illustration here */}
        </div>
        {/* Team or Creator Info */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-green-700 mb-4 text-center">
            Meet the Creator
          </h2>
          <div className="flex flex-col items-center gap-4">
            {creators.map((c) => (
              <div
                key={c.name}
                className="flex items-center gap-4 bg-gray-50 rounded-xl p-4 shadow w-full md:w-2/3"
              >
                {c.linkedIn ? (
                  <a
                    href={c.linkedIn}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="View LinkedIn Profile"
                  >
                    {c.avatar}
                  </a>
                ) : (
                  c.avatar
                )}
                <div>
                  <div className="font-bold text-gray-800">{c.name}</div>
                  <div className="text-sm text-gray-600">{c.role}</div>
                  <div className="text-xs text-gray-500 mt-1">{c.bio}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
        {/* Contact Information */}
        <div className="mb-8 flex items-center gap-3 justify-center">
          <Mail className="w-7 h-7 text-blue-600" />
          <span className="text-gray-800 font-medium">
            Contact: support@smartmedtrack.com
          </span>
        </div>
        {/* Privacy & Security Statement */}
        <div className="mb-8 flex items-center gap-3 justify-center">
          <ShieldCheck className="w-7 h-7 text-green-600" />
          <span className="text-gray-800 font-medium">
            Your data is protected and private. We use secure authentication and
            never share your information.
          </span>
        </div>
        {/* Call to Action */}
        <div className="text-center mt-8">
          <button
            onClick={() => navigate("/features")}
            className="bg-green-500 hover:bg-green-600 text-white font-semibold px-8 py-3 rounded-xl shadow transition-all flex items-center gap-2 mx-auto"
          >
            Explore Features <ArrowRight className="w-5 h-5" />
          </button>
        </div>
      </motion.div>
    </div>
  );
};

export default AboutPage;
