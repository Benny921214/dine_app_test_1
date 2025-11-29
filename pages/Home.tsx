import React, { useState, useMemo, useEffect } from 'react';
import { SlidersHorizontal, X, Sparkles, RefreshCw } from 'lucide-react';
import { MOCK_RESTAURANTS, AREAS } from '../mockData';
import RestaurantCard from '../components/RestaurantCard';
import RestaurantDetail from '../components/RestaurantDetail';
import { Restaurant, SortOption } from '../types';
import { fetchRestaurantsFromAI } from '../services/restaurantService';

const Home: React.FC = () => {
  const [restaurants, setRestaurants] = useState<Restaurant[]>(MOCK_RESTAURANTS);
  const [selectedRestaurant, setSelectedRestaurant] = useState<Restaurant | null>(null);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  
  // Filter States
  const [sort, setSort] = useState<SortOption>('dist_low');
  const [openNow, setOpenNow] = useState(false);
  const [selectedArea, setSelectedArea] = useState<string>('');
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());

  // Load initial data if area changes and we want dynamic data (Optional: could be triggered by button)
  const handleAIFetch = async () => {
      setLoading(true);
      const data = await fetchRestaurantsFromAI(selectedArea || 'Hsinchu City');
      setRestaurants(data);
      setLoading(false);
      setIsFilterOpen(false);
  };

  const handleSave = (id: string) => {
    setSavedIds(prev => {
        const newSet = new Set(prev);
        if (newSet.has(id)) newSet.delete(id);
        else newSet.add(id);
        // In a real app, persist to local storage or backend
        return newSet;
    });
  };

  const filteredRestaurants = useMemo(() => {
    let result = [...restaurants];

    if (openNow) {
        result = result.filter(r => r.isOpen);
    }

    if (selectedArea) {
        // If we fetched specific area data, this filter might be redundant but safe
        result = result.filter(r => r.area.includes(selectedArea) || selectedArea.includes(r.area));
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
        <h1 className="text-2xl font-bold text-gray-800">
            Hi User,<br/>
            <span className="text-primary">where would you like to go?</span>
        </h1>
        <button 
            onClick={handleAIFetch}
            disabled={loading}
            className="p-2 bg-indigo-50 text-indigo-600 rounded-full hover:bg-indigo-100 disabled:opacity-50"
            title="Refresh Recommendations"
        >
            <RefreshCw size={20} className={loading ? "animate-spin" : ""} />
        </button>
      </div>

      {/* List */}
      <div className="p-4 space-y-4">
        {loading ? (
            <div className="flex flex-col items-center justify-center py-20 text-gray-400 gap-4">
                <Sparkles size={48} className="text-primary animate-pulse" />
                <p>Asking AI for the best places...</p>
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
        <span className="font-bold">Sorting</span>
      </button>

      {/* Filter Modal */}
      {isFilterOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end justify-center animate-in fade-in duration-200">
            {/* Added max-h-[85vh] and pb-24 to ensure content fits and button is visible */}
            <div className="bg-white w-full rounded-t-3xl p-6 space-y-6 animate-in slide-in-from-bottom-10 duration-300 max-h-[85vh] overflow-y-auto pb-24">
                <div className="flex justify-between items-center">
                    <h2 className="text-xl font-bold">Filter & Sort</h2>
                    <button onClick={() => setIsFilterOpen(false)} className="p-2 bg-gray-100 rounded-full"><X size={20}/></button>
                </div>

                {/* Sort Section */}
                <div className="space-y-3">
                    <label className="font-semibold text-gray-700">Sort By</label>
                    <div className="grid grid-cols-2 gap-2">
                        <button onClick={() => setSort('price_low')} className={`p-2 text-sm rounded-lg border ${sort === 'price_low' ? 'bg-primary/10 border-primary text-primary' : 'border-gray-200'}`}>Price: Low to High</button>
                        <button onClick={() => setSort('price_high')} className={`p-2 text-sm rounded-lg border ${sort === 'price_high' ? 'bg-primary/10 border-primary text-primary' : 'border-gray-200'}`}>Price: High to Low</button>
                        <button onClick={() => setSort('rating_high')} className={`p-2 text-sm rounded-lg border ${sort === 'rating_high' ? 'bg-primary/10 border-primary text-primary' : 'border-gray-200'}`}>Rating: High to Low</button>
                        <button onClick={() => setSort('rating_low')} className={`p-2 text-sm rounded-lg border ${sort === 'rating_low' ? 'bg-primary/10 border-primary text-primary' : 'border-gray-200'}`}>Rating: Low to High</button>
                        <button onClick={() => setSort('wait_low')} className={`p-2 text-sm rounded-lg border ${sort === 'wait_low' ? 'bg-primary/10 border-primary text-primary' : 'border-gray-200'}`}>Wait: Low to High</button>
                        <button onClick={() => setSort('wait_high')} className={`p-2 text-sm rounded-lg border ${sort === 'wait_high' ? 'bg-primary/10 border-primary text-primary' : 'border-gray-200'}`}>Wait: High to Low</button>
                        <button onClick={() => setSort('dist_low')} className={`p-2 text-sm rounded-lg border ${sort === 'dist_low' ? 'bg-primary/10 border-primary text-primary' : 'border-gray-200'}`}>Distance: Low to High</button>
                        <button onClick={() => setSort('dist_high')} className={`p-2 text-sm rounded-lg border ${sort === 'dist_high' ? 'bg-primary/10 border-primary text-primary' : 'border-gray-200'}`}>Distance: High to Low</button>
                    </div>
                </div>

                {/* Area Section */}
                <div className="space-y-3">
                    <label className="font-semibold text-gray-700">Area</label>
                    <select 
                        value={selectedArea} 
                        onChange={(e) => setSelectedArea(e.target.value)}
                        className="w-full p-3 rounded-xl border border-gray-300 bg-white"
                    >
                        <option value="">All Areas</option>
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