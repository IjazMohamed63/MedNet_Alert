import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Search, MapPin, Navigation } from "lucide-react";
import axios from "axios";
import toast from "react-hot-toast";

interface PharmacyResult {
  pharmacy: {
    id: string;
    name: string;
    location: {
      latitude: number;
      longitude: number;
      address: string;
    };
    distance: string;
  };
  medicine: {
    name: string;
    price: number;
    stock: number;
    availability: string;
  };
}

const NearbyPharmacies: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const [searchResults, setSearchResults] = useState<PharmacyResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [userLocation, setUserLocation] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);
  const [aiSuggestions, setAiSuggestions] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  useEffect(() => {
    getCurrentLocation();
  }, []);

  const getCurrentLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserLocation({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          });
          toast.success("Location detected successfully");
        },
        (error) => {
          console.error("Location error:", error);
          // Default location for demo
          setUserLocation({
            latitude: 40.7128,
            longitude: -74.006,
          });
          toast.error("Using default location");
        }
      );
    }
  };

  const searchMedicine = async (medicineName: string) => {
    if (!medicineName.trim() || !userLocation) {
      toast.error(
        "Please enter a medicine name and ensure location is enabled"
      );
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post(
        "http://localhost:5035/api/search-medicines",
        {
          medicineName: medicineName.trim(),
          userLocation,
        }
      );

      // Filter out pharmacies where the medicine stock is zero
      const filteredResults = response.data.filter(
        (result: PharmacyResult) => result.medicine.stock > 0
      );
      setSearchResults(filteredResults);

      if (filteredResults.length === 0) {
        toast.error("Medicine not found in nearby pharmacies");
        // Get AI suggestions
        getAISuggestions(medicineName);
      } else {
        toast.success(
          `Found ${filteredResults.length} pharmacy(s) with ${medicineName}`
        );
      }
    } catch (error) {
      console.error("Search error:", error);
      toast.error("Search failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const getAISuggestions = async (medicineName: string) => {
    try {
      const response = await axios.post(
        "http://localhost:5035/api/ai-suggestions",
        {
          medicineName,
        }
      );
      setAiSuggestions(response.data.alternatives);
      setShowSuggestions(true);
    } catch (error) {
      console.error("AI suggestions error:", error);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    searchMedicine(searchTerm);
  };

  const getAvailabilityColor = (availability: string) => {
    switch (availability) {
      case "Available":
        return "bg-green-100 text-green-800";
      case "Low Stock":
        return "bg-yellow-100 text-yellow-800";
      default:
        return "bg-red-100 text-red-800";
    }
  };

  const openMaps = (latitude: number, longitude: number, name: string) => {
    const url = `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}&travelmode=driving`;
    window.open(url, "_blank");
  };

  // Sort searchResults by distance (shortest path first)
  const sortedResults = [...searchResults].sort((a, b) => {
    const distA = parseFloat(a.pharmacy.distance);
    const distB = parseFloat(b.pharmacy.distance);
    return distA - distB;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-green-500 to-teal-600 rounded-xl p-6 text-white">
        <h2 className="text-3xl font-bold mb-2">Find Nearby Pharmacies</h2>
        <p className="text-green-100">
          Search for medicines and find the closest pharmacy
        </p>
      </div>

      {/* Search Form */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-xl shadow-lg p-6 border border-gray-100"
      >
        <form onSubmit={handleSearch} className="space-y-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search for medicine (e.g., Paracetamol, Amoxicillin)"
              className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent text-lg"
            />
          </div>

          <button
            type="submit"
            disabled={loading || !userLocation}
            className="w-full bg-gradient-to-r from-green-500 to-teal-600 text-white py-3 rounded-lg font-semibold hover:from-green-600 hover:to-teal-700 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? "Searching..." : "Search Medicine"}
          </button>
        </form>

        {!userLocation && (
          <div className="mt-4 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
            <div className="flex items-center text-yellow-800">
              <MapPin className="w-5 h-5 mr-2" />
              <span>Detecting your location for accurate results...</span>
            </div>
          </div>
        )}
      </motion.div>

      {/* AI Suggestions */}
      {showSuggestions && aiSuggestions.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-xl shadow-lg p-6 border border-gray-100"
        >
          <div className="flex items-center mb-4">
            {/* <Bot className="w-6 h-6 text-blue-500 mr-2" /> */}
            <h3 className="text-xl font-bold text-gray-800">AI Suggestions</h3>
          </div>

          <p className="text-gray-600 mb-4">
            Medicine not found. Here are some alternative medicines you might be
            looking for:
          </p>

          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {aiSuggestions.map((suggestion, index) => (
              <button
                key={index}
                onClick={() => {
                  setSearchTerm(suggestion);
                  setShowSuggestions(false);
                  searchMedicine(suggestion);
                }}
                className="p-3 bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100 transition-colors font-medium"
              >
                {suggestion}
              </button>
            ))}
          </div>

          <button
            onClick={() => setShowSuggestions(false)}
            className="mt-4 text-gray-500 hover:text-gray-700 transition-colors"
          >
            Close suggestions
          </button>
        </motion.div>
      )}

      {/* Search Results */}
      {sortedResults.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-2xl font-bold text-gray-800">
            Search Results ({sortedResults.length} found)
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {sortedResults.map((result, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="bg-white rounded-xl shadow-lg border border-gray-100 overflow-hidden"
              >
                <div className="p-6">
                  {index === 0 && (
                    <div className="mb-2">
                      <span className="inline-block bg-blue-100 text-blue-800 text-xs font-semibold px-3 py-1 rounded-full">
                        Nearby Pharmacy from your location
                      </span>
                    </div>
                  )}
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h4 className="text-xl font-bold text-gray-800">
                        {result.pharmacy.name}
                      </h4>
                      <p className="text-gray-600 flex items-center mt-1">
                        <MapPin className="w-4 h-4 mr-1" />
                        {result.pharmacy.distance} km away
                      </p>
                    </div>

                    <span
                      className={`px-3 py-1 rounded-full text-sm font-semibold ${getAvailabilityColor(
                        result.medicine.availability
                      )}`}
                    >
                      {result.medicine.availability}
                    </span>
                  </div>

                  <div className="space-y-3 mb-6">
                    <div className="flex items-center justify-between">
                      <span className="text-gray-600">Medicine:</span>
                      <span className="font-semibold">
                        {result.medicine.name}
                      </span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-gray-600">Price:</span>
                      <span className="font-semibold text-green-600">
                        ₹{result.medicine.price}
                      </span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-gray-600">Stock:</span>
                      <span className="font-semibold">
                        {result.medicine.stock} units
                      </span>
                    </div>
                  </div>

                  <div className="flex space-x-3">
                    <button
                      onClick={() =>
                        openMaps(
                          result.pharmacy.location.latitude,
                          result.pharmacy.location.longitude,
                          result.pharmacy.name
                        )
                      }
                      className="flex-1 bg-gradient-to-r from-blue-500 to-purple-600 text-white py-3 rounded-lg font-semibold hover:from-blue-600 hover:to-purple-700 transition-all duration-300 flex items-center justify-center space-x-2"
                    >
                      <Navigation className="w-4 h-4" />
                      <span>Get Directions</span>
                    </button>

                    <button className="flex-1 bg-green-500 text-white py-3 rounded-lg font-semibold hover:bg-green-600 transition-colors">
                      Call Pharmacy
                    </button>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {/* Map Placeholder */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-xl shadow-lg border border-gray-100 p-6"
      >
        <h3 className="text-xl font-bold text-gray-800 mb-4">
          Pharmacy Locations
        </h3>
        <div className="w-full h-64 bg-gray-100 rounded-lg flex items-center justify-center">
          <div className="text-center">
            <MapPin className="w-12 h-12 text-gray-400 mx-auto mb-2" />
            <p className="text-gray-500">Interactive map will appear here</p>
            <p className="text-sm text-gray-400">
              Showing nearby pharmacies with real-time availability
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default NearbyPharmacies;
