import React, { useState } from "react";
import { useEffect } from "react";
import { Sun, Moon } from "lucide-react";

const SettingsSidebar: React.FC<{
  open: boolean;
  onClose: () => void;
}> = ({ open, onClose }) => {
  // Additional toggles
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [compactMode, setCompactMode] = useState(false);

  // No theme logic

  // Dummy handlers for new toggles
  const handleNotificationsToggle = () => {
    setNotificationsEnabled((prev) => !prev);
    // Add real notification enable/disable logic here
  };
  const handleCompactModeToggle = () => {
    setCompactMode((prev) => !prev);
    // Add real compact mode logic here
  };

  return (
    <div
      className={`fixed top-0 right-0 h-full w-80 bg-white dark:bg-gray-900 shadow-lg z-50 transform transition-transform duration-300 ${
        open ? "translate-x-0" : "translate-x-full"
      }`}
    >
      <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-gray-700">
        <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100">
          Settings
        </h2>
        <button
          onClick={onClose}
          className="text-gray-500 hover:text-gray-800 dark:hover:text-gray-200 text-2xl"
        >
          &times;
        </button>
      </div>
      <div className="p-6 space-y-6">
        <div>
          <h3 className="font-semibold text-gray-700 dark:text-gray-200 mb-2">
            Preferences
          </h3>
          <div className="flex items-center justify-between py-2">
            <span className="text-gray-700 dark:text-gray-200 font-medium">
              Enable Notifications
            </span>
            <button
              onClick={handleNotificationsToggle}
              className={`relative inline-flex h-6 w-12 items-center rounded-full transition-colors duration-300 focus:outline-none ${
                notificationsEnabled ? "bg-blue-600" : "bg-gray-300"
              }`}
              aria-pressed={notificationsEnabled}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform duration-300 ${
                  notificationsEnabled ? "translate-x-6" : "translate-x-1"
                }`}
              />
            </button>
          </div>
          <div className="flex items-center justify-between py-2">
            <span className="text-gray-700 dark:text-gray-200 font-medium">
              Compact Mode
            </span>
            <button
              onClick={handleCompactModeToggle}
              className={`relative inline-flex h-6 w-12 items-center rounded-full transition-colors duration-300 focus:outline-none ${
                compactMode ? "bg-blue-600" : "bg-gray-300"
              }`}
              aria-pressed={compactMode}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform duration-300 ${
                  compactMode ? "translate-x-6" : "translate-x-1"
                }`}
              />
            </button>
          </div>
        </div>
        {/* Add more settings here as needed */}
      </div>
    </div>
  );
};

export default SettingsSidebar;
