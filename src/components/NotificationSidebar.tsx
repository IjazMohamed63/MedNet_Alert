import React, { useEffect, useState } from "react";
import { Bell, AlertTriangle, CheckCircle } from "lucide-react";
import axios from "axios";

interface Medicine {
  _id: string;
  name: string;
  frequency: number;
  quantity: number;
  remaining: number;
  startDate: string;
}

interface Notification {
  id: string;
  type: "critical" | "low" | "info";
  message: string;
  date: string;
}

const getDynamicRemaining = (medicine: Medicine) => {
  if (!medicine.startDate) return medicine.remaining;
  const now = new Date();
  const start = new Date(medicine.startDate);
  const daysPassed = Math.floor(
    (now.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)
  );
  const taken = daysPassed * medicine.frequency;
  return Math.max(0, medicine.quantity - taken);
};

const calculateDaysRemaining = (remaining: number, frequency: number) => {
  if (frequency === 0) return 0;
  return Math.floor(remaining / frequency);
};

const NotificationSidebar: React.FC<{ open: boolean; onClose: () => void }> = ({
  open,
  onClose,
}) => {
  const [notifications, setNotifications] = useState<Notification[]>([]);

  useEffect(() => {
    const fetchNotifications = async () => {
      try {
        const response = await axios.get(
          "http://localhost:5035/api/user/medicines"
        );
        const meds: Medicine[] = response.data;
        const today = new Date().toISOString().slice(0, 10);
        const notifs: Notification[] = meds.flatMap((med) => {
          const remaining = getDynamicRemaining(med);
          const daysLeft = calculateDaysRemaining(remaining, med.frequency);
          if (daysLeft <= 0) {
            return [
              {
                id: med._id + "-critical",
                type: "critical" as const,
                message: `${med.name} is out of stock! Please refill immediately.`,
                date: today,
              },
            ];
          } else if (daysLeft <= 3) {
            return [
              {
                id: med._id + "-low",
                type: "low" as const,
                message: `${med.name} is running low. Only ${daysLeft} day(s) left.`,
                date: today,
              },
            ];
          }
          return [] as Notification[];
        });
        setNotifications(notifs);
      } catch (error) {
        setNotifications([]);
      }
    };
    if (open) fetchNotifications();
  }, [open]);

  const getIcon = (type: Notification["type"]) => {
    switch (type) {
      case "critical":
        return <AlertTriangle className="text-red-500 w-5 h-5 mr-2" />;
      case "low":
        return <AlertTriangle className="text-yellow-500 w-5 h-5 mr-2" />;
      default:
        return <CheckCircle className="text-green-500 w-5 h-5 mr-2" />;
    }
  };

  return (
    <div
      className={`fixed top-0 right-0 h-full w-80 bg-white dark:bg-gray-900 shadow-lg z-50 transform transition-transform duration-300 ${
        open ? "translate-x-0" : "translate-x-full"
      }`}
    >
      <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-gray-700">
        <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100 flex items-center">
          <Bell className="w-6 h-6 mr-2" /> Notifications
        </h2>
        <button
          onClick={onClose}
          className="text-gray-500 hover:text-gray-800 dark:hover:text-gray-200 text-2xl"
        >
          &times;
        </button>
      </div>
      <div className="p-6 space-y-4 overflow-y-auto h-[calc(100%-64px)]">
        {notifications.length === 0 ? (
          <div className="text-gray-500 dark:text-gray-400 text-center mt-8">
            No notifications
          </div>
        ) : (
          notifications.map((notif) => (
            <div
              key={notif.id}
              className={`flex items-start p-4 rounded-lg shadow-sm mb-2 ${
                notif.type === "critical"
                  ? "bg-red-50 dark:bg-red-900"
                  : notif.type === "low"
                  ? "bg-yellow-50 dark:bg-yellow-900"
                  : "bg-green-50 dark:bg-green-900"
              }`}
            >
              {getIcon(notif.type)}
              <div>
                <div className="font-semibold text-gray-800 dark:text-gray-100">
                  {notif.message}
                </div>
                <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  {notif.date}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default NotificationSidebar;
