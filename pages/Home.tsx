
import React, { useState, useMemo, useEffect } from 'react';
import { SlidersHorizontal, X, Sparkles, RefreshCw, MapPin, Navigation, AlertCircle } from 'lucide-react';
import { MOCK_RESTAURANTS, AREAS } from '../mockData'; 
import RestaurantCard from '../components/RestaurantCard';
import RestaurantDetail from '../components/RestaurantDetail';
import { Restaurant, SortOption } from '../types';
import { getNearbyRestaurants } from '../services/restaurantService';

// Default Fallback (Hsinchu City Center)
const DEFAULT_LAT = 24.8001;
const DEFAULT_LNG = 120.9700;

const Home: React.FC = () => {
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [selectedRestaurant, setSelectedRestaurant] = useState<Restaurant | null>(null);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  
  // Location State
  const [userLocation, setUserLocation] = useState<{lat: number, lng: number} | null>(null);
  const [locationType, setLocationType] = useState<'GPS' | 'DEFAULT'>('DEFAULT');
  const [locationError, setLocationError] = useState<string | null>(null);

  // Filter States
  const [sort, setSort] = useState<SortOption>('dist_low');
  const [openNow, setOpenNow] = useState(false);
  const [selectedArea, setSelectedArea] = useState<string>('');
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());

  // Initialize with location
  useEffect(() => {
    handleLocationFetch();
  }, []);

  const handleLocationFetch = () => {
    setLoading(true);
    setLocationError(null);

    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            (position) => {
                const { latitude, longitude } = position.coords;
                setUserLocation({ lat: latitude, lng: longitude });
                setLocationType('GPS');
                fetchData(latitude, longitude);
            },
            (error) => {
                console.warn("Geolocation denied or failed:", error);
                // Fallback
                setUserLocation({ lat: DEFAULT_LAT, lng: DEFAULT_LNG });
                setLocationType('DEFAULT');
                if (error.code === error.PERMISSION_DENIED) {
                    setLocationError("Location access denied. Showing Hsinchu default.");
                } else {
                    setLocationError("Could not get location. Showing Hsinchu default.");
                }
                fetchData(DEFAULT_LAT, DEFAULT_LNG);
            },
            { enableHighAccuracy: true, timeout: 5000, maximumAge: 0 }
        );
    } else {
        // Fallback
        setUserLocation({ lat: DEFAULT_LAT, lng: DEFAULT_LNG });
        setLocationType('DEFAULT');
        setLocationError("Geolocation not supported. Showing default.");
        fetchData(DEFAULT_LAT, DEFAULT_LNG);
    }
  };

  const fetchData = async (lat: number, lng: number) => {
      try {
        const data = await getNearbyRestaurants(lat, lng);
        setRestaurants(data);
      } catch (e) {
        // Should catch unlikely errors, but getNearbyRestaurants handles backend failures now
        console.debug("Fetch error, using mock data.");
        setRestaurants(MOCK_RESTAURANTS);
      } finally {
        setLoading(false);
      }
  };

  // Manual Refresh Handler
  const handleRefresh = async () => {
     handleLocationFetch();
  };

  const handleSave = (id: string) => {
    setSavedIds(prev => {
        const newSet = new Set(prev);
        if (newSet.has(id)) newSet.delete(id);
        else newSet.add(id);
        return newSet;
    });
  };

  const filteredRestaurants = useMemo(() => {
    let result = [...restaurants];

    if (openNow) {
        result = result.filter(r => r.isOpen);
    }

    if (selectedArea) {
        result = result.filter(r => r.address.includes(selectedArea) || (r.area && r.area.includes(selectedArea)));
    }

    switch (sort) {
        case 'price_low': result.sort((a, b) => a.avgCostMin - b.avgCostMin); break;
        case 'price_high': result.sort((a, b) => b.avgCostMin - a.avgCostMin); break;
        case 'rating_high': result.sort((a, b) => b.rating - a.rating); break;
        case 'rating_low': result.sort((a, b) => a.rating - b.rating); break;
        case 'wait_low': result.sort((a, b) => a.avgWaitMin - b.avgWaitMin); break;
        case 'wait_high': result.sort((a, b) => b.avgWaitMin - a.avgWaitMin); break;
        case 'dist_low': result.sort((a, b) => a.distanceKm - b.distanceKm); break;
        case 'dist_high': result.sort((a, b) => b.distanceKm - a.distanceKm); break;
    }

    return result;
  }, [sort, openNow, selectedArea, restaurants]);

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      {/* Header */}
      <div className="bg-white px-6 pt-8 pb-4 sticky top-0 z-10 shadow-sm flex justify-between items-end">
        <div>
            {/* Location Badge */}
            <div className={`flex items-center gap-1.5 text-xs font-bold mb-2 uppercase tracking-wide px-2 py-1 rounded-full w-fit ${locationType === 'GPS' ? 'bg-blue-50 text-blue-600' : 'bg-gray-100 text-gray-500'}`}>
                {locationType === 'GPS' ? <Navigation size={12} fill="currentColor"/> : <MapPin size={12} />}
                {locationType === 'GPS' ? 'Current Location' : 'Default Area'}
            </div>
            
            <h1 className="text-2xl font-bold text-gray-800">
                Hi User,<br/>
                <span className="text-primary">where to eat?</span>
            </h1>
        </div>
        <button 
            onClick={handleRefresh}
            disabled={loading}
            className="p-3 bg-indigo-50 text-indigo-600 rounded-full hover:bg-indigo-100 disabled:opacity-50 transition-colors shadow-sm"
            title="Refresh Location & Data"
        >
            <RefreshCw size={20} className={loading ? "animate-spin" : ""} />
        </button>
      </div>
        
      {/* Location Error Toast */}
      {locationError && (
          <div className="px-4 mt-2">
            <div className="bg-orange-50 text-orange-800 text-xs px-4 py-2 rounded-lg flex items-center gap-2 border border-orange-100">
                <AlertCircle size={14} /> {locationError}
            </div>
          </div>
      )}

      {/* List */}
      <div className="p-4 space-y-4">
        {loading ? (
            <div className="flex flex-col items-center justify-center py-20 text-gray-400 gap-4">
                <Sparkles size={48} className="text-primary animate-pulse" />
                <p>Finding best places nearby...</p>
            </div>
        ) : filteredRestaurants.length === 0 ? (
            <div className="text-center py-20 text-gray-400">
                <p>No restaurants found nearby.</p>
                <div className="mt-4 text-sm text-gray-500 max-w-xs mx-auto">
                    Try adding restaurants in the <a href="#/admin" className="text-primary font-bold underline">Admin Panel</a> first!
                </div>
                <button onClick={handleRefresh} className="mt-4 text-primary font-bold">Try Refreshing</button>
            </div>
        ) : (
            filteredRestaurants.map(restaurant => (
                <RestaurantCard 
                    key={restaurant.id} 
                    data={restaurant} 
                    onPress={() => setSelectedRestaurant(restaurant)}
                    onSave={handleSave}
                    isSaved={savedIds.has(restaurant.id)}
                />
            ))
        )}
      </div>

      {/* Filter Trigger */}
      <button 
        onClick={() => setIsFilterOpen(true)}
        className="fixed bottom-20 right-6 bg-primary text-white p-4 rounded-full shadow-xl z-40 flex items-center gap-2 hover:bg-red-600 transition-colors"
      >
        <SlidersHorizontal size={20} />
        <span className="font-bold hidden sm:inline">Sort</span>
      </button>

      {/* Filter Modal */}
      {isFilterOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end justify-center animate-in fade-in duration-200">
            <div className="bg-white w-full rounded-t-3xl p-6 space-y-6 animate-in slide-in-from-bottom-10 duration-300 max-h-[85vh] overflow-y-auto pb-24">
                <div className="flex justify-between items-center">
                    <h2 className="text-xl font-bold">Filter & Sort</h2>
                    <button onClick={() => setIsFilterOpen(false)} className="p-2 bg-gray-100 rounded-full"><X size={20}/></button>
                </div>

                {/* Sort Section */}
                <div className="space-y-3">
                    <label className="font-semibold text-gray-700">Sort By</label>
                    <div className="grid grid-cols-2 gap-2">
                        <button onClick={() => setSort('dist_low')} className={`p-2 text-sm rounded-lg border ${sort === 'dist_low' ? 'bg-primary/10 border-primary text-primary' : 'border-gray-200'}`}>Distance: Near to Far</button>
                        <button onClick={() => setSort('dist_high')} className={`p-2 text-sm rounded-lg border ${sort === 'dist_high' ? 'bg-primary/10 border-primary text-primary' : 'border-gray-200'}`}>Distance: Far to Near</button>
                        <button onClick={() => setSort('rating_high')} className={`p-2 text-sm rounded-lg border ${sort === 'rating_high' ? 'bg-primary/10 border-primary text-primary' : 'border-gray-200'}`}>Rating: High to Low</button>
                        <button onClick={() => setSort('price_low')} className={`p-2 text-sm rounded-lg border ${sort === 'price_low' ? 'bg-primary/10 border-primary text-primary' : 'border-gray-200'}`}>Price: Low to High</button>
                    </div>
                </div>

                {/* Area Section */}
                <div className="space-y-3">
                    <label className="font-semibold text-gray-700">Filter Area</label>
                    <select 
                        value={selectedArea} 
                        onChange={(e) => setSelectedArea(e.target.value)}
                        className="w-full p-3 rounded-xl border border-gray-300 bg-white"
                    >
                        <option value="">All Nearby</option>
                        {AREAS.map(area => <option key={area} value={area}>{area}</option>)}
                    </select>
                </div>

                {/* Open Now */}
                <div className="flex items-center justify-between p-3 border rounded-xl">
                    <span className="font-semibold text-gray-700">Open Now Only</span>
                    <button 
                        onClick={() => setOpenNow(!openNow)}
                        className={`w-12 h-6 rounded-full transition-colors relative ${openNow ? 'bg-primary' : 'bg-gray-300'}`}
                    >
                        <div className={`w-5 h-5 bg-white rounded-full absolute top-0.5 transition-transform ${openNow ? 'left-6' : 'left-0.5'}`} />
                    </button>
                </div>

                 <button 
                    onClick={() => setIsFilterOpen(false)}
                    className="w-full bg-primary text-white font-bold py-3 rounded-xl shadow-lg mt-4"
                >
                    Apply Filters
                </button>
            </div>
        </div>
      )}

      {selectedRestaurant && (
        <RestaurantDetail restaurant={selectedRestaurant} onClose={() => setSelectedRestaurant(null)} />
      )}
    </div>
  );
};

export default Home;
