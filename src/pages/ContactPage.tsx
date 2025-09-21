import React, { useState } from "react";
import { motion } from "framer-motion";
import {
  Mail,
  Phone,
  Clock,
  Instagram,
  Github,
  Send,
  ArrowLeft,
} from "lucide-react";
import { useNavigate, Link } from "react-router-dom";

const ContactPage: React.FC = () => {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
  });
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name || !form.email || !form.subject || !form.message) {
      setError("All fields are required.");
      return;
    }
    // Here you would send the form data to your backend or email service
    setSubmitted(true);
    setError("");
  };

  return (
    <motion.div
      className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-green-50 py-10 px-4 relative"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.6 }}
    >
      {/* Navigation Bar */}
      <motion.nav
        className="fixed top-0 left-0 w-full bg-white/70 backdrop-blur-md border-b border-white/30 z-40 flex items-center justify-between px-8 py-4 shadow-sm"
        initial={{ y: -60, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{
          duration: 0.7,
          delay: 0.1,
          type: "spring",
          stiffness: 80,
        }}
      >
        <div className="flex items-center space-x-2">
          <ArrowLeft
            className="w-7 h-7 text-green-600 cursor-pointer hover:scale-110 transition-transform"
            onClick={() => navigate("/")}
          />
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
            className="text-gray-700 hover:text-green-600 font-medium transition-colors"
          >
            About
          </Link>
          <Link
            to="/contact"
            className="text-green-700 font-bold border-b-2 border-green-600"
          >
            Contact
          </Link>
        </div>
      </motion.nav>
      <motion.div
        className="max-w-3xl mx-auto bg-white/80 rounded-3xl shadow-2xl p-10 border border-white/60 backdrop-blur-md mt-28"
        initial={{ y: 60, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{
          duration: 0.7,
          delay: 0.3,
          type: "spring",
          stiffness: 80,
        }}
      >
        <motion.h1
          className="text-4xl font-extrabold text-center text-green-700 mb-6 drop-shadow-lg tracking-tight"
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.5 }}
        >
          Contact Us
        </motion.h1>
        <div className="flex flex-col items-center justify-center mb-10">
          <motion.form
            onSubmit={handleSubmit}
            className="w-full max-w-lg space-y-4 bg-white/90 rounded-xl p-6 shadow"
            initial={{ x: -60, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{
              duration: 0.7,
              delay: 0.6,
              type: "spring",
              stiffness: 80,
            }}
          >
            <h2 className="text-xl font-bold text-green-700 mb-2 text-center">
              Send us a message
            </h2>
            <motion.input
              type="text"
              name="name"
              placeholder="Your Name"
              value={form.name}
              onChange={handleChange}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
              whileFocus={{ scale: 1.03 }}
            />
            <motion.input
              type="email"
              name="email"
              placeholder="Your Email"
              value={form.email}
              onChange={handleChange}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
              whileFocus={{ scale: 1.03 }}
            />
            <motion.input
              type="text"
              name="subject"
              placeholder="Subject"
              value={form.subject}
              onChange={handleChange}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
              whileFocus={{ scale: 1.03 }}
            />
            <motion.textarea
              name="message"
              placeholder="Your Message"
              value={form.message}
              onChange={handleChange}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent min-h-[100px]"
              whileFocus={{ scale: 1.02 }}
            />
            {error && (
              <motion.div
                className="text-red-500 text-sm"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
              >
                {error}
              </motion.div>
            )}
            {submitted && (
              <motion.div
                className="text-green-600 text-sm"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
              >
                Thank you for contacting us! We'll get back to you soon.
              </motion.div>
            )}
            <motion.button
              type="submit"
              className="w-full flex items-center justify-center gap-2 bg-green-500 hover:bg-green-600 text-white font-semibold py-2 rounded-lg shadow transition-all"
              whileTap={{ scale: 0.97 }}
              whileHover={{ scale: 1.03 }}
            >
              <Send className="w-5 h-5" /> Send Message
            </motion.button>
          </motion.form>
        </div>
        {/* Contact Info Below Card */}
        <motion.div
          className="flex flex-col items-center justify-center gap-2 mt-8"
          initial={{ y: 40, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{
            duration: 0.7,
            delay: 0.8,
            type: "spring",
            stiffness: 80,
          }}
        >
          <div className="space-y-4 mb-2">
            <motion.div
              className="flex items-center gap-3 text-gray-800"
              whileHover={{ scale: 1.05 }}
            >
              <Mail className="w-6 h-6 text-blue-600" />
              <span>ijazmohamed@student.tce.edu</span>
            </motion.div>
            <motion.div
              className="flex items-center gap-3 text-gray-800"
              whileHover={{ scale: 1.05 }}
            >
              <Phone className="w-6 h-6 text-green-600" />
              <span>+91 88703 01202</span>
            </motion.div>
            <motion.div
              className="flex items-center gap-3 text-gray-800"
              whileHover={{ scale: 1.05 }}
            >
              <Clock className="w-6 h-6 text-purple-600" />
              <span>Support Hours: 6 PM - 10 PM</span>
            </motion.div>
          </div>
          <div className="flex items-center gap-6 mt-2">
            <motion.a
              href="https://www.instagram.com/ijz_63?igsh=bXdidnk4Ym8wenRx&utm_source=ig_contact_invite"
              target="_blank"
              rel="noopener noreferrer"
              title="Instagram"
              whileHover={{ scale: 1.15, rotate: -5 }}
            >
              <Instagram className="w-8 h-8 text-pink-500 hover:text-pink-600 transition-colors" />
            </motion.a>
            <motion.a
              href="https://github.com/IjazMohamed63"
              target="_blank"
              rel="noopener noreferrer"
              title="GitHub"
              whileHover={{ scale: 1.15, rotate: 5 }}
            >
              <Github className="w-8 h-8 text-gray-800 hover:text-black transition-colors" />
            </motion.a>
            <motion.a
              href="https://www.linkedin.com/in/ijaz-mohamed?utm_source=share&utm_campaign=share_via&utm_content=profile&utm_medium=android_app"
              target="_blank"
              rel="noopener noreferrer"
              title="LinkedIn"
              whileHover={{ scale: 1.15, rotate: 2 }}
            >
              <svg
                className="w-8 h-8 text-blue-700 hover:text-blue-800 transition-colors"
                fill="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path d="M19 0h-14c-2.76 0-5 2.24-5 5v14c0 2.76 2.24 5 5 5h14c2.76 0 5-2.24 5-5v-14c0-2.76-2.24-5-5-5zm-11 19h-3v-9h3v9zm-1.5-10.28c-.97 0-1.75-.79-1.75-1.75s.78-1.75 1.75-1.75 1.75.79 1.75 1.75-.78 1.75-1.75 1.75zm15.5 10.28h-3v-4.5c0-1.08-.02-2.47-1.5-2.47-1.5 0-1.73 1.17-1.73 2.39v4.58h-3v-9h2.89v1.23h.04c.4-.75 1.38-1.54 2.84-1.54 3.04 0 3.6 2 3.6 4.59v4.72z" />
              </svg>
            </motion.a>
          </div>
        </motion.div>
      </motion.div>
    </motion.div>
  );
};

export default ContactPage;
