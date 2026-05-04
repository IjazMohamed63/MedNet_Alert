import React, { useState, useEffect, useRef } from "react";
import { Bell, CheckCircle, AlertTriangle, Info, Clock } from "lucide-react";
import axios from "axios";
import { useAuth } from "../context/AuthContext";

interface Notification {
  _id?: string;
  message: string;
  type: "info" | "success" | "warning" | "error" | "low_stock";
  read: boolean;
  date: string;
}

interface NotificationDropdownProps {
  role: "user" | "pharmacy";
}

const NotificationDropdown: React.FC<NotificationDropdownProps> = ({ role }) => {
  const { userToken, pharmacyToken } = useAuth();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchNotifications();

    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    const interval = setInterval(() => {
      if (!isOpen) { // Only poll if dropdown is closed to prevent resetting state while reading
        fetchNotifications();
      }
    }, 5000);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      clearInterval(interval);
    };
  }, [role, userToken, pharmacyToken, isOpen]);

  const fetchNotifications = async () => {
    try {
      // 1. Fetch Backend Notifications
      const endpoint = role === "user" ? "/api/user/notifications" : "/api/pharmacy/notifications";
      const token = role === "user" ? userToken : pharmacyToken;
      const res = await axios.get(`http://localhost:5035${endpoint}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      let allNotifs: Notification[] = res.data;

      // 2. If User, calculate low stock locally
      if (role === "user") {
        const medsRes = await axios.get("http://localhost:5035/api/user/medicines", {
          headers: { Authorization: `Bearer ${userToken}` },
        });
        const meds = medsRes.data;
        const today = new Date().toISOString();

        meds.forEach((med: any) => {
          // Dynamic remaining calculation
          let remaining = med.remaining;
          if (med.startDate) {
            const start = new Date(med.startDate);
            const now = new Date();
            const daysPassed = Math.floor((now.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
            const taken = daysPassed * med.frequency;
            remaining = Math.max(0, med.quantity - taken);
          }
          
          const daysLeft = med.frequency > 0 ? Math.floor(remaining / med.frequency) : 0;
          
          if (remaining <= 0) {
            allNotifs.unshift({
              _id: `low_${med._id}_0`,
              message: `${med.name} is out of stock! Please refill.`,
              type: "error",
              read: false,
              date: today,
            });
          } else if (remaining < 5) {
            allNotifs.unshift({
              _id: `low_${med._id}_1`,
              message: `${med.name} is running low (Only ${remaining} pills left).`,
              type: "warning",
              read: false,
              date: today,
            });
          }
        });
      }

      setNotifications(allNotifs);
    } catch (err) {
      console.error("Error fetching notifications", err);
    }
  };

  const markAsRead = async () => {
    try {
      const endpoint = role === "user" ? "/api/user/notifications/read" : "/api/pharmacy/notifications/read";
      const token = role === "user" ? userToken : pharmacyToken;
      await axios.patch(`http://localhost:5035${endpoint}`, {}, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    } catch (err) {
      console.error("Error marking as read", err);
    }
  };

  const handleToggle = () => {
    const nextState = !isOpen;
    setIsOpen(nextState);
    if (nextState) {
      markAsRead(); // Mark as read when opening
    }
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  const getIcon = (type: Notification["type"]) => {
    switch (type) {
      case "error":
        return <AlertTriangle className="text-red-500 w-5 h-5 mt-1 flex-shrink-0" />;
      case "warning":
        return <AlertTriangle className="text-yellow-500 w-5 h-5 mt-1 flex-shrink-0" />;
      case "success":
        return <CheckCircle className="text-green-500 w-5 h-5 mt-1 flex-shrink-0" />;
      default:
        return <Info className="text-blue-500 w-5 h-5 mt-1 flex-shrink-0" />;
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        className="relative focus:outline-none flex items-center justify-center p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
        onClick={handleToggle}
        aria-label="Notifications"
      >
        <Bell className="w-6 h-6 text-gray-600 dark:text-gray-300" />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 w-4 h-4 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-gray-900 rounded-lg shadow-xl border border-gray-200 dark:border-gray-700 z-50 overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center bg-gray-50 dark:bg-gray-800">
            <h3 className="font-semibold text-gray-800 dark:text-gray-100">Notifications</h3>
            <span className="text-xs text-gray-500">{notifications.length} total</span>
          </div>
          
          <div className="max-h-96 overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="px-4 py-8 text-center text-gray-500 dark:text-gray-400">
                <Bell className="w-8 h-8 mx-auto mb-2 opacity-20" />
                <p>No notifications yet</p>
              </div>
            ) : (
              <div className="divide-y divide-gray-100 dark:divide-gray-800">
                {notifications.map((notif, index) => (
                  <div 
                    key={notif._id || index} 
                    className={`p-4 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors flex gap-3 ${!notif.read && !notif._id?.startsWith('low_') ? 'bg-blue-50/50 dark:bg-blue-900/20' : ''}`}
                  >
                    {getIcon(notif.type)}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-gray-800 dark:text-gray-200 font-medium">
                        {notif.message}
                      </p>
                      <p className="text-xs text-gray-400 mt-1 flex items-center">
                        <Clock className="w-3 h-3 mr-1" />
                        {new Date(notif.date).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationDropdown;
