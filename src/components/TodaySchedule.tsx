import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Calendar, CheckCircle, XCircle, Clock, BellRing, ChevronRight } from 'lucide-react';
import axios from 'axios';
import toast from 'react-hot-toast';

interface Medicine {
  _id: string;
  name: string;
  dosage: string;
  frequency: number;
}

interface AdherenceHistory {
  _id: string;
  medicineId: string;
  action: 'taken' | 'missed' | 'snoozed';
  scheduledTime: string;
}

interface ScheduleSlot {
  id: string;
  label: string;
  time: string;
}

const DEFAULT_SLOTS: ScheduleSlot[] = [
  { id: 'morning', label: 'Morning', time: '08:00:00' },
  { id: 'noon', label: 'Noon', time: '12:00:00' },
  { id: 'afternoon', label: 'Afternoon', time: '14:00:00' },
  { id: 'evening', label: 'Evening', time: '20:00:00' },
  { id: 'night', label: 'Night', time: '22:00:00' }
];

const getSlotsForFrequency = (freq: number): ScheduleSlot[] => {
  switch (freq) {
    case 1: return [DEFAULT_SLOTS[0]]; // Morning
    case 2: return [DEFAULT_SLOTS[0], DEFAULT_SLOTS[3]]; // Morning, Evening
    case 3: return [DEFAULT_SLOTS[0], DEFAULT_SLOTS[2], DEFAULT_SLOTS[3]]; // Morning, Afternoon, Evening
    case 4: return [DEFAULT_SLOTS[0], DEFAULT_SLOTS[1], DEFAULT_SLOTS[3], DEFAULT_SLOTS[4]]; // Morning, Noon, Evening, Night
    default: return DEFAULT_SLOTS.slice(0, Math.min(freq, 5));
  }
};

