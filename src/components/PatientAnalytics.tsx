import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, Legend, ResponsiveContainer,
  PieChart, Pie, Cell,
  RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar
} from 'recharts';
import { Activity, Target, CheckCircle, AlertCircle, Clock } from 'lucide-react';
import axios from 'axios';
import toast from 'react-hot-toast';

interface AdherenceHistory {
  _id: string;
  medicineId: string;
  scheduledTime: string;
  action: 'taken' | 'missed' | 'snoozed';
  timestamp: string;
}

interface Medicine {
  _id: string;
  name: string;
}

const COLORS = {
  taken: '#10B981', // Green
  missed: '#EF4444', // Red
  snoozed: '#F59E0B' // Yellow
};

const PatientAnalytics: React.FC = () => {
  const [history, setHistory] = useState<AdherenceHistory[]>([]);
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [historyRes, medicinesRes] = await Promise.all([
        axios.get('http://localhost:5035/api/user/adherence-history'),
        axios.get('http://localhost:5035/api/user/medicines')
      ]);
      setHistory(historyRes.data);
      setMedicines(medicinesRes.data);
    } catch (error) {
      console.error('Error fetching analytics data:', error);
      toast.error('Failed to load analytics data');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-full">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  // --- Data Processing ---

  // 1. Overall Stats
  const totalActions = history.length;
  const takenCount = history.filter(h => h.action === 'taken').length;
  const missedCount = history.filter(h => h.action === 'missed').length;
  const snoozedCount = history.filter(h => h.action === 'snoozed').length;
  
  const adherenceRate = totalActions > 0 ? Math.round((takenCount / totalActions) * 100) : 0;

  // Calculate current streak
  let currentStreak = 0;
  const sortedHistory = [...history].sort((a, b) => new Date(b.scheduledTime).getTime() - new Date(a.scheduledTime).getTime());
  for (const record of sortedHistory) {
    if (record.action === 'taken') {
      currentStreak++;
    } else {
      break;
    }
  }

  // 2. Pie Chart Data
  const pieData = [
    { name: 'Taken', value: takenCount, color: COLORS.taken },
    { name: 'Missed', value: missedCount, color: COLORS.missed },
    { name: 'Snoozed', value: snoozedCount, color: COLORS.snoozed }
  ].filter(d => d.value > 0);

  // 3. Weekly Bar Chart Data (Last 7 Days)
  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    return d.toISOString().split('T')[0]; // YYYY-MM-DD
  });

  const weeklyData = last7Days.map(dateStr => {
    const dayRecords = history.filter(h => h.scheduledTime.startsWith(dateStr));
    const dayTaken = dayRecords.filter(h => h.action === 'taken').length;
    const dayMissed = dayRecords.filter(h => h.action === 'missed').length;
    const daySnoozed = dayRecords.filter(h => h.action === 'snoozed').length;
    
    // Format date nicely (e.g., "Mon")
    const dateObj = new Date(dateStr);
    const dayName = dateObj.toLocaleDateString('en-US', { weekday: 'short' });

    return {
      name: dayName,
      Taken: dayTaken,
      Missed: dayMissed,
      Snoozed: daySnoozed
    };
  });

  // 4. Medicine Performance (Radar Chart)
  const medMap = new Map(medicines.map(m => [m._id, m.name]));
  const medStats: Record<string, { total: number, taken: number }> = {};
  
  history.forEach(h => {
    const medName = medMap.get(h.medicineId) || 'Unknown';
    if (!medStats[medName]) medStats[medName] = { total: 0, taken: 0 };
    medStats[medName].total++;
    if (h.action === 'taken') medStats[medName].taken++;
  });

  const medicinePerformanceData = Object.entries(medStats).map(([name, stats]) => ({
    medicine: name.length > 15 ? name.substring(0, 15) + '...' : name,
    Adherence: Math.round((stats.taken / stats.total) * 100),
    fullMark: 100
  }));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-3xl font-bold text-gray-800">Analytics Dashboard</h2>
        <p className="text-gray-600">Track your health progress and medicine adherence</p>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-xl p-6 shadow-lg border border-gray-100 flex items-center justify-between"
        >
          <div>
            <p className="text-sm text-gray-500 mb-1">Adherence Rate</p>
            <p className="text-3xl font-bold text-gray-800">{adherenceRate}%</p>
          </div>
          <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
            <Activity className="w-6 h-6 text-blue-600" />
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-white rounded-xl p-6 shadow-lg border border-gray-100 flex items-center justify-between"
        >
          <div>
            <p className="text-sm text-gray-500 mb-1">Current Streak</p>
            <p className="text-3xl font-bold text-green-600">{currentStreak} <span className="text-lg font-normal">doses</span></p>
          </div>
          <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
            <Target className="w-6 h-6 text-green-600" />
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-white rounded-xl p-6 shadow-lg border border-gray-100 flex items-center justify-between"
        >
          <div>
            <p className="text-sm text-gray-500 mb-1">Total Doses Taken</p>
            <p className="text-3xl font-bold text-emerald-600">{takenCount}</p>
          </div>
          <div className="w-12 h-12 bg-emerald-100 rounded-full flex items-center justify-center">
            <CheckCircle className="w-6 h-6 text-emerald-600" />
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-white rounded-xl p-6 shadow-lg border border-gray-100 flex items-center justify-between"
        >
          <div>
            <p className="text-sm text-gray-500 mb-1">Missed Doses</p>
            <p className="text-3xl font-bold text-red-600">{missedCount}</p>
          </div>
          <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center">
            <AlertCircle className="w-6 h-6 text-red-600" />
          </div>
        </motion.div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Weekly Progress Bar Chart */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.4 }}
          className="bg-white rounded-xl shadow-lg border border-gray-100 p-6 h-96"
        >
          <h3 className="text-lg font-bold text-gray-800 mb-6">Weekly Progress</h3>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={weeklyData} margin={{ top: 5, right: 30, left: -20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="name" tick={{ fill: '#6B7280' }} />
              <YAxis tick={{ fill: '#6B7280' }} />
              <RechartsTooltip 
                contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
              />
              <Legend wrapperStyle={{ paddingTop: '20px' }} />
              <Bar dataKey="Taken" stackId="a" fill={COLORS.taken} radius={[0, 0, 4, 4]} />
              <Bar dataKey="Snoozed" stackId="a" fill={COLORS.snoozed} />
              <Bar dataKey="Missed" stackId="a" fill={COLORS.missed} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </motion.div>

        {/* Overall Status Pie Chart */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.5 }}
          className="bg-white rounded-xl shadow-lg border border-gray-100 p-6 h-96 flex flex-col"
        >
          <h3 className="text-lg font-bold text-gray-800 mb-2">Overall Adherence Breakdown</h3>
          <div className="flex-1 min-h-0">
            {totalActions > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={80}
                    outerRadius={110}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <RechartsTooltip 
                    contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  />
                  <Legend verticalAlign="bottom" height={36} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-full text-gray-400">
                No data available yet
              </div>
            )}
          </div>
        </motion.div>

        {/* Medicine Performance Radar Chart */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.6 }}
          className="bg-white rounded-xl shadow-lg border border-gray-100 p-6 h-96 lg:col-span-2"
        >
          <h3 className="text-lg font-bold text-gray-800 mb-6">Performance by Medicine</h3>
          {medicinePerformanceData.length > 2 ? (
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart cx="50%" cy="50%" outerRadius="80%" data={medicinePerformanceData}>
                <PolarGrid stroke="#E5E7EB" />
                <PolarAngleAxis dataKey="medicine" tick={{ fill: '#4B5563', fontSize: 12 }} />
                <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fill: '#9CA3AF' }} />
                <Radar name="Adherence %" dataKey="Adherence" stroke="#3B82F6" fill="#3B82F6" fillOpacity={0.6} />
                <RechartsTooltip />
              </RadarChart>
            </ResponsiveContainer>
          ) : medicinePerformanceData.length > 0 ? (
             <ResponsiveContainer width="100%" height="100%">
              <BarChart data={medicinePerformanceData} layout="vertical" margin={{ top: 5, right: 30, left: 40, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} />
                <XAxis type="number" domain={[0, 100]} tick={{ fill: '#6B7280' }} />
                <YAxis dataKey="medicine" type="category" tick={{ fill: '#6B7280' }} width={100} />
                <RechartsTooltip 
                  cursor={{fill: 'transparent'}}
                  contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                />
                <Bar dataKey="Adherence" fill="#3B82F6" radius={[0, 4, 4, 0]} barSize={40} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-full text-gray-400">
              Add multiple medicines and track doses to see this chart
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
};

export default PatientAnalytics;
