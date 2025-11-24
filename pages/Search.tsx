import React, { useState } from 'react';
import { Search as SearchIcon, SlidersHorizontal } from 'lucide-react';
import { MOCK_RESTAURANTS } from '../mockData';
import RestaurantCard from '../components/RestaurantCard';
import RestaurantDetail from '../components/RestaurantDetail';
import { Restaurant } from '../types';

const Search: React.FC = () => {
  const [query, setQuery] = useState('');
  const [selectedRestaurant, setSelectedRestaurant] = useState<Restaurant | null>(null);
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());

  const filtered = MOCK_RESTAURANTS.filter(r => 
    r.name.toLowerCase().includes(query.toLowerCase()) || 
    r.area.includes(query) ||
    r.foodTypes.some(f => f.includes(query))
  );

  const handleSave = (id: string) => {
    setSavedIds(prev => {
        const newSet = new Set(prev);
        if (newSet.has(id)) newSet.delete(id);
        else newSet.add(id);
        return newSet;
    });
  };

  return (
    <div className="min-h-screen bg-gray-50 pb-20 pt-8 px-4">
      <div className="relative mb-6">
        <input 
            type="text" 
            placeholder="Search restaurants, areas, food..."
            className="w-full pl-10 pr-12 py-4 rounded-xl border-none shadow-sm bg-white focus:ring-2 focus:ring-primary outline-none"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
        />
        <SearchIcon className="absolute left-3 top-4 text-gray-400" size={20} />
        <button className="absolute right-3 top-3 p-1 text-gray-400 hover:text-primary">
            <SlidersHorizontal size={20} />
        </button>
      </div>

      <div className="space-y-4">
        {query && filtered.length === 0 && (
            <div className="text-center text-gray-500 mt-10">No results found.</div>
        )}
        {filtered.map(restaurant => (
            <RestaurantCard 
                key={restaurant.id} 
                data={restaurant} 
                onPress={() => setSelectedRestaurant(restaurant)}
                onSave={handleSave}
                isSaved={savedIds.has(restaurant.id)}
            />
        ))}
      </div>

      {selectedRestaurant && (
        <RestaurantDetail restaurant={selectedRestaurant} onClose={() => setSelectedRestaurant(null)} />
      )}
    </div>
  );
};

export default Search;