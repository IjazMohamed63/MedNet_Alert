import React, { useState, useEffect } from "react";
import { X, TrendingUp, AlertCircle, RefreshCw } from "lucide-react";

interface DemandPrediction {
  medicineName: string;
  currentStock: number;
  predictedDemand: number;
  confidence: number;
  recommendation: string;
  riskLevel: "low" | "medium" | "high";
}

const PredictDemandSidebar: React.FC<{
  open: boolean;
  onClose: () => void;
}> = ({ open, onClose }) => {
  const [predictions, setPredictions] = useState<DemandPrediction[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchPredictions = async () => {
    setLoading(true);
    setError(null);
    try {
      // Placeholder for actual API call to get LSTM predictions
      // Replace with actual endpoint when backend is ready
      const response = await fetch(
        "http://localhost:5035/api/pharmacy/predict-demand",
      );
      if (!response.ok) throw new Error("Failed to fetch predictions");
      const data = await response.json();
      setPredictions(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Error fetching predictions",
      );
      // Mock data for demo purposes
      setPredictions([
        {
          medicineName: "Aspirin",
          currentStock: 45,
          predictedDemand: 60,
          confidence: 0.92,
          recommendation: "Order soon - High demand expected",
          riskLevel: "high",
        },
        {
          medicineName: "Ibuprofen",
          currentStock: 120,
          predictedDemand: 85,
          confidence: 0.88,
          recommendation: "Stock adequate for predicted demand",
          riskLevel: "low",
        },
        {
          medicineName: "Vitamin C",
          currentStock: 30,
          predictedDemand: 50,
          confidence: 0.85,
          recommendation: "Consider reordering",
          riskLevel: "medium",
        },
        {
          medicineName: "Paracetamol",
          currentStock: 200,
          predictedDemand: 150,
          confidence: 0.91,
          recommendation: "Stock well maintained",
          riskLevel: "low",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) {
      fetchPredictions();
    }
  }, [open]);

  const getRiskColor = (risk: string) => {
    switch (risk) {
      case "high":
        return "bg-red-100 text-red-800 border-red-300";
      case "medium":
        return "bg-yellow-100 text-yellow-800 border-yellow-300";
      case "low":
        return "bg-green-100 text-green-800 border-green-300";
      default:
        return "bg-gray-100 text-gray-800 border-gray-300";
    }
  };

  const getRecommendationIcon = (risk: string) => {
    switch (risk) {
      case "high":
        return <AlertCircle className="w-5 h-5 text-red-600" />;
      case "medium":
        return <TrendingUp className="w-5 h-5 text-yellow-600" />;
      case "low":
        return <TrendingUp className="w-5 h-5 text-green-600" />;
      default:
        return null;
    }
  };

  return (
    <div
      className={`fixed top-0 right-0 h-full w-96 bg-white shadow-2xl z-50 transform transition-transform duration-300 overflow-y-auto ${
        open ? "translate-x-0" : "translate-x-full"
      }`}
    >
      {/* Header */}
      <div className="sticky top-0 bg-gradient-to-r from-purple-500 to-indigo-600 text-white p-6 flex items-center justify-between shadow-lg">
        <div>
          <h2 className="text-xl font-bold">Predict Demand</h2>
          <p className="text-sm text-purple-100">
            AI-powered inventory insights
          </p>
        </div>
        <button
          onClick={onClose}
          className="text-white hover:bg-white hover:bg-opacity-20 p-2 rounded-lg transition-colors"
        >
          <X className="w-6 h-6" />
        </button>
      </div>

      {/* Content */}
      <div className="p-6 space-y-6">
        {/* Refresh Button */}
        <button
          onClick={fetchPredictions}
          disabled={loading}
          className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-400 text-white font-semibold py-2 px-4 rounded-lg flex items-center justify-center space-x-2 transition-colors"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          <span>{loading ? "Loading..." : "Refresh Predictions"}</span>
        </button>

        {/* Error Message */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-sm text-red-700">
            <p className="font-semibold mb-1">Note:</p>
            <p>{error}</p>
            <p className="text-xs mt-2 text-red-600">Showing demo data</p>
          </div>
        )}

        {/* Predictions List */}
        {loading && !predictions.length ? (
          <div className="flex justify-center items-center py-8">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-indigo-500"></div>
          </div>
        ) : predictions.length > 0 ? (
          <div className="space-y-4">
            {predictions.map((pred, index) => (
              <div
                key={index}
                className={`border-l-4 rounded-lg p-4 ${getRiskColor(pred.riskLevel)}`}
              >
                {/* Medicine Name and Icon */}
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-bold text-lg">{pred.medicineName}</h3>
                  {getRecommendationIcon(pred.riskLevel)}
                </div>

                {/* Stats Grid */}
                <div className="grid grid-cols-2 gap-3 mb-3">
                  <div className="bg-white bg-opacity-60 rounded p-2">
                    <p className="text-xs font-semibold opacity-75">
                      Current Stock
                    </p>
                    <p className="text-lg font-bold">{pred.currentStock}</p>
                  </div>
                  <div className="bg-white bg-opacity-60 rounded p-2">
                    <p className="text-xs font-semibold opacity-75">
                      Predicted Demand
                    </p>
                    <p className="text-lg font-bold">{pred.predictedDemand}</p>
                  </div>
                </div>

                {/* Confidence */}
                <div className="mb-3">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-semibold opacity-75">
                      Model Confidence
                    </span>
                    <span className="text-xs font-bold">
                      {Math.round(pred.confidence * 100)}%
                    </span>
                  </div>
                  <div className="w-full bg-white bg-opacity-40 rounded-full h-2 overflow-hidden">
                    <div
                      className="h-full bg-white bg-opacity-80"
                      style={{ width: `${pred.confidence * 100}%` }}
                    />
                  </div>
                </div>

                {/* Recommendation */}
                <div className="bg-white bg-opacity-50 rounded p-2">
                  <p className="text-xs font-semibold opacity-75 mb-1">
                    Recommendation
                  </p>
                  <p className="text-sm font-medium">{pred.recommendation}</p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8 text-gray-500">
            <p>No predictions available</p>
          </div>
        )}

        {/* Footer Info */}
        <div className="bg-indigo-50 border border-indigo-200 rounded-lg p-4 text-sm text-indigo-700">
          <p className="font-semibold mb-2">About Predictions</p>
          <ul className="text-xs space-y-1 opacity-75">
            <li>• Uses LSTM neural network for forecasting</li>
            <li>• Based on historical sales patterns</li>
            <li>• Updated daily with latest data</li>
            <li>• Confidence indicates prediction accuracy</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default PredictDemandSidebar;