const TodaySchedule: React.FC = () => {
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [history, setHistory] = useState<AdherenceHistory[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [medsRes, histRes] = await Promise.all([
        axios.get('http://localhost:5035/api/user/medicines'),
        axios.get('http://localhost:5035/api/user/adherence-history')
      ]);
      setMedicines(medsRes.data);
      
      // Filter history to only today
      const todayPrefix = new Date().toISOString().split('T')[0];
      const todayHistory = histRes.data.filter((h: AdherenceHistory) => 
        h.scheduledTime.startsWith(todayPrefix)
      );
      setHistory(todayHistory);
    } catch (error) {
      console.error('Error fetching schedule data:', error);
      toast.error('Failed to load today\'s schedule');
    } finally {
      setLoading(false);
    }
  };

  const handleAction = async (medicineId: string, scheduledTimeStr: string, action: 'taken' | 'missed' | 'snoozed') => {
    try {
      await axios.post('http://localhost:5035/api/user/adherence', {
        medicineId,
        action,
        scheduledTime: scheduledTimeStr
      });
      
      toast.success(`Marked as ${action}`);
      // Optimistic update
      setHistory(prev => [...prev, {
        _id: Math.random().toString(),
        medicineId,
        action,
        scheduledTime: scheduledTimeStr
      }]);
    } catch (error) {
      console.error('Error logging adherence:', error);
      toast.error('Failed to save status');
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-full">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  const todayStr = new Date().toISOString().split('T')[0];
  
  // Group slots by time
  const timeGroupedMeds: Record<string, { slot: ScheduleSlot, med: Medicine }[]> = {};
  DEFAULT_SLOTS.forEach(slot => {
    timeGroupedMeds[slot.id] = [];
  });

  medicines.forEach(med => {
    const slots = getSlotsForFrequency(med.frequency);
    slots.forEach(slot => {
      if (timeGroupedMeds[slot.id]) {
        timeGroupedMeds[slot.id].push({ slot, med });
      }
    });
  });

  // Calculate completion
  let totalTasks = 0;
  let completedTasks = 0;

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">
      <div className="bg-gradient-to-r from-blue-600 to-indigo-700 rounded-2xl p-8 text-white shadow-lg">
        <div className="flex items-center space-x-4 mb-4">
          <div className="p-3 bg-white/20 rounded-xl">
            <Calendar className="w-8 h-8 text-white" />
          </div>
          <div>
            <h2 className="text-3xl font-bold">Today's Schedule</h2>
            <p className="text-blue-100 mt-1">{new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
          </div>
        </div>
      </div>

      <div className="space-y-8">
        {DEFAULT_SLOTS.map(slot => {
          const slotTasks = timeGroupedMeds[slot.id];
          if (!slotTasks || slotTasks.length === 0) return null;

          return (
            <motion.div 
              key={slot.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden"
            >
              <div className="bg-gray-50 border-b border-gray-100 px-6 py-4 flex items-center space-x-3">
                <Clock className="w-5 h-5 text-gray-500" />
                <h3 className="text-lg font-bold text-gray-800">{slot.label}</h3>
                <span className="text-sm text-gray-500 font-medium">({slot.time.slice(0, 5)})</span>
              </div>
              
              <div className="divide-y divide-gray-50">
                {slotTasks.map(({ med }) => {
                  totalTasks++;
                  const scheduledTimeStr = `${todayStr}T${slot.time}.000Z`;
                  
                  // Check if action already taken for this specific slot today
                  // Due to timezone differences in the browser vs ISO, we check using string inclusion
                  const historyRecord = history.find(h => 
                    h.medicineId === med._id && 
                    h.scheduledTime === scheduledTimeStr
                  );

                  if (historyRecord) completedTasks++;

                  return (
                    <div key={med._id} className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors hover:bg-gray-50/50">
                      <div className="flex items-start space-x-4">
                        <div className={`p-3 rounded-full flex-shrink-0 ${historyRecord ? 'bg-gray-100' : 'bg-blue-100'}`}>
                          <Calendar className={`w-6 h-6 ${historyRecord ? 'text-gray-400' : 'text-blue-600'}`} />
                        </div>
                        <div>
                          <h4 className={`text-lg font-bold ${historyRecord ? 'text-gray-400 line-through' : 'text-gray-800'}`}>
                            {med.name}
                          </h4>
                          <p className={`text-sm ${historyRecord ? 'text-gray-400' : 'text-gray-600'}`}>
                            {med.dosage}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center space-x-2 w-full sm:w-auto">
                        {historyRecord ? (
                          <div className="flex items-center space-x-2 px-4 py-2 bg-gray-50 rounded-lg w-full sm:w-auto justify-center">
                            {historyRecord.action === 'taken' && <CheckCircle className="w-5 h-5 text-green-500" />}
                            {historyRecord.action === 'missed' && <XCircle className="w-5 h-5 text-red-500" />}
                            {historyRecord.action === 'snoozed' && <BellRing className="w-5 h-5 text-yellow-500" />}
                            <span className="font-semibold text-gray-600 capitalize">{historyRecord.action}</span>
                          </div>
                        ) : (
                          <div className="flex items-center space-x-2 w-full sm:w-auto">
                            <button
                              onClick={() => handleAction(med._id, scheduledTimeStr, 'snoozed')}
                              className="flex-1 sm:flex-none px-4 py-2 text-sm font-semibold text-yellow-700 bg-yellow-50 hover:bg-yellow-100 rounded-lg transition-colors"
                            >
                              Snooze
                            </button>
                            <button
                              onClick={() => handleAction(med._id, scheduledTimeStr, 'missed')}
                              className="flex-1 sm:flex-none px-4 py-2 text-sm font-semibold text-red-700 bg-red-50 hover:bg-red-100 rounded-lg transition-colors"
                            >
                              Skip
                            </button>
                            <button
                              onClick={() => handleAction(med._id, scheduledTimeStr, 'taken')}
                              className="flex-1 sm:flex-none px-6 py-2 text-sm font-bold text-white bg-green-500 hover:bg-green-600 rounded-lg shadow-sm transition-colors"
                            >
                              Take
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          );
        })}

        {totalTasks === 0 && (
          <div className="text-center py-12 bg-white rounded-xl shadow-sm border border-gray-100">
            <CheckCircle className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-xl font-bold text-gray-800">No Medicines Today</h3>
            <p className="text-gray-500 mt-2">You don't have any medicines scheduled for today.</p>
          </div>
        )}
      </div>

      {totalTasks > 0 && (
        <div className="fixed bottom-0 left-0 lg:left-64 right-0 p-4 bg-white border-t shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)] flex items-center justify-between z-10">
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 bg-blue-50 rounded-full flex items-center justify-center">
              <span className="text-blue-600 font-bold">{Math.round((completedTasks / totalTasks) * 100)}%</span>
            </div>
            <div>
              <p className="font-bold text-gray-800">Daily Progress</p>
              <p className="text-sm text-gray-500">{completedTasks} of {totalTasks} completed</p>
            </div>
          </div>
          <div className="flex-1 max-w-xs ml-8 hidden sm:block">
            <div className="h-2 w-full bg-gray-100 rounded-full overflow-hidden">
              <div 
                className="h-full bg-blue-500 transition-all duration-500" 
                style={{ width: `${(completedTasks / totalTasks) * 100}%` }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TodaySchedule;
