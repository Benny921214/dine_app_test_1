
import React, { useState } from 'react';
import { X, MapPin, Clock, DollarSign, Phone, Users, Utensils, CheckCircle, Image as ImageIcon, Sparkles } from 'lucide-react';
import { Restaurant } from '../types';

interface Props {
  restaurant: Restaurant;
  onClose: () => void;
}

const RestaurantDetail: React.FC<Props> = ({ restaurant, onClose }) => {
  const [showAllPhotos, setShowAllPhotos] = useState(false);

  // Normalize photos
  const photos = restaurant.photos && restaurant.photos.length > 0 
    ? restaurant.photos 
    : (restaurant.images || []).map(url => ({ id: url, url, isPrimary: false, source: 'URL' }));
    
  // Primary Logic
  const primary = photos.find(p => p.isPrimary) || photos[0];
  const heroImage = primary?.url || 'https://via.placeholder.com/800';

  // High res for hero
  const isProxy = heroImage.includes('/api/photo/') || heroImage.includes('googleusercontent');
  const heroSrc = isProxy ? `${heroImage}${heroImage.includes('?') ? '&' : '?'}maxwidth=1200` : heroImage;

  if (showAllPhotos) {
    return (
      <div className="fixed inset-0 bg-black z-[60] overflow-y-auto p-4 flex flex-col">
        <button onClick={() => setShowAllPhotos(false)} className="absolute top-4 right-4 text-white bg-gray-800/80 backdrop-blur rounded-full p-2 z-50">
            <X size={24} />
        </button>
        <div className="grid grid-cols-1 gap-4 mt-12">
            {photos.map((p, idx) => {
                const src = (p.url.includes('/api/photo/') || p.url.includes('googleusercontent')) 
                    ? `${p.url}${p.url.includes('?') ? '&' : '?'}maxwidth=1600` 
                    : p.url;
                return (
                    <img key={idx} src={src} alt={`Gallery ${idx}`} className="w-full rounded-lg" onError={(e) => e.currentTarget.style.display='none'}/>
                );
            })}
        </div>
      </div>
    )
  }

  return (
    <div className="fixed inset-0 bg-white z-50 overflow-y-auto flex flex-col animate-in slide-in-from-bottom-10 duration-300">
      
      {/* Top Close Button (Moved Up) */}
      <button 
        onClick={onClose} 
        className="absolute top-4 right-4 z-40 bg-black/40 hover:bg-black/60 text-white p-2 rounded-full backdrop-blur-md transition-colors"
      >
        <X size={24} />
      </button>

      {/* Header Image (Real Photo) */}
      <div className="relative h-72 w-full shrink-0 group cursor-pointer" onClick={() => setShowAllPhotos(true)}>
        <img 
            src={heroSrc} 
            alt={restaurant.name} 
            className="w-full h-full object-cover" 
            onError={(e) => e.currentTarget.src = 'https://via.placeholder.com/400?text=No+Photo'} 
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent flex flex-col justify-end p-6">
            <h1 className="text-3xl font-bold text-white drop-shadow-md">{restaurant.name}</h1>
            <div className="flex items-center gap-2 text-white/90 text-sm mt-1 font-medium">
               <div className="bg-yellow-500 text-black px-1.5 py-0.5 rounded text-xs font-bold flex items-center">
                 ★ {restaurant.rating}
               </div>
               <span>•</span>
               <span>{restaurant.address}</span>
            </div>
        </div>
        <div className="absolute top-4 left-4">
             <button className="bg-black/40 text-white px-3 py-1.5 rounded-full flex items-center gap-2 text-xs backdrop-blur-md">
                <ImageIcon size={14} /> {photos.length} photos
            </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 p-6 space-y-8 pb-28">
        
        {/* Quick Stats */}
        <div className="flex gap-3 overflow-x-auto no-scrollbar pb-2">
            <div className="flex items-center gap-2 text-gray-700 bg-gray-50 border border-gray-100 px-4 py-2 rounded-xl text-sm whitespace-nowrap">
                <DollarSign size={16} className="text-green-600" />
                <span className="font-semibold">${restaurant.avgCostMin}-{restaurant.avgCostMax}</span>
            </div>
            <div className="flex items-center gap-2 text-gray-700 bg-gray-50 border border-gray-100 px-4 py-2 rounded-xl text-sm whitespace-nowrap">
                <Clock size={16} className="text-orange-500" />
                <span className="font-semibold">{restaurant.isOpen ? "Open Now" : "Closed"}</span>
            </div>
             <div className="flex items-center gap-2 text-gray-700 bg-gray-50 border border-gray-100 px-4 py-2 rounded-xl text-sm whitespace-nowrap">
                <Phone size={16} className="text-blue-500" />
                <span className="font-semibold">{restaurant.phone || 'N/A'}</span>
            </div>
        </div>

        {/* Info Box */}
        <div className="bg-gradient-to-br from-indigo-50 to-purple-50 p-5 rounded-2xl border border-indigo-100 relative overflow-hidden">
            <div className="flex items-center gap-2 mb-3">
                <Sparkles size={18} className="text-indigo-600" />
                <h3 className="font-bold text-indigo-900">About</h3>
            </div>
            
            <div className="space-y-2">
                <p className="text-sm text-indigo-800 leading-relaxed whitespace-pre-wrap">
                    {restaurant.description}
                </p>
            </div>
        </div>

        {/* Detailed Info List */}
        <div className="space-y-5">
             <div className="flex gap-4">
                <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center shrink-0 text-gray-500">
                    <Clock size={20} />
                </div>
                <div>
                    <h4 className="font-bold text-gray-900">Opening Hours</h4>
                    <p className="text-gray-600 text-sm mt-0.5 whitespace-pre-wrap">{restaurant.opening_hours}</p>
                </div>
            </div>

            <div className="flex gap-4">
                <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center shrink-0 text-gray-500">
                    <Utensils size={20} />
                </div>
                <div>
                    <h4 className="font-bold text-gray-900">Categories</h4>
                    <div className="flex flex-wrap gap-2 mt-1">
                        {restaurant.categories?.map((f, i) => (
                            <span key={i} className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded-md">{f}</span>
                        )) || (restaurant.foodTypes?.map((f, i) => (
                             <span key={i} className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded-md">{f}</span>
                        )))}
                    </div>
                </div>
            </div>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-3 pt-4 pb-8">
            <a 
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(restaurant.name + ' menu')}`}
                target="_blank"
                rel="noreferrer"
                className="flex-1 bg-gray-900 text-white py-4 rounded-xl text-center font-bold shadow-lg hover:bg-gray-800 transition-colors"
            >
                Search Menu
            </a>
            <a 
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(restaurant.name + ' ' + restaurant.address)}`}
                target="_blank"
                rel="noreferrer"
                className="flex-1 bg-blue-50 text-blue-600 py-4 rounded-xl text-center font-bold border border-blue-200 hover:bg-blue-100 transition-colors"
            >
                Open Maps
            </a>
        </div>

      </div>
    </div>
  );
};

export default RestaurantDetail;
