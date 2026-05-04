import React, { useEffect, useState } from "react";
import { Bell, AlertTriangle, CheckCircle, Clock } from "lucide-react";
import axios from "axios";

interface Medicine {
  _id: string;
  name: string;
  frequency: number;
  quantity: number;
  remaining: number;
  startDate: string;
}

interface Reminder {
  _id: string;
  medicineId: string;
  scheduledTime: string;
  customMessage: string;
}

interface Notification {
  id: string;
  type: "critical" | "low" | "reminder" | "info";
  message: string;
  date: string;
  reminderId?: string;
}

const getDynamicRemaining = (medicine: Medicine) => {
  if (!medicine.startDate) return medicine.remaining;
  const now = new Date();
  const start = new Date(medicine.startDate);
  const daysPassed = Math.floor(
    (now.getTime() - start.getTime()) / (1000 * 60 * 60 * 24),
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
        const [medicinesRes, remindersRes] = await Promise.all([
          axios.get("http://localhost:5035/api/user/medicines"),
          axios.get("http://localhost:5035/api/user/due-reminders"),
        ]);
        const meds: Medicine[] = medicinesRes.data;
        const reminders: Reminder[] = remindersRes.data;
        const today = new Date().toISOString().slice(0, 10);
        const notifs: Notification[] = [];

        // Stock notifications
        meds.forEach((med) => {
          const remaining = getDynamicRemaining(med);
          const daysLeft = calculateDaysRemaining(remaining, med.frequency);
          if (daysLeft <= 0) {
            notifs.push({
              id: med._id + "-critical",
              type: "critical",
              message: `${med.name} is out of stock! Please refill immediately.`,
              date: today,
            });
          } else if (daysLeft <= 3) {
            notifs.push({
              id: med._id + "-low",
              type: "low",
              message: `${med.name} is running low. Only ${daysLeft} day(s) left.`,
              date: today,
            });
          }
        });

        // Reminder notifications
        reminders.forEach((rem) => {
          notifs.push({
            id: rem._id + "-reminder",
            type: "reminder",
            message: rem.customMessage || `Time to take your medicine!`,
            date: today,
            reminderId: rem._id,
          });
        });

        setNotifications(notifs);
      } catch (error) {
        setNotifications([]);
      }
    };
    if (open) fetchNotifications();
  }, [open]);

  const handleReminderAction = async (reminderId: string, action: string) => {
    try {
      await axios.post(
        `http://localhost:5035/api/user/reminders/${reminderId}/action`,
        { action },
      );
      // Refresh notifications
      const remindersRes = await axios.get(
        "http://localhost:5035/api/user/due-reminders",
      );
      const reminders: Reminder[] = remindersRes.data;
      const today = new Date().toISOString().slice(0, 10);
      const reminderNotifs = reminders.map((rem) => ({
        id: rem._id + "-reminder",
        type: "reminder" as const,
        message: rem.customMessage || `Time to take your medicine!`,
        date: today,
        reminderId: rem._id,
      }));
      setNotifications((prev) =>
        prev.filter((n) => n.type !== "reminder").concat(reminderNotifs),
      );
    } catch (error) {
      console.error("Error logging action:", error);
    }
  };

  const getIcon = (type: Notification["type"]) => {
    switch (type) {
      case "critical":
        return <AlertTriangle className="text-red-500 w-5 h-5 mr-2" />;
      case "low":
        return <AlertTriangle className="text-yellow-500 w-5 h-5 mr-2" />;
      case "reminder":
        return <Clock className="text-blue-500 w-5 h-5 mr-2" />;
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
              className={`flex flex-col p-4 rounded-lg shadow-sm mb-2 ${
                notif.type === "critical"
                  ? "bg-red-50 dark:bg-red-900"
                  : notif.type === "low"
                    ? "bg-yellow-50 dark:bg-yellow-900"
                    : notif.type === "reminder"
                      ? "bg-blue-50 dark:bg-blue-900"
                      : "bg-green-50 dark:bg-green-900"
              }`}
            >
              <div className="flex items-start">
                {getIcon(notif.type)}
                <div className="flex-1">
                  <div className="font-semibold text-gray-800 dark:text-gray-100">
                    {notif.message}
                  </div>
                  <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    {notif.date}
                  </div>
                </div>
              </div>
              {notif.type === "reminder" && notif.reminderId && (
                <div className="flex space-x-2 mt-2">
                  <button
                    onClick={() =>
                      handleReminderAction(notif.reminderId!, "taken")
                    }
                    className="bg-green-500 text-white px-3 py-1 rounded text-sm"
                  >
                    Taken
                  </button>
                  <button
                    onClick={() =>
                      handleReminderAction(notif.reminderId!, "snoozed")
                    }
                    className="bg-yellow-500 text-white px-3 py-1 rounded text-sm"
                  >
                    Snooze
                  </button>
                  <button
                    onClick={() =>
                      handleReminderAction(notif.reminderId!, "missed")
                    }
                    className="bg-red-500 text-white px-3 py-1 rounded text-sm"
                  >
                    Missed
                  </button>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default NotificationSidebar;
