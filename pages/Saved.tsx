import React, { useState } from 'react';
import { MOCK_RESTAURANTS } from '../mockData';
import RestaurantCard from '../components/RestaurantCard';
import RestaurantDetail from '../components/RestaurantDetail';
import { Restaurant } from '../types';

const Saved: React.FC = () => {
  // Mocking saved state (would come from local storage/context in real app)
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set(['1', '2']));
  const [selectedRestaurant, setSelectedRestaurant] = useState<Restaurant | null>(null);

  const savedList = MOCK_RESTAURANTS.filter(r => savedIds.has(r.id));

  return (
    <div className="min-h-screen bg-gray-50 pb-20 pt-8 px-4">
      <h1 className="text-2xl font-bold mb-6">Saved Places</h1>
      
      {savedList.length === 0 ? (
        <div className="text-center text-gray-400 mt-20">
            You haven't saved any restaurants yet.
        </div>
      ) : (
        <div className="space-y-4">
            {savedList.map(restaurant => (
                <RestaurantCard 
                    key={restaurant.id} 
                    data={restaurant} 
                    onPress={() => setSelectedRestaurant(restaurant)}
                    onSave={(id) => {
                         const newSet = new Set(savedIds);
                         newSet.delete(id);
                         setSavedIds(newSet);
                    }}
                    isSaved={true}
                />
            ))}
        </div>
      )}

      {selectedRestaurant && (
        <RestaurantDetail restaurant={selectedRestaurant} onClose={() => setSelectedRestaurant(null)} />
      )}
    </div>
  );
};

export default Saved;